import { EmployeeImportAction } from '@prisma/client';

export type EmployeeImportSummary = Record<EmployeeImportAction, number> & {
  total: number;
};

export type ParsedEmployeeRow = {
  matricule: string | null;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  jobTitle: string | null;
  department: string | null;
  rawData: Record<string, string>;
  errors: string[];
};
