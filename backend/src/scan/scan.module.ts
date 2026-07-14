import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentsModule } from '../documents/documents.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ScanController } from './scan.controller';
import { ScanService } from './scan.service';

@Module({
  imports: [AuthModule, DocumentsModule, PrismaModule],
  controllers: [ScanController],
  providers: [ScanService],
})
export class ScanModule {}
