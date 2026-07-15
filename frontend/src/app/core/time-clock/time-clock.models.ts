import { AuthUser } from '../auth/auth.models';
import { DocumentFile } from '../documents/documents.models';
import { Employee } from '../employees/employees.models';

export type TimeClockImportSummary = {
  total: number;
  valid: number;
  invalid: number;
  matchedEmployees: number;
  unmatchedEmployees: number;
};

export type TimeClockEntry = {
  id: string;
  matricule: string | null;
  fullName: string | null;
  workDate: string | null;
  checkIn: string | null;
  checkOut: string | null;
  workedMinutes: number | null;
  errors: string[];
  employee?: Employee | null;
};

export type TimeClockImport = {
  id: string;
  period: string;
  fileName: string;
  status: 'PENDING' | 'IMPORTED' | 'HAS_ERRORS';
  summary: TimeClockImportSummary;
  documentFile: DocumentFile;
  rows: TimeClockEntry[];
  createdBy?: AuthUser;
  createdAt: string;
};
