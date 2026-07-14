import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ValidationsController } from './validations.controller';
import { ValidationsService } from './validations.service';

@Module({
  imports: [AuditModule, AuthModule, PrismaModule],
  controllers: [ValidationsController],
  providers: [ValidationsService],
})
export class ValidationsModule {}
