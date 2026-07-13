import { DocumentType } from '@prisma/client';
import { IsEnum, Matches } from 'class-validator';

export class UploadDocumentDto {
  @IsEnum(DocumentType)
  type!: DocumentType;

  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'La période doit utiliser le format YYYY-MM.',
  })
  period!: string;
}
