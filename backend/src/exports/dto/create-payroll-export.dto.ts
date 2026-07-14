import { IsUUID } from 'class-validator';

export class CreatePayrollExportDto {
  @IsUUID()
  calculationRunId!: string;
}
