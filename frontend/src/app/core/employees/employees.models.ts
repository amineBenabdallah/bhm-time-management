export type Employee = {
  id: string;
  matricule: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  jobTitle: string | null;
  department: string | null;
  isActive: boolean;
  importedAt: string | null;
};

export type EmployeeImportAction =
  | 'NEW'
  | 'UPDATE'
  | 'UNCHANGED'
  | 'REACTIVATE'
  | 'DEACTIVATE'
  | 'INVALID';

export type EmployeeImportSummary = Record<EmployeeImportAction, number> & {
  total: number;
};

export type EmployeeImportRow = {
  id: string;
  matricule: string | null;
  fullName: string | null;
  jobTitle: string | null;
  department: string | null;
  action: EmployeeImportAction;
  errors: string[];
};

export type EmployeeImport = {
  id: string;
  period: string;
  fileName: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  summary: EmployeeImportSummary;
  rows: EmployeeImportRow[];
};
