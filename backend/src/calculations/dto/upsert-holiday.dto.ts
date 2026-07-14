import { IsBoolean, IsDateString, IsOptional, IsString } from 'class-validator';

export class UpsertHolidayDto {
  @IsDateString()
  date!: string;

  @IsString()
  label!: string;

  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;
}
