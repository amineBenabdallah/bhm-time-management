import { AuthUser } from '../auth/auth.models';

export type AuditLog = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  period: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user?: AuthUser | null;
};
