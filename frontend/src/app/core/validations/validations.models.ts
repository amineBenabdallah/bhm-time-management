import { AuthUser } from '../auth/auth.models';
import { Employee } from '../employees/employees.models';
import { OcrExtractionRow } from '../ocr/ocr.models';

export type ValidationStatus = 'DRAFT' | 'VALIDATED' | 'BLOCKED';
export type WorkEntrySource = 'OCR' | 'POINTEUSE' | 'MANUAL';

export type ValidatedTimeEntry = {
  id: string;
  period: string;
  sourceOcrRowId: string | null;
  employeeId: string | null;
  matricule: string | null;
  employeeName: string | null;
  workDate: string | null;
  workCode: string | null;
  workedMinutes: number | null;
  isAbsence: boolean;
  isDisplacement: boolean;
  sourceType: WorkEntrySource;
  status: ValidationStatus;
  errors: string[];
  notes: string | null;
  validatedAt: string | null;
  employee?: Employee | null;
  sourceOcrRow?: OcrExtractionRow | null;
  validatedBy?: AuthUser | null;
};

export type CreateValidationFromOcrResult = {
  created: number;
  entries: ValidatedTimeEntry[];
};
