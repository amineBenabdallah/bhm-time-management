import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpdateValidationEntryDto {
  @IsOptional()
  @IsString()
  matricule?: string;

  @IsOptional()
  @IsString()
  employeeName?: string;

  @IsOptional()
  @IsDateString()
  workDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  workedMinutes?: number;

  @IsOptional()
  @IsBoolean()
  isAbsence?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}
