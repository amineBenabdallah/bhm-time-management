import { IsUUID } from 'class-validator';

export class CreateOcrJobDto {
  @IsUUID()
  documentFileId!: string;
}
