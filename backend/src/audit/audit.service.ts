import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type AuditRecordInput = {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  period?: string | null;
  metadata?: Record<string, unknown>;
};

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  listLogs(filters: {
    period?: string;
    action?: string;
    entityType?: string;
    limit?: number;
  }) {
    return this.prisma.auditLog.findMany({
      where: {
        period: filters.period,
        action: filters.action,
        entityType: filters.entityType,
      },
      take: Math.min(filters.limit ?? 50, 200),
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, email: true, fullName: true, role: true },
        },
      },
    });
  }

  record(input: AuditRecordInput) {
    return this.prisma.auditLog.create({
      data: {
        userId: input.userId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        period: input.period,
        metadata: input.metadata as Prisma.InputJsonValue,
      },
    });
  }
}
