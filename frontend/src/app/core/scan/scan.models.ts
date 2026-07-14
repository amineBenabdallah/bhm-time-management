import { AuthUser } from '../auth/auth.models';
import { DocumentFile } from '../documents/documents.models';

export type ScanSessionStatus = 'OPEN' | 'COMPLETED' | 'EXPIRED';

export type ScanPhoto = {
  id: string;
  orderIndex: number;
  documentFile: DocumentFile;
};

export type ScanSession = {
  id: string;
  token: string;
  period: string;
  status: ScanSessionStatus;
  createdAt: string;
  expiresAt: string;
  completedAt: string | null;
  mobileUrl?: string;
  qrCodeDataUrl?: string;
  photos: ScanPhoto[];
  createdBy?: AuthUser;
};
