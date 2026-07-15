import { BadRequestException, Injectable } from '@nestjs/common';
import { DocumentType, Prisma, TimeClockImportStatus } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { DocumentStorageService } from '../documents/document-storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { ImportTimeClockDto } from './dto/import-time-clock.dto';
import { TimeClockFileParserService } from './time-clock-file-parser.service';
import { ParsedTimeClockRow, TimeClockImportSummary } from './time-clock.types';

@Injectable()
export class TimeClockService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parser: TimeClockFileParserService,
    private readonly storage: DocumentStorageService,
  ) {}

  listImports(period?: string) {
    return this.prisma.timeClockImport.findMany({
      where: { period },
      orderBy: { createdAt: 'desc' },
      include: this.importInclude(),
    });
  }

  getImport(id: string) {
    return this.prisma.timeClockImport.findUnique({
      where: { id },
      include: this.importInclude(),
    });
  }

  async importReport(
    dto: ImportTimeClockDto,
    file: Express.Multer.File,
    user: AuthenticatedUser,
  ) {
    return this.createImport(dto, file, user, 'final');
  }

  async previewReport(
    dto: ImportTimeClockDto,
    file: Express.Multer.File,
    user: AuthenticatedUser,
  ) {
    return this.createImport(dto, file, user, 'preview');
  }

  async confirmImport(id: string) {
    const timeClockImport = await this.getImport(id);
    if (!timeClockImport) {
      throw new BadRequestException('Import pointeuse introuvable.');
    }

    if (timeClockImport.status !== TimeClockImportStatus.PENDING) {
      return timeClockImport;
    }

    const summary = timeClockImport.summary as unknown as TimeClockImportSummary;
    if (summary.invalid > 0) {
      throw new BadRequestException(
        'Confirmation impossible: corriger les lignes invalides.',
      );
    }

    return this.prisma.timeClockImport.update({
      where: { id },
      data: { status: TimeClockImportStatus.IMPORTED },
      include: this.importInclude(),
    });
  }

  private async createImport(
    dto: ImportTimeClockDto,
    file: Express.Multer.File,
    user: AuthenticatedUser,
    mode: 'preview' | 'final',
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Fichier pointeuse manquant.');
    }

    const rows = await this.parser.parse(file);
    const matricules = rows
      .map((row) => row.matricule)
      .filter((matricule): matricule is string => Boolean(matricule));
    const employees = await this.prisma.employee.findMany({
      where: { matricule: { in: matricules } },
    });
    const employeesByMatricule = new Map(
      employees.map((employee) => [employee.matricule, employee]),
    );
    const summary = this.buildSummary(rows, employeesByMatricule);
    const stored = await this.storage.save(file, dto.period);

    return this.prisma.$transaction(async (tx) => {
      const document = await tx.documentFile.create({
        data: {
          type: DocumentType.POINTEUSE_REPORT,
          period: dto.period,
          originalName: file.originalname,
          mimeType: file.mimetype || 'application/octet-stream',
          size: file.size,
          storageProvider: stored.storageProvider,
          storageKey: stored.storageKey,
          publicId: stored.publicId,
          storageMetadata: stored.metadata as Prisma.InputJsonValue,
          uploadedById: user.id,
        },
      });

      return tx.timeClockImport.create({
        data: {
          period: dto.period,
          fileName: file.originalname,
          status:
            mode === 'preview'
              ? TimeClockImportStatus.PENDING
              : summary.invalid > 0
                ? TimeClockImportStatus.HAS_ERRORS
                : TimeClockImportStatus.IMPORTED,
          summary: summary as unknown as Prisma.InputJsonValue,
          documentFileId: document.id,
          createdById: user.id,
          rows: {
            create: rows.map((row) => {
              const employee = row.matricule
                ? employeesByMatricule.get(row.matricule)
                : null;

              return {
                employeeId: employee?.id,
                matricule: row.matricule,
                fullName: row.fullName ?? employee?.fullName,
                workDate: row.workDate,
                checkIn: row.checkIn,
                checkOut: row.checkOut,
                workedMinutes: row.workedMinutes,
                errors: row.errors as Prisma.InputJsonValue,
                rawData: row.rawData as Prisma.InputJsonValue,
              };
            }),
          },
        },
        include: this.importInclude(),
      });
    });
  }

  private buildSummary(
    rows: ParsedTimeClockRow[],
    employeesByMatricule: Map<string, { id: string }>,
  ): TimeClockImportSummary {
    let matchedEmployees = 0;
    let unmatchedEmployees = 0;
    let invalid = 0;

    for (const row of rows) {
      if (row.errors.length > 0) {
        invalid += 1;
      }

      if (row.matricule && employeesByMatricule.has(row.matricule)) {
        matchedEmployees += 1;
      } else {
        unmatchedEmployees += 1;
      }
    }

    return {
      total: rows.length,
      valid: rows.length - invalid,
      invalid,
      matchedEmployees,
      unmatchedEmployees,
    };
  }

  private importInclude() {
    return {
      documentFile: true,
      rows: {
        orderBy: [{ workDate: 'asc' as const }, { matricule: 'asc' as const }],
        include: { employee: true },
      },
      createdBy: {
        select: { id: true, email: true, fullName: true, role: true },
      },
    };
  }
}
