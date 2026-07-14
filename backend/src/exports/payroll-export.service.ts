import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DocumentType, ExportFormat, ExportStatus, Prisma } from '@prisma/client';
import ExcelJS from 'exceljs';
import { AuditService } from '../audit/audit.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { DocumentStorageService } from '../documents/document-storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePayrollExportDto } from './dto/create-payroll-export.dto';

@Injectable()
export class PayrollExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: DocumentStorageService,
    private readonly audit: AuditService,
  ) {}

  listExports(period?: string) {
    return this.prisma.payrollExport.findMany({
      where: { period },
      orderBy: { createdAt: 'desc' },
      include: this.exportInclude(),
    });
  }

  async createExport(dto: CreatePayrollExportDto, user: AuthenticatedUser) {
    const run = await this.prisma.calculationRun.findUnique({
      where: { id: dto.calculationRunId },
      include: {
        lines: {
          include: {
            employee: true,
            rubrique: true,
          },
          orderBy: [
            { employee: { matricule: 'asc' } },
            { rubrique: { sortOrder: 'asc' } },
          ],
        },
      },
    });

    if (!run) {
      throw new NotFoundException('Run de calcul introuvable.');
    }

    if (run.lines.length === 0) {
      throw new BadRequestException('Aucune ligne calculée à exporter.');
    }

    const buffer = await this.buildWorkbook(run);
    const fileName = `export-erp-bhm-${run.period}-${Date.now()}.xlsx`;
    const stored = await this.storage.save(
      {
        buffer,
        originalname: fileName,
        mimetype:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        size: buffer.length,
      } as Express.Multer.File,
      run.period,
    );
    const summary = {
      lines: run.lines.length,
      employees: new Set(run.lines.map((line) => line.employeeId)).size,
      rubriques: new Set(run.lines.map((line) => line.rubriqueId)).size,
    };

    const payrollExport = await this.prisma.$transaction(async (tx) => {
      const document = await tx.documentFile.create({
        data: {
          type: DocumentType.ERP_EXPORT,
          period: run.period,
          originalName: fileName,
          mimeType:
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          size: buffer.length,
          storageProvider: stored.storageProvider,
          storageKey: stored.storageKey,
          publicId: stored.publicId,
          storageMetadata: stored.metadata as Prisma.InputJsonValue,
          uploadedById: user.id,
        },
      });

      return tx.payrollExport.create({
        data: {
          period: run.period,
          format: ExportFormat.XLSX,
          status: ExportStatus.GENERATED,
          fileName,
          summary: summary as Prisma.InputJsonValue,
          calculationRunId: run.id,
          documentFileId: document.id,
          createdById: user.id,
        },
        include: this.exportInclude(),
      });
    });

    await this.audit.record({
      userId: user.id,
      action: 'PAYROLL_EXPORT_GENERATED',
      entityType: 'PayrollExport',
      entityId: payrollExport.id,
      period: payrollExport.period,
      metadata: {
        fileName: payrollExport.fileName,
        documentFileId: payrollExport.documentFileId,
        calculationRunId: payrollExport.calculationRunId,
      },
    });

    return payrollExport;
  }

  private async buildWorkbook(run: {
    id: string;
    period: string;
    lines: Array<{
      valueNumber: Prisma.Decimal;
      valueMinutes: number | null;
      employee: { matricule: string; fullName: string; department: string | null };
      rubrique: { code: string; label: string };
    }>;
  }) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'BHM Time Management';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Export ERP');
    sheet.columns = [
      { header: 'Période', key: 'period', width: 12 },
      { header: 'Matricule', key: 'matricule', width: 16 },
      { header: 'Employé', key: 'employee', width: 28 },
      { header: 'Service', key: 'department', width: 20 },
      { header: 'Code rubrique', key: 'rubriqueCode', width: 22 },
      { header: 'Libellé rubrique', key: 'rubriqueLabel', width: 28 },
      { header: 'Valeur', key: 'value', width: 12 },
      { header: 'Minutes', key: 'minutes', width: 12 },
      { header: 'Run calcul', key: 'runId', width: 38 },
    ];

    for (const line of run.lines) {
      sheet.addRow({
        period: run.period,
        matricule: line.employee.matricule,
        employee: line.employee.fullName,
        department: line.employee.department ?? '',
        rubriqueCode: line.rubrique.code,
        rubriqueLabel: line.rubrique.label,
        value: Number(line.valueNumber),
        minutes: line.valueMinutes ?? 0,
        runId: run.id,
      });
    }

    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.autoFilter = {
      from: 'A1',
      to: 'I1',
    };

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  private exportInclude() {
    return {
      calculationRun: true,
      documentFile: true,
      createdBy: {
        select: { id: true, email: true, fullName: true, role: true },
      },
    };
  }
}
