import { IsUUID } from 'class-validator';

export class CreateFromOcrDto {
  @IsUUID()
  ocrJobId!: string;
}
