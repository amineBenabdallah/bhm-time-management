import { AuthUser } from '../auth/auth.models';
import { DocumentFile } from '../documents/documents.models';
import { Employee } from '../employees/employees.models';

export type OcrJobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type OcrSummary = {
  textLength: number;
  pageCount: number;
  candidateRows: number;
  matchedEmployees: number;
  unmatchedEmployees: number;
};

export type OcrExtractionRow = {
  id: string;
  matricule: string | null;
  employeeName: string | null;
  workDate: string | null;
  workCode: string | null;
  workedMinutes: number | null;
  confidence: number | null;
  rawText: string | null;
  employee?: Employee | null;
};

export type OcrJob = {
  id: string;
  status: OcrJobStatus;
  processorName: string | null;
  rawText: string | null;
  summary: OcrSummary | null;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  documentFile: DocumentFile;
  rows: OcrExtractionRow[];
  createdBy?: AuthUser;
};
