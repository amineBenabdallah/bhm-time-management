import { RubriqueOperation, RubriqueValueType } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class CreateRubriqueDto {
  @IsString()
  @Matches(/^[A-Z0-9_]+$/)
  code!: string;

  @IsString()
  label!: string;

  @IsEnum(RubriqueOperation)
  operation!: RubriqueOperation;

  @IsOptional()
  @IsEnum(RubriqueValueType)
  valueType?: RubriqueValueType;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
