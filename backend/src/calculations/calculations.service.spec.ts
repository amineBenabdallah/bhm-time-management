import { RubriqueOperation, RubriqueValueType } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CalculationsService } from './calculations.service';

describe('CalculationsService', () => {
  it('normalizes custom rubrique codes before creation', async () => {
    const created = {
      id: 'rubrique-id',
      code: 'PRIME_PANIER',
      label: 'Prime panier',
      operation: RubriqueOperation.FIXED_ZERO,
      valueType: RubriqueValueType.HOURS,
      sortOrder: 100,
      isActive: true,
    };
    const prisma = {
      payrollRubrique: {
        create: jest.fn().mockResolvedValue(created),
      },
    } as unknown as PrismaService;
    const audit = {
      record: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    } as unknown as AuditService;
    const service = new CalculationsService(prisma, audit);

    await expect(
      service.createRubrique({
        code: 'prime_panier',
        label: 'Prime panier',
        operation: RubriqueOperation.FIXED_ZERO,
      }),
    ).resolves.toEqual(created);

    expect(prisma.payrollRubrique.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        code: 'PRIME_PANIER',
        valueType: RubriqueValueType.HOURS,
        isActive: true,
      }),
    });
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'RUBRIQUE_CREATED',
        entityType: 'PayrollRubrique',
      }),
    );
  });
});
