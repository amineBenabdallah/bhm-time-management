import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentsModule } from '../documents/documents.module';
import { PrismaModule } from '../prisma/prisma.module';
import { GoogleDocumentAiService } from './google-document-ai.service';
import { OcrController } from './ocr.controller';
import { OcrService } from './ocr.service';

@Module({
  imports: [AuthModule, DocumentsModule, PrismaModule],
  controllers: [OcrController],
  providers: [GoogleDocumentAiService, OcrService],
  exports: [GoogleDocumentAiService],
})
export class OcrModule {}
