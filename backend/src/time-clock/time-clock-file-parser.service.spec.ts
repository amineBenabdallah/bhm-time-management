import { TimeClockFileParserService } from './time-clock-file-parser.service';

describe('TimeClockFileParserService', () => {
  const service = new TimeClockFileParserService();

  it('parses a CSV pointeuse report with French headers', async () => {
    const csv = [
      'matricule;employe;date;entree;sortie',
      'E001;Amine Benali;13/07/2026;08:00;17:00',
    ].join('\n');

    const rows = await service.parse({
      originalname: 'pointeuse.csv',
      buffer: Buffer.from(csv),
    } as Express.Multer.File);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      matricule: 'E001',
      fullName: 'Amine Benali',
      checkIn: '08:00',
      checkOut: '17:00',
      workedMinutes: 540,
      errors: [],
    });
  });
});
