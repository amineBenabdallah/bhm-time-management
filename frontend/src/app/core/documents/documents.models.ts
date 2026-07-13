import { AuthUser } from '../auth/auth.models';

export type DocumentType =
  | 'EMPLOYEE_LIST'
  | 'POINTEUSE_REPORT'
  | 'TIME_SHEET_SCAN'
  | 'ERP_EXPORT'
  | 'OTHER';

export type DocumentFile = {
  id: string;
  type: DocumentType;
  period: string;
  originalName: string;
  mimeType: string;
  size: number;
  storageProvider: 'LOCAL' | 'CLOUDINARY';
  uploadedAt: string;
  uploadedBy?: AuthUser;
};
