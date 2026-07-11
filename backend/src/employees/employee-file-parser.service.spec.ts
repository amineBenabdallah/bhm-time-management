import { EmployeeFileParserService } from './employee-file-parser.service';

describe('EmployeeFileParserService', () => {
  const service = new EmployeeFileParserService();

  it('parses a CSV employee list with French headers', async () => {
    const csv = [
      'matricule;nom;prenom;poste;service',
      'E001;Benali;Amine;Chef equipe;Chantier A',
    ].join('\n');

    const rows = await service.parse({
      originalname: 'employees.csv',
      buffer: Buffer.from(csv),
    } as Express.Multer.File);

    expect(rows).toEqual([
      {
        matricule: 'E001',
        firstName: 'Amine',
        lastName: 'Benali',
        fullName: 'Amine Benali',
        jobTitle: 'Chef equipe',
        department: 'Chantier A',
        rawData: {
          matricule: 'E001',
          nom: 'Benali',
          prenom: 'Amine',
          poste: 'Chef equipe',
          service: 'Chantier A',
        },
        errors: [],
      },
    ]);
  });
});
