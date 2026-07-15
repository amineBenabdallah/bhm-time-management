import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DocumentFile,
  DocumentType,
  Employee,
  OcrJobStatus,
  Prisma,
} from '@prisma/client';
import { Readable } from 'node:stream';
import { AuthenticatedUser } from '../auth/auth.types';
import { DocumentStorageService } from '../documents/document-storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOcrJobDto } from './dto/create-ocr-job.dto';
import { DocumentAiResult, GoogleDocumentAiService } from './google-document-ai.service';

type CandidateRow = {
  matricule?: string;
  employeeName?: string;
  workDate?: Date;
  workCode?: string;
  workedMinutes?: number;
  confidence?: number;
  rawText: string;
  rawData: Record<string, unknown>;
};

type OcrSummary = {
  textLength: number;
  pageCount: number;
  candidateRows: number;
  matchedEmployees: number;
  unmatchedEmployees: number;
};

@Injectable()
export class OcrService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: DocumentStorageService,
    private readonly documentAi: GoogleDocumentAiService,
  ) {}

  listJobs(filters: { documentFileId?: string; period?: string }) {
    return this.prisma.ocrJob.findMany({
      where: {
        documentFileId: filters.documentFileId,
        documentFile: filters.period ? { period: filters.period } : undefined,
      },
      orderBy: { createdAt: 'desc' },
      include: this.jobInclude(),
    });
  }

  async getJob(id: string) {
    const job = await this.prisma.ocrJob.findUnique({
      where: { id },
      include: this.jobInclude(),
    });

    if (!job) {
      throw new NotFoundException('Traitement OCR introuvable.');
    }

    return job;
  }

  async createJob(dto: CreateOcrJobDto, user: AuthenticatedUser) {
    const document = await this.prisma.documentFile.findUnique({
      where: { id: dto.documentFileId },
    });

    if (!document) {
      throw new NotFoundException('Document à traiter introuvable.');
    }

    this.validateDocument(document);

    const job = await this.prisma.ocrJob.create({
      data: {
        documentFileId: document.id,
        createdById: user.id,
        status: OcrJobStatus.PENDING,
      },
    });

    if (!this.documentAi.isConfigured()) {
      return this.prisma.ocrJob.update({
        where: { id: job.id },
        data: {
          status: OcrJobStatus.FAILED,
          errorMessage:
            'Google Document AI non configuré. Vérifier projectId, location, processorId et les credentials.',
          completedAt: new Date(),
        },
        include: this.jobInclude(),
      });
    }

    return this.processJob(job.id, document);
  }

  private async processJob(jobId: string, document: DocumentFile) {
    await this.prisma.ocrJob.update({
      where: { id: jobId },
      data: {
        status: OcrJobStatus.PROCESSING,
        startedAt: new Date(),
      },
    });

    try {
      const stream = await this.storage.createReadStream(document);
      const buffer = await this.streamToBuffer(stream);
      const result = await this.documentAi.processDocument(buffer, document.mimeType);
      const rows = this.extractCandidateRows(result);
      const employees = await this.findEmployees(rows);
      const employeesByMatricule = new Map(
        employees.map((employee) => [employee.matricule, employee]),
      );
      const summary = this.buildSummary(result, rows, employeesByMatricule);

      return this.prisma.ocrJob.update({
        where: { id: jobId },
        data: {
          status: OcrJobStatus.COMPLETED,
          processorName: result.processorName,
          rawText: result.text,
          rawResponse: result.document as Prisma.InputJsonValue,
          summary: summary as unknown as Prisma.InputJsonValue,
          completedAt: new Date(),
          rows: {
            create: rows.map((row) => {
              const employee = row.matricule
                ? employeesByMatricule.get(row.matricule)
                : null;

              return {
                employeeId: employee?.id,
                matricule: row.matricule,
                employeeName: row.employeeName ?? employee?.fullName,
                workDate: row.workDate,
                workCode: row.workCode,
                workedMinutes: row.workedMinutes,
                confidence: row.confidence,
                rawText: row.rawText,
                rawData: row.rawData as Prisma.InputJsonValue,
              };
            }),
          },
        },
        include: this.jobInclude(),
      });
    } catch (error) {
      return this.prisma.ocrJob.update({
        where: { id: jobId },
        data: {
          status: OcrJobStatus.FAILED,
          errorMessage: this.errorMessage(error),
          completedAt: new Date(),
        },
        include: this.jobInclude(),
      });
    }
  }

  private validateDocument(document: DocumentFile) {
    if (document.type !== DocumentType.TIME_SHEET_SCAN) {
      throw new BadRequestException(
        'Seules les feuilles horaires scannées peuvent être envoyées vers OCR.',
      );
    }

    const supportedMimeTypes = new Set([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/tiff',
      'image/webp',
    ]);

    if (!supportedMimeTypes.has(document.mimeType)) {
      throw new BadRequestException(`Format OCR non supporté: ${document.mimeType}.`);
    }
  }

  private extractCandidateRows(result: DocumentAiResult): CandidateRow[] {
    const text = result.text.trim();
    if (!text) {
      return [];
    }

    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length >= 3)
      .map((line) => this.extractLineCandidate(line))
      .filter((row): row is CandidateRow => Boolean(row));
  }

  private extractLineCandidate(line: string): CandidateRow | null {
    const matricule = line.match(/\b[A-Z]{1,5}[-/]?\d{1,8}\b/i)?.[0];
    const dateText = line.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/)?.[0];
    const timeMatches = [...line.matchAll(/\b(\d{1,2})[:hH](\d{2})\b/g)].map(
      (match) => `${match[1].padStart(2, '0')}:${match[2]}`,
    );
    const workedMinutes =
      timeMatches.length >= 2
        ? this.minutesBetween(timeMatches[0], timeMatches[timeMatches.length - 1])
        : undefined;
    const workValue = this.extractWorkValue(line, {
      matricule,
      dateText,
      timeMatches,
      workedMinutes,
    });

    if (!matricule && !dateText && timeMatches.length === 0 && !workValue.workCode) {
      return null;
    }

    return {
      matricule: matricule?.toUpperCase(),
      workDate: dateText ? this.parseDate(dateText) : undefined,
      workCode: workValue.workCode,
      workedMinutes: workValue.workedMinutes,
      rawText: line,
      rawData: { line, detectedTimes: timeMatches, workCode: workValue.workCode },
    };
  }

  private extractWorkValue(
    line: string,
    detected: {
      matricule?: string;
      dateText?: string;
      timeMatches: string[];
      workedMinutes?: number;
    },
  ) {
    if (detected.workedMinutes != null) {
      return { workCode: 'H', workedMinutes: detected.workedMinutes };
    }

    let remaining = line;
    for (const value of [
      detected.matricule,
      detected.dateText,
      ...detected.timeMatches,
    ]) {
      if (value) {
        remaining = remaining.replace(value, ' ');
      }
    }

    const letterCode = remaining.match(/\b([AD])\b/i)?.[1]?.toUpperCase();
    if (letterCode) {
      return { workCode: letterCode, workedMinutes: undefined };
    }

    const numericCode = remaining.match(/\b(\d{1,2}(?:[.,]\d{1,2})?)\b/)?.[1];
    if (numericCode) {
      const hours = Number(numericCode.replace(',', '.'));
      if (Number.isFinite(hours) && hours >= 0 && hours <= 24) {
        return {
          workCode: String(hours),
          workedMinutes: Math.round(hours * 60),
        };
      }
    }

    return { workCode: undefined, workedMinutes: undefined };
  }

  private parseDate(value: string) {
    const [dayText, monthText, yearText] = value.split(/[/-]/);
    const year = Number(yearText.length === 2 ? `20${yearText}` : yearText);
    const month = Number(monthText) - 1;
    const day = Number(dayText);
    const date = new Date(Date.UTC(year, month, day));

    return Number.isNaN(date.getTime()) ? undefined : date;
  }

  private minutesBetween(start: string, end: string) {
    const [startHour, startMinute] = start.split(':').map(Number);
    const [endHour, endMinute] = end.split(':').map(Number);
    const minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);

    return minutes >= 0 ? minutes : undefined;
  }

  private async findEmployees(rows: CandidateRow[]) {
    const matricules = rows
      .map((row) => row.matricule)
      .filter((matricule): matricule is string => Boolean(matricule));

    if (matricules.length === 0) {
      return [] as Employee[];
    }

    return this.prisma.employee.findMany({
      where: { matricule: { in: [...new Set(matricules)] } },
    });
  }

  private buildSummary(
    result: DocumentAiResult,
    rows: CandidateRow[],
    employeesByMatricule: Map<string, Employee>,
  ): OcrSummary {
    const matchedEmployees = rows.filter(
      (row) => row.matricule && employeesByMatricule.has(row.matricule),
    ).length;

    return {
      textLength: result.text.length,
      pageCount: this.getPageCount(result.document),
      candidateRows: rows.length,
      matchedEmployees,
      unmatchedEmployees: rows.length - matchedEmployees,
    };
  }

  private getPageCount(document: Record<string, unknown>) {
    const pages = document.pages;
    return Array.isArray(pages) ? pages.length : 0;
  }

  private async streamToBuffer(stream: NodeJS.ReadableStream) {
    const chunks: Buffer[] = [];

    for await (const chunk of stream as Readable) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }

    return Buffer.concat(chunks);
  }

  private errorMessage(error: unknown) {
    return error instanceof Error ? error.message : 'Erreur OCR inconnue.';
  }

  private jobInclude() {
    return {
      documentFile: true,
      rows: {
        orderBy: { createdAt: 'asc' as const },
        include: { employee: true },
      },
      createdBy: {
        select: { id: true, email: true, fullName: true, role: true },
      },
    };
  }
}
