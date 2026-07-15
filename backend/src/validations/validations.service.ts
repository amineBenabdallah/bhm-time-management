import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OcrJobStatus,
  Prisma,
  TimeClockImportStatus,
  ValidationStatus,
  ValidatedTimeEntry,
  WorkEntrySource,
} from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFromOcrDto } from './dto/create-from-ocr.dto';
import { UpdateValidationEntryDto } from './dto/update-validation-entry.dto';
import { ValidatePeriodDto } from './dto/validate-period.dto';

type ValidationErrors = string[];

@Injectable()
export class ValidationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  listEntries(period?: string) {
    return this.prisma.validatedTimeEntry.findMany({
      where: { period },
      orderBy: [{ workDate: 'asc' }, { matricule: 'asc' }, { createdAt: 'asc' }],
      include: this.entryInclude(),
    });
  }

  async createFromOcr(dto: CreateFromOcrDto, user: AuthenticatedUser) {
    const job = await this.prisma.ocrJob.findUnique({
      where: { id: dto.ocrJobId },
      include: {
        documentFile: true,
        rows: {
          include: { employee: true, validatedEntry: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!job) {
      throw new NotFoundException('Traitement OCR introuvable.');
    }

    if (job.status !== OcrJobStatus.COMPLETED) {
      throw new BadRequestException('Le traitement OCR doit être terminé avant validation.');
    }

    const createdEntries: ValidatedTimeEntry[] = [];

    for (const row of job.rows) {
      if (row.validatedEntry) {
        continue;
      }

      const employee = row.employeeId
        ? row.employee
        : row.matricule
          ? await this.prisma.employee.findUnique({ where: { matricule: row.matricule } })
          : null;
      const resolved = await this.resolveOcrRow({
        employeeId: employee?.id,
        matricule: row.matricule,
        workDate: row.workDate,
        workCode: row.workCode,
        workedMinutes: row.workedMinutes,
      });
      const errors = this.validateValues({
        employeeId: employee?.id,
        matricule: row.matricule,
        workDate: row.workDate,
        workedMinutes: resolved.workedMinutes,
        isAbsence: resolved.isAbsence,
      });
      errors.push(...resolved.errors);

      const entry = await this.prisma.validatedTimeEntry.create({
        data: {
          period: job.documentFile.period,
          sourceOcrRowId: row.id,
          sourceTimeClockEntryId: resolved.sourceTimeClockEntryId,
          employeeId: employee?.id,
          matricule: row.matricule,
          employeeName: row.employeeName ?? employee?.fullName,
          workDate: row.workDate,
          workCode: resolved.workCode,
          workedMinutes: resolved.workedMinutes,
          isAbsence: resolved.isAbsence,
          isDisplacement: resolved.isDisplacement,
          sourceType: resolved.sourceType,
          status:
            errors.length > 0 ? ValidationStatus.BLOCKED : ValidationStatus.DRAFT,
          errors: errors as Prisma.InputJsonValue,
        },
      });

      createdEntries.push(entry);
    }

    await this.audit.record({
      userId: user.id,
      action: 'VALIDATION_PREPARED_FROM_OCR',
      entityType: 'OcrJob',
      entityId: job.id,
      period: job.documentFile.period,
      metadata: { created: createdEntries.length },
    });

    return {
      created: createdEntries.length,
      entries: await this.listEntries(job.documentFile.period),
    };
  }

  async updateEntry(id: string, dto: UpdateValidationEntryDto, user: AuthenticatedUser) {
    const entry = await this.prisma.validatedTimeEntry.findUnique({
      where: { id },
    });

    if (!entry) {
      throw new NotFoundException('Ligne de validation introuvable.');
    }

    const matricule = dto.matricule?.trim().toUpperCase() ?? entry.matricule;
    const employee = matricule
      ? await this.prisma.employee.findUnique({ where: { matricule } })
      : null;
    const workDate =
      dto.workDate !== undefined ? this.parseDate(dto.workDate) : entry.workDate;
    const workedMinutes =
      dto.workedMinutes !== undefined ? dto.workedMinutes : entry.workedMinutes;
    const isAbsence =
      dto.isAbsence !== undefined ? dto.isAbsence : entry.isAbsence;
    const workCode =
      dto.workCode !== undefined ? dto.workCode?.trim().toUpperCase() : entry.workCode;
    const isDisplacement =
      dto.isDisplacement !== undefined ? dto.isDisplacement : entry.isDisplacement;
    const errors = this.validateValues({
      employeeId: employee?.id,
      matricule,
      workDate,
      workedMinutes,
      isAbsence,
    });

    const updated = await this.prisma.validatedTimeEntry.update({
      where: { id },
      data: {
        matricule,
        employeeId: employee?.id,
        employeeName: dto.employeeName ?? employee?.fullName ?? entry.employeeName,
        workDate,
        workCode,
        workedMinutes,
        isAbsence,
        isDisplacement,
        sourceType: WorkEntrySource.MANUAL,
        notes: dto.notes ?? entry.notes,
        status:
          errors.length > 0 ? ValidationStatus.BLOCKED : ValidationStatus.DRAFT,
        errors: errors as Prisma.InputJsonValue,
        validatedAt: null,
        validatedById: null,
      },
      include: this.entryInclude(),
    });

    await this.audit.record({
      userId: user.id,
      action: 'VALIDATION_ENTRY_UPDATED',
      entityType: 'ValidatedTimeEntry',
      entityId: updated.id,
      period: updated.period,
      metadata: { status: updated.status, errors: updated.errors },
    });

    return updated;
  }

  async validateEntry(id: string, user: AuthenticatedUser) {
    const entry = await this.prisma.validatedTimeEntry.findUnique({
      where: { id },
    });

    if (!entry) {
      throw new NotFoundException('Ligne de validation introuvable.');
    }

    const errors = this.asErrors(entry.errors);
    if (errors.length > 0) {
      throw new BadRequestException('Corriger les erreurs avant validation.');
    }

    const validated = await this.prisma.validatedTimeEntry.update({
      where: { id },
      data: {
        status: ValidationStatus.VALIDATED,
        validatedAt: new Date(),
        validatedById: user.id,
      },
      include: this.entryInclude(),
    });

    await this.audit.record({
      userId: user.id,
      action: 'VALIDATION_ENTRY_VALIDATED',
      entityType: 'ValidatedTimeEntry',
      entityId: validated.id,
      period: validated.period,
    });

    return validated;
  }

  async validatePeriod(dto: ValidatePeriodDto, user: AuthenticatedUser) {
    const entries = await this.prisma.validatedTimeEntry.findMany({
      where: { period: dto.period },
    });

    const blocked = entries.filter((entry) => this.asErrors(entry.errors).length > 0);
    if (blocked.length > 0) {
      throw new BadRequestException('Validation globale impossible: erreurs bloquantes.');
    }

    await this.prisma.validatedTimeEntry.updateMany({
      where: { period: dto.period },
      data: {
        status: ValidationStatus.VALIDATED,
        validatedAt: new Date(),
        validatedById: user.id,
      },
    });

    await this.audit.record({
      userId: user.id,
      action: 'VALIDATION_PERIOD_VALIDATED',
      entityType: 'ValidatedTimeEntry',
      period: dto.period,
      metadata: { entries: entries.length },
    });

    return this.listEntries(dto.period);
  }

  private validateValues(values: {
    employeeId?: string | null;
    matricule?: string | null;
    workDate?: Date | null;
    workedMinutes?: number | null;
    isAbsence: boolean;
  }): ValidationErrors {
    const errors: ValidationErrors = [];

    if (!values.matricule || !values.employeeId) {
      errors.push('EMPLOYEE_NOT_FOUND');
    }

    if (!values.workDate) {
      errors.push('WORK_DATE_REQUIRED');
    }

    if (!values.isAbsence && (!values.workedMinutes || values.workedMinutes <= 0)) {
      errors.push('WORKED_MINUTES_REQUIRED');
    }

    return errors;
  }

  private async resolveOcrRow(values: {
    employeeId?: string | null;
    matricule?: string | null;
    workDate?: Date | null;
    workCode?: string | null;
    workedMinutes?: number | null;
  }) {
    const workCode = values.workCode?.trim().toUpperCase() ?? null;
    const errors: ValidationErrors = [];

    if (workCode === 'A') {
      return {
        workCode,
        workedMinutes: null,
        isAbsence: true,
        isDisplacement: false,
        sourceType: WorkEntrySource.OCR,
        sourceTimeClockEntryId: undefined,
        errors,
      };
    }

    if (workCode === 'D') {
      const timeClockEntry = await this.findPointeuseEntry(
        values.employeeId,
        values.workDate,
      );

      if (!timeClockEntry?.workedMinutes) {
        errors.push('POINTEUSE_ENTRY_NOT_FOUND');
      }

      return {
        workCode,
        workedMinutes: timeClockEntry?.workedMinutes ?? null,
        isAbsence: false,
        isDisplacement: true,
        sourceType: timeClockEntry ? WorkEntrySource.POINTEUSE : WorkEntrySource.OCR,
        sourceTimeClockEntryId: timeClockEntry?.id,
        errors,
      };
    }

    return {
      workCode,
      workedMinutes: values.workedMinutes ?? null,
      isAbsence: false,
      isDisplacement: false,
      sourceType: WorkEntrySource.OCR,
      sourceTimeClockEntryId: undefined,
      errors,
    };
  }

  private async findPointeuseEntry(employeeId?: string | null, workDate?: Date | null) {
    if (!employeeId || !workDate) {
      return null;
    }

    const start = new Date(Date.UTC(
      workDate.getUTCFullYear(),
      workDate.getUTCMonth(),
      workDate.getUTCDate(),
    ));
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);

    return this.prisma.timeClockEntry.findFirst({
      where: {
        employeeId,
        workDate: { gte: start, lt: end },
        import: { status: TimeClockImportStatus.IMPORTED },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private parseDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Date de travail invalide.');
    }

    return date;
  }

  private asErrors(value: unknown): ValidationErrors {
    return Array.isArray(value) ? value.map(String) : [];
  }

  private entryInclude() {
    return {
      employee: true,
      sourceOcrRow: {
        include: {
          job: {
            include: { documentFile: true },
          },
        },
      },
      sourceTimeClockEntry: {
        include: { import: true },
      },
      validatedBy: {
        select: { id: true, email: true, fullName: true, role: true },
      },
    };
  }
}
