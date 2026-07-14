import { AuthUser } from '../auth/auth.models';
import { CalculationRun } from '../calculations/calculations.models';
import { DocumentFile } from '../documents/documents.models';

export type PayrollExport = {
  id: string;
  period: string;
  format: 'XLSX';
  status: 'GENERATED' | 'FAILED';
  fileName: string;
  summary: {
    lines: number;
    employees: number;
    rubriques: number;
  };
  calculationRun: CalculationRun;
  documentFile: DocumentFile;
  createdBy?: AuthUser;
  createdAt: string;
};
