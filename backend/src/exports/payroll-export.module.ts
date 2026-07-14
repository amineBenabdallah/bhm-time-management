import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentsModule } from '../documents/documents.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PayrollExportController } from './payroll-export.controller';
import { PayrollExportService } from './payroll-export.service';

@Module({
  imports: [AuthModule, DocumentsModule, PrismaModule],
  controllers: [PayrollExportController],
  providers: [PayrollExportService],
})
export class PayrollExportModule {}
