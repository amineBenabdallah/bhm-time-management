import { NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { DocumentStorageService } from '../documents/document-storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { PayrollExportService } from './payroll-export.service';

describe('PayrollExportService', () => {
  it('rejects export creation when the calculation run does not exist', async () => {
    const prisma = {
      calculationRun: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;
    const storage = {} as DocumentStorageService;
    const audit = {} as AuditService;
    const service = new PayrollExportService(prisma, storage, audit);

    await expect(
      service.createExport(
        { calculationRunId: '00000000-0000-0000-0000-000000000000' },
        {
          id: 'user-id',
          email: 'rh@bhm.local',
          fullName: 'RH BHM',
          role: 'RESPONSABLE_RH',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
