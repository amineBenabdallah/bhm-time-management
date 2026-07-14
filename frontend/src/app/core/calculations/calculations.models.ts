import { AuthUser } from '../auth/auth.models';
import { Employee } from '../employees/employees.models';

export type RubriqueOperation =
  | 'SUM_WORKED_MINUTES'
  | 'NORMAL_HOURS'
  | 'OVERTIME_HOURS'
  | 'ABSENCE_HOURS'
  | 'SHORTFALL_HOURS'
  | 'HOLIDAY_WORKED_HOURS'
  | 'FIXED_ZERO';

export type PayrollRubrique = {
  id: string;
  code: string;
  label: string;
  valueType: 'HOURS' | 'DAYS' | 'AMOUNT' | 'COUNT';
  operation: RubriqueOperation;
  isActive: boolean;
  sortOrder: number;
};

export type CalculationLine = {
  id: string;
  period: string;
  employee: Employee;
  rubrique: PayrollRubrique;
  valueMinutes: number | null;
  valueNumber: string;
};

export type CalculationRun = {
  id: string;
  period: string;
  status: 'COMPLETED' | 'FAILED';
  summary: {
    employees: number;
    validatedEntries: number;
    rubriques: number;
    lines: number;
    totalHours: number;
  };
  createdAt: string;
  completedAt: string | null;
  createdBy?: AuthUser;
  lines: CalculationLine[];
};

export type Holiday = {
  id: string;
  date: string;
  label: string;
  isPaid: boolean;
};
