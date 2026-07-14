import { Matches } from 'class-validator';

export class CreateScanSessionDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'La période doit utiliser le format YYYY-MM.',
  })
  period!: string;
}
