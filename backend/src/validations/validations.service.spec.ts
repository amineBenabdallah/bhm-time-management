import { ValidationStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { ValidationsService } from './validations.service';

describe('ValidationsService', () => {
  it('keeps an entry blocked when the employee cannot be resolved', async () => {
    const prisma = {
      validatedTimeEntry: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'entry-id',
          period: '2026-07',
          matricule: 'UNKNOWN',
          employeeName: null,
          employeeId: null,
          workDate: null,
          workedMinutes: null,
          isAbsence: false,
          notes: null,
        }),
        update: jest.fn().mockResolvedValue({
          id: 'entry-id',
          status: ValidationStatus.BLOCKED,
          errors: ['EMPLOYEE_NOT_FOUND'],
        }),
      },
      employee: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;
    const audit = {
      record: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    } as unknown as AuditService;
    const service = new ValidationsService(prisma, audit);

    await expect(
      service.updateEntry('entry-id', {
        matricule: 'UNKNOWN',
        workDate: '2026-07-13',
        workedMinutes: 480,
      }, {
        id: 'user-id',
        email: 'rh@bhm.local',
        fullName: 'RH BHM',
        role: 'RESPONSABLE_RH',
      }),
    ).resolves.toEqual({
      id: 'entry-id',
      status: ValidationStatus.BLOCKED,
      errors: ['EMPLOYEE_NOT_FOUND'],
    });

    expect(prisma.validatedTimeEntry.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: ValidationStatus.BLOCKED,
          errors: ['EMPLOYEE_NOT_FOUND'],
        }),
      }),
    );
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'VALIDATION_ENTRY_UPDATED',
        entityType: 'ValidatedTimeEntry',
      }),
    );
  });
});
