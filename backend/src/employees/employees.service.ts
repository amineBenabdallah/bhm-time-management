import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Employee, EmployeeImportAction, EmployeeImportStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { ImportEmployeesDto } from './dto/import-employees.dto';
import { EmployeeFileParserService } from './employee-file-parser.service';
import { EmployeeImportSummary, ParsedEmployeeRow } from './employees.types';

type ClassifiedEmployeeRow = ParsedEmployeeRow & {
  action: EmployeeImportAction;
  employeeId: string | null;
};

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parser: EmployeeFileParserService,
  ) {}

  listEmployees() {
    return this.prisma.employee.findMany({
      orderBy: [{ isActive: 'desc' }, { fullName: 'asc' }],
    });
  }

  async previewImport(
    dto: ImportEmployeesDto,
    file: Express.Multer.File,
    user: AuthenticatedUser,
  ) {
    const parsedRows = await this.parser.parse(file);
    const classifiedRows = await this.classifyRows(parsedRows);
    const summary = this.buildSummary(classifiedRows);

    return this.prisma.employeeImport.create({
      data: {
        period: dto.period,
        fileName: file.originalname,
        summary,
        createdById: user.id,
        rows: {
          create: classifiedRows.map((row) => ({
            employeeId: row.employeeId,
            matricule: row.matricule,
            firstName: row.firstName,
            lastName: row.lastName,
            fullName: row.fullName,
            jobTitle: row.jobTitle,
            department: row.department,
            action: row.action,
            errors: row.errors as Prisma.InputJsonValue,
            rawData: row.rawData as Prisma.InputJsonValue,
          })),
        },
      },
      include: {
        rows: {
          orderBy: [{ action: 'asc' }, { fullName: 'asc' }],
        },
      },
    });
  }

  getImport(importId: string) {
    return this.prisma.employeeImport.findUnique({
      where: { id: importId },
      include: {
        rows: {
          orderBy: [{ action: 'asc' }, { fullName: 'asc' }],
        },
      },
    });
  }

  async confirmImport(importId: string, user: AuthenticatedUser) {
    const employeeImport = await this.prisma.employeeImport.findUnique({
      where: { id: importId },
      include: { rows: true },
    });

    if (!employeeImport) {
      throw new NotFoundException('Import employés introuvable.');
    }

    if (employeeImport.status !== EmployeeImportStatus.PENDING) {
      throw new BadRequestException('Cet import a déjà été traité.');
    }

    const blockingRows = employeeImport.rows.filter(
      (row) => row.action === EmployeeImportAction.INVALID,
    );
    if (blockingRows.length > 0) {
      throw new BadRequestException(
        'Impossible de confirmer un import avec des lignes invalides.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      for (const row of employeeImport.rows) {
        if (row.action === EmployeeImportAction.UNCHANGED) {
          continue;
        }

        if (row.action === EmployeeImportAction.DEACTIVATE && row.employeeId) {
          await tx.employee.update({
            where: { id: row.employeeId },
            data: { isActive: false, importedAt: new Date() },
          });
          continue;
        }

        if (!row.matricule || !row.fullName) {
          continue;
        }

        const data = {
          firstName: row.firstName,
          lastName: row.lastName,
          fullName: row.fullName,
          jobTitle: row.jobTitle,
          department: row.department,
          isActive: true,
          importedAt: new Date(),
        };

        if (row.employeeId) {
          await tx.employee.update({
            where: { id: row.employeeId },
            data,
          });
          continue;
        }

        await tx.employee.create({
          data: {
            matricule: row.matricule,
            ...data,
          },
        });
      }

      await tx.employeeImport.update({
        where: { id: importId },
        data: {
          status: EmployeeImportStatus.CONFIRMED,
          confirmedById: user.id,
          confirmedAt: new Date(),
        },
      });
    });

    return this.getImport(importId);
  }

  private async classifyRows(
    parsedRows: ParsedEmployeeRow[],
  ): Promise<ClassifiedEmployeeRow[]> {
    const matricules = parsedRows
      .map((row) => row.matricule)
      .filter((matricule): matricule is string => Boolean(matricule));

    const existingEmployees = await this.prisma.employee.findMany({
      where: { matricule: { in: matricules } },
    });
    const existingByMatricule = new Map(
      existingEmployees.map((employee) => [employee.matricule, employee]),
    );

    const classifiedRows = parsedRows.map<ClassifiedEmployeeRow>((row) => {
      if (row.errors.length > 0 || !row.matricule || !row.fullName) {
        return { ...row, employeeId: null, action: EmployeeImportAction.INVALID };
      }

      const existing = existingByMatricule.get(row.matricule);
      if (!existing) {
        return { ...row, employeeId: null, action: EmployeeImportAction.NEW };
      }

      if (!existing.isActive) {
        return {
          ...row,
          employeeId: existing.id,
          action: EmployeeImportAction.REACTIVATE,
        };
      }

      const changed = this.employeeChanged(existing, row);
      return {
        ...row,
        employeeId: existing.id,
        action: changed ? EmployeeImportAction.UPDATE : EmployeeImportAction.UNCHANGED,
      };
    });

    const importedMatricules = new Set(matricules);
    const missingActiveEmployees = await this.prisma.employee.findMany({
      where: {
        isActive: true,
        matricule: { notIn: Array.from(importedMatricules) },
      },
    });

    for (const employee of missingActiveEmployees) {
      classifiedRows.push({
        employeeId: employee.id,
        matricule: employee.matricule,
        firstName: employee.firstName,
        lastName: employee.lastName,
        fullName: employee.fullName,
        jobTitle: employee.jobTitle,
        department: employee.department,
        action: EmployeeImportAction.DEACTIVATE,
        errors: [],
        rawData: { reason: 'missing_from_monthly_file' },
      });
    }

    return classifiedRows;
  }

  private employeeChanged(employee: Employee, row: ParsedEmployeeRow) {
    return (
      this.clean(employee.firstName) !== this.clean(row.firstName) ||
      this.clean(employee.lastName) !== this.clean(row.lastName) ||
      this.clean(employee.fullName) !== this.clean(row.fullName) ||
      this.clean(employee.jobTitle) !== this.clean(row.jobTitle) ||
      this.clean(employee.department) !== this.clean(row.department)
    );
  }

  private clean(value: string | null) {
    return value?.trim() || null;
  }

  private buildSummary(rows: ClassifiedEmployeeRow[]): EmployeeImportSummary {
    const summary: EmployeeImportSummary = {
      total: rows.length,
      NEW: 0,
      UPDATE: 0,
      UNCHANGED: 0,
      REACTIVATE: 0,
      DEACTIVATE: 0,
      INVALID: 0,
    };

    for (const row of rows) {
      summary[row.action] += 1;
    }

    return summary;
  }
}
