import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  it('records a generic audit event', async () => {
    const created = {
      id: 'audit-id',
      action: 'TEST_ACTION',
      entityType: 'TEST',
    };
    const prisma = {
      auditLog: {
        create: jest.fn().mockResolvedValue(created),
      },
    } as unknown as PrismaService;
    const service = new AuditService(prisma);

    await expect(
      service.record({
        userId: 'user-id',
        action: 'TEST_ACTION',
        entityType: 'TEST',
        entityId: 'entity-id',
        period: '2026-07',
        metadata: { ok: true },
      }),
    ).resolves.toEqual(created);

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'user-id',
        action: 'TEST_ACTION',
        entityType: 'TEST',
        entityId: 'entity-id',
        period: '2026-07',
        metadata: { ok: true },
      }),
    });
  });
});
