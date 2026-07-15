import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  CalculationRunStatus,
  Employee,
  PayrollRubrique,
  Prisma,
  RubriqueOperation,
  RubriqueValueType,
  ValidationStatus,
  ValidatedTimeEntry,
} from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRubriqueDto } from './dto/create-rubrique.dto';
import { RunCalculationDto } from './dto/run-calculation.dto';
import { UpsertHolidayDto } from './dto/upsert-holiday.dto';

type EntryWithEmployee = ValidatedTimeEntry & {
  employeeId: string;
  employee: Employee;
};

type CalculatedLine = {
  employeeId: string;
  rubriqueId: string;
  valueMinutes: number;
  valueNumber: number;
  rawData: Record<string, unknown>;
};

const DAILY_STANDARD_MINUTES = 8 * 60;

@Injectable()
export class CalculationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listRubriques() {
    await this.ensureDefaultRubriques();
    return this.prisma.payrollRubrique.findMany({
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
  }

  async createRubrique(dto: CreateRubriqueDto, user?: AuthenticatedUser) {
    const rubrique = await this.prisma.payrollRubrique.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        label: dto.label.trim(),
        operation: dto.operation,
        valueType: dto.valueType ?? RubriqueValueType.HOURS,
        sortOrder: dto.sortOrder ?? 100,
        isActive: dto.isActive ?? true,
      },
    });

    await this.audit.record({
      userId: user?.id,
      action: 'RUBRIQUE_CREATED',
      entityType: 'PayrollRubrique',
      entityId: rubrique.id,
      metadata: { code: rubrique.code, operation: rubrique.operation },
    });

    return rubrique;
  }

  listRuns(period?: string) {
    return this.prisma.calculationRun.findMany({
      where: { period },
      orderBy: { createdAt: 'desc' },
      include: this.runInclude(),
    });
  }

  async getRun(id: string) {
    const run = await this.prisma.calculationRun.findUnique({
      where: { id },
      include: this.runInclude(),
    });

    if (!run) {
      throw new NotFoundException('Calcul introuvable.');
    }

    return run;
  }

  async runCalculation(dto: RunCalculationDto, user: AuthenticatedUser) {
    const rubriques = await this.activeRubriques();
    const entries = await this.prisma.validatedTimeEntry.findMany({
      where: {
        period: dto.period,
        status: ValidationStatus.VALIDATED,
      },
      include: { employee: true },
      orderBy: [{ employeeId: 'asc' }, { workDate: 'asc' }],
    });

    const validEntries = entries.filter(
      (entry): entry is EntryWithEmployee => Boolean(entry.employeeId && entry.employee),
    );
    if (validEntries.length === 0) {
      throw new BadRequestException('Aucune ligne validée disponible pour cette période.');
    }

    const holidays = await this.holidayDateSet(dto.period);
    const entriesByEmployee = this.groupByEmployee(validEntries);
    const lines = [...entriesByEmployee.values()].flatMap((employeeEntries) =>
      rubriques.map((rubrique) => this.calculateRubriqueLine(rubrique, employeeEntries, holidays)),
    );
    const summary = this.buildSummary(validEntries, rubriques, lines);

    const run = await this.prisma.calculationRun.create({
      data: {
        period: dto.period,
        status: CalculationRunStatus.COMPLETED,
        summary: summary as unknown as Prisma.InputJsonValue,
        createdById: user.id,
        completedAt: new Date(),
        lines: {
          create: lines.map((line) => ({
            period: dto.period,
            employeeId: line.employeeId,
            rubriqueId: line.rubriqueId,
            valueMinutes: line.valueMinutes,
            valueNumber: line.valueNumber,
            rawData: line.rawData as Prisma.InputJsonValue,
          })),
        },
      },
      include: this.runInclude(),
    });

    await this.audit.record({
      userId: user.id,
      action: 'CALCULATION_RUN_COMPLETED',
      entityType: 'CalculationRun',
      entityId: run.id,
      period: run.period,
      metadata: run.summary as Record<string, unknown>,
    });

    return run;
  }

  async listHolidays(year?: string) {
    return this.prisma.holiday.findMany({
      where: year
        ? {
            date: {
              gte: new Date(`${year}-01-01T00:00:00.000Z`),
              lt: new Date(`${Number(year) + 1}-01-01T00:00:00.000Z`),
            },
          }
        : undefined,
      orderBy: { date: 'asc' },
    });
  }

  async upsertHoliday(dto: UpsertHolidayDto, user?: AuthenticatedUser) {
    const date = this.onlyDate(dto.date);

    const holiday = await this.prisma.holiday.upsert({
      where: { date },
      update: {
        label: dto.label.trim(),
        isPaid: dto.isPaid ?? true,
      },
      create: {
        date,
        label: dto.label.trim(),
        isPaid: dto.isPaid ?? true,
      },
    });

    await this.audit.record({
      userId: user?.id,
      action: 'HOLIDAY_UPSERTED',
      entityType: 'Holiday',
      entityId: holiday.id,
      period: holiday.date.toISOString().slice(0, 7),
      metadata: { date: holiday.date.toISOString().slice(0, 10), label: holiday.label },
    });

    return holiday;
  }

  private async activeRubriques() {
    await this.ensureDefaultRubriques();

    return this.prisma.payrollRubrique.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
  }

  private async ensureDefaultRubriques() {
    const defaults: Array<{
      code: string;
      label: string;
      operation: RubriqueOperation;
      sortOrder: number;
    }> = [
      {
        code: 'HEURES_TRAVAILLEES',
        label: 'Heures travaillées',
        operation: RubriqueOperation.SUM_WORKED_MINUTES,
        sortOrder: 10,
      },
      {
        code: 'HEURES_NORMALES',
        label: 'Heures normales',
        operation: RubriqueOperation.NORMAL_HOURS,
        sortOrder: 20,
      },
      {
        code: 'HEURES_SUPPLEMENTAIRES',
        label: 'Heures supplémentaires',
        operation: RubriqueOperation.OVERTIME_HOURS,
        sortOrder: 30,
      },
      {
        code: 'HEURES_ABSENCE',
        label: 'Heures absence',
        operation: RubriqueOperation.ABSENCE_HOURS,
        sortOrder: 40,
      },
      {
        code: 'HEURES_RETARD',
        label: 'Heures retard / manque',
        operation: RubriqueOperation.SHORTFALL_HOURS,
        sortOrder: 50,
      },
      {
        code: 'HEURES_FERIE_TRAVAILLEES',
        label: 'Heures travaillées jour férié',
        operation: RubriqueOperation.HOLIDAY_WORKED_HOURS,
        sortOrder: 60,
      },
      {
        code: 'DEPLACEMENT',
        label: 'Déplacement',
        operation: RubriqueOperation.DISPLACEMENT_DAYS,
        sortOrder: 70,
      },
    ];

    await Promise.all(
      defaults.map((rubrique) =>
        this.prisma.payrollRubrique.upsert({
          where: { code: rubrique.code },
          update: {
            label: rubrique.label,
            operation: rubrique.operation,
            valueType: RubriqueValueType.HOURS,
            sortOrder: rubrique.sortOrder,
          },
          create: {
            ...rubrique,
            valueType: RubriqueValueType.HOURS,
          },
        }),
      ),
    );
  }

  private calculateRubriqueLine(
    rubrique: PayrollRubrique,
    entries: EntryWithEmployee[],
    holidays: Set<string>,
  ): CalculatedLine {
    const valueMinutes = entries.reduce(
      (total, entry) => total + this.entryMinutesForOperation(entry, rubrique.operation, holidays),
      0,
    );

    return {
      employeeId: entries[0].employeeId as string,
      rubriqueId: rubrique.id,
      valueMinutes,
      valueNumber: this.valueNumber(rubrique.valueType, valueMinutes),
      rawData: {
        rubriqueCode: rubrique.code,
        operation: rubrique.operation,
        sourceEntryIds: entries.map((entry) => entry.id),
      },
    };
  }

  private entryMinutesForOperation(
    entry: EntryWithEmployee,
    operation: RubriqueOperation,
    holidays: Set<string>,
  ) {
    const workedMinutes = entry.workedMinutes ?? 0;
    const isHoliday = entry.workDate
      ? holidays.has(this.dateKey(entry.workDate))
      : false;

    switch (operation) {
      case RubriqueOperation.SUM_WORKED_MINUTES:
        return entry.isAbsence ? 0 : workedMinutes;
      case RubriqueOperation.NORMAL_HOURS:
        return entry.isAbsence || isHoliday
          ? 0
          : Math.min(workedMinutes, DAILY_STANDARD_MINUTES);
      case RubriqueOperation.OVERTIME_HOURS:
        return entry.isAbsence || isHoliday
          ? 0
          : Math.max(workedMinutes - DAILY_STANDARD_MINUTES, 0);
      case RubriqueOperation.ABSENCE_HOURS:
        return entry.isAbsence
          ? workedMinutes > 0
            ? workedMinutes
            : DAILY_STANDARD_MINUTES
          : 0;
      case RubriqueOperation.SHORTFALL_HOURS:
        return entry.isAbsence || isHoliday
          ? 0
          : Math.max(DAILY_STANDARD_MINUTES - workedMinutes, 0);
      case RubriqueOperation.HOLIDAY_WORKED_HOURS:
        return !entry.isAbsence && isHoliday ? workedMinutes : 0;
      case RubriqueOperation.DISPLACEMENT_DAYS:
        return entry.isDisplacement ? DAILY_STANDARD_MINUTES : 0;
      case RubriqueOperation.FIXED_ZERO:
        return 0;
    }
  }

  private valueNumber(valueType: RubriqueValueType, valueMinutes: number) {
    if (valueType === RubriqueValueType.DAYS) {
      return Number((valueMinutes / DAILY_STANDARD_MINUTES).toFixed(2));
    }

    if (valueType === RubriqueValueType.COUNT) {
      return valueMinutes > 0 ? 1 : 0;
    }

    return Number((valueMinutes / 60).toFixed(2));
  }

  private groupByEmployee(entries: EntryWithEmployee[]) {
    const groups = new Map<string, EntryWithEmployee[]>();

    for (const entry of entries) {
      const group = groups.get(entry.employeeId as string) ?? [];
      group.push(entry);
      groups.set(entry.employeeId as string, group);
    }

    return groups;
  }

  private async holidayDateSet(period: string) {
    const [year, month] = period.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));
    const holidays = await this.prisma.holiday.findMany({
      where: { date: { gte: start, lt: end } },
    });

    return new Set(holidays.map((holiday) => this.dateKey(holiday.date)));
  }

  private buildSummary(
    entries: EntryWithEmployee[],
    rubriques: PayrollRubrique[],
    lines: CalculatedLine[],
  ) {
    return {
      employees: new Set(entries.map((entry) => entry.employeeId)).size,
      validatedEntries: entries.length,
      rubriques: rubriques.length,
      lines: lines.length,
      totalHours: Number(
        (lines.reduce((sum, line) => sum + line.valueMinutes, 0) / 60).toFixed(2),
      ),
    };
  }

  private onlyDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Date invalide.');
    }

    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }

  private dateKey(value: Date) {
    return value.toISOString().slice(0, 10);
  }

  private runInclude() {
    return {
      createdBy: {
        select: { id: true, email: true, fullName: true, role: true },
      },
      lines: {
        orderBy: [
          { employee: { matricule: 'asc' as const } },
          { rubrique: { sortOrder: 'asc' as const } },
        ],
        include: {
          employee: true,
          rubrique: true,
        },
      },
    };
  }
}
