import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentsModule } from '../documents/documents.module';
import { PrismaModule } from '../prisma/prisma.module';
import { TimeClockController } from './time-clock.controller';
import { TimeClockFileParserService } from './time-clock-file-parser.service';
import { TimeClockService } from './time-clock.service';

@Module({
  imports: [AuthModule, DocumentsModule, PrismaModule],
  controllers: [TimeClockController],
  providers: [TimeClockService, TimeClockFileParserService],
})
export class TimeClockModule {}
