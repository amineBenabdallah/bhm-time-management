import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ValidationsController } from './validations.controller';
import { ValidationsService } from './validations.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [ValidationsController],
  providers: [ValidationsService],
})
export class ValidationsModule {}
