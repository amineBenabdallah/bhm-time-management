import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { GoogleDocumentAiService } from './../src/ocr/google-document-ai.service';

jest.setTimeout(30000);

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let mockedOcrText = 'PNT-001 13/07/2026 08:00 17:00';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(GoogleDocumentAiService)
      .useValue({
        isConfigured: () => true,
        processDocument: async () => ({
          processorName:
            'projects/test-project/locations/eu/processors/test-processor',
          text: mockedOcrText,
          document: {
            text: mockedOcrText,
            pages: [{}],
          },
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/auth/login and /auth/me', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'amine.benabdallah017@gmail.com',
        password: 'Admin@123456',
      })
      .expect(201);

    expect(loginResponse.body.accessToken).toBeDefined();
    expect(loginResponse.body.user.role).toBe('ADMIN');

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe('amine.benabdallah017@gmail.com');
        expect(body.role).toBe('ADMIN');
      });
  });

  it('/employees/imports preview and confirm', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'amine.benabdallah017@gmail.com',
        password: 'Admin@123456',
      })
      .expect(201);
    const token = loginResponse.body.accessToken as string;
    const suffix = Date.now();
    const csv = [
      'matricule;nom;prenom;poste;service',
      `TST-${suffix}-1;Benali;Amine;Chef equipe;Chantier A`,
      `TST-${suffix}-2;Mansouri;Sara;RH;Administration`,
    ].join('\n');

    const importResponse = await request(app.getHttpServer())
      .post('/employees/imports')
      .set('Authorization', `Bearer ${token}`)
      .field('period', '2026-07')
      .attach('file', Buffer.from(csv), {
        filename: 'employees.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    expect(importResponse.body.summary.NEW).toBeGreaterThanOrEqual(2);
    expect(importResponse.body.status).toBe('PENDING');

    await request(app.getHttpServer())
      .post(`/employees/imports/${importResponse.body.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('CONFIRMED');
      });

    await request(app.getHttpServer())
      .get('/employees')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ body }) => {
        const matricules = body.map((employee: { matricule: string }) => employee.matricule);
        expect(matricules).toContain(`TST-${suffix}-1`);
        expect(matricules).toContain(`TST-${suffix}-2`);
      });
  });

  it('/documents upload, list and secure download', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'amine.benabdallah017@gmail.com',
        password: 'Admin@123456',
      })
      .expect(201);
    const token = loginResponse.body.accessToken as string;
    const content = `document-${Date.now()}`;

    const uploadResponse = await request(app.getHttpServer())
      .post('/documents')
      .set('Authorization', `Bearer ${token}`)
      .field('period', '2026-07')
      .field('type', 'TIME_SHEET_SCAN')
      .attach('file', Buffer.from(content), {
        filename: 'feuille-horaire.txt',
        contentType: 'text/plain',
      })
      .expect(201);

    expect(uploadResponse.body.originalName).toBe('feuille-horaire.txt');
    expect(['CLOUDINARY', 'LOCAL']).toContain(uploadResponse.body.storageProvider);

    await request(app.getHttpServer())
      .get('/documents?period=2026-07')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ body }) => {
        const ids = body.map((document: { id: string }) => document.id);
        expect(ids).toContain(uploadResponse.body.id);
      });

    await request(app.getHttpServer())
      .get(`/documents/${uploadResponse.body.id}/download`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ text }) => {
        expect(text).toBe(content);
      });
  });

  it('/scan-sessions create QR session and upload photo batch', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'amine.benabdallah017@gmail.com',
        password: 'Admin@123456',
      })
      .expect(201);
    const token = loginResponse.body.accessToken as string;

    const sessionResponse = await request(app.getHttpServer())
      .post('/scan-sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ period: '2026-07' })
      .expect(201);

    expect(sessionResponse.body.token).toBeDefined();
    expect(sessionResponse.body.mobileUrl).toContain('scanToken=');
    expect(sessionResponse.body.qrCodeDataUrl).toContain('data:image/png;base64');

    await request(app.getHttpServer())
      .post(`/scan-sessions/${sessionResponse.body.token}/photos`)
      .attach('photos', Buffer.from('fake-image-one'), {
        filename: 'scan-1.jpg',
        contentType: 'image/jpeg',
      })
      .attach('photos', Buffer.from('fake-image-two'), {
        filename: 'scan-2.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('COMPLETED');
        expect(body.photos).toHaveLength(2);
        expect(body.photos[0].documentFile.type).toBe('TIME_SHEET_SCAN');
      });
  });

  it('/time-clock-imports imports a pointeuse report', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'amine.benabdallah017@gmail.com',
        password: 'Admin@123456',
      })
      .expect(201);
    const token = loginResponse.body.accessToken as string;
    const suffix = Date.now();
    const employeeCsv = [
      'matricule;nom;prenom;poste;service',
      `PNT-${suffix};Benali;Amine;RH;Administration`,
    ].join('\n');

    const employeeImportResponse = await request(app.getHttpServer())
      .post('/employees/imports')
      .set('Authorization', `Bearer ${token}`)
      .field('period', '2026-07')
      .attach('file', Buffer.from(employeeCsv), {
        filename: 'employees-pointeuse.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/employees/imports/${employeeImportResponse.body.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    const pointeuseCsv = [
      'matricule;employe;date;entree;sortie',
      `PNT-${suffix};Amine Benali;13/07/2026;08:00;17:00`,
    ].join('\n');

    const importResponse = await request(app.getHttpServer())
      .post('/time-clock-imports')
      .set('Authorization', `Bearer ${token}`)
      .field('period', '2026-07')
      .attach('file', Buffer.from(pointeuseCsv), {
        filename: 'pointeuse.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    expect(importResponse.body.status).toBe('IMPORTED');
    expect(importResponse.body.summary.total).toBe(1);
    expect(importResponse.body.summary.matchedEmployees).toBe(1);
    expect(importResponse.body.documentFile.type).toBe('POINTEUSE_REPORT');
    expect(importResponse.body.rows[0].workedMinutes).toBe(540);
  });

  it('/time-clock-imports previews and confirms a pointeuse report', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'amine.benabdallah017@gmail.com',
        password: 'Admin@123456',
      })
      .expect(201);
    const token = loginResponse.body.accessToken as string;
    const suffix = Date.now();
    const employeeCsv = [
      'matricule;nom;prenom;poste;service',
      `PVW-${suffix};Mansouri;Sara;RH;Administration`,
    ].join('\n');

    const employeeImportResponse = await request(app.getHttpServer())
      .post('/employees/imports')
      .set('Authorization', `Bearer ${token}`)
      .field('period', '2026-07')
      .attach('file', Buffer.from(employeeCsv), {
        filename: 'employees-pointeuse-preview.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/employees/imports/${employeeImportResponse.body.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    const pointeuseCsv = [
      'matricule;employe;date;entree;sortie',
      `PVW-${suffix};Sara Mansouri;14/07/2026;08:15;17:00`,
    ].join('\n');

    const previewResponse = await request(app.getHttpServer())
      .post('/time-clock-imports/preview')
      .set('Authorization', `Bearer ${token}`)
      .field('period', '2026-07')
      .attach('file', Buffer.from(pointeuseCsv), {
        filename: 'pointeuse-preview.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    expect(previewResponse.body.status).toBe('PENDING');
    expect(previewResponse.body.summary.total).toBe(1);
    expect(previewResponse.body.summary.matchedEmployees).toBe(1);
    expect(previewResponse.body.rows[0].workedMinutes).toBe(525);

    await request(app.getHttpServer())
      .post(`/time-clock-imports/${previewResponse.body.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('IMPORTED');
      });
  });

  it('/validations/from-ocr resolves D code from confirmed pointeuse report', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'amine.benabdallah017@gmail.com',
        password: 'Admin@123456',
      })
      .expect(201);
    const token = loginResponse.body.accessToken as string;
    const suffix = Date.now();
    const year = 2080 + (suffix % 100);
    const period = `${year}-07`;
    const matricule = `DPL-${suffix % 100000000}`;
    mockedOcrText = `${matricule} 15/07/${year} D`;

    const employeeCsv = [
      'matricule;nom;prenom;poste;service',
      `${matricule};Belaid;Karim;Agent;Administration`,
    ].join('\n');

    const employeeImportResponse = await request(app.getHttpServer())
      .post('/employees/imports')
      .set('Authorization', `Bearer ${token}`)
      .field('period', period)
      .attach('file', Buffer.from(employeeCsv), {
        filename: 'employees-deplacement.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/employees/imports/${employeeImportResponse.body.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    const pointeuseCsv = [
      'matricule;employe;date;entree;sortie',
      `${matricule};Karim Belaid;15/07/${year};08:00;17:30`,
    ].join('\n');

    const pointeusePreviewResponse = await request(app.getHttpServer())
      .post('/time-clock-imports/preview')
      .set('Authorization', `Bearer ${token}`)
      .field('period', period)
      .attach('file', Buffer.from(pointeuseCsv), {
        filename: 'pointeuse-deplacement.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/time-clock-imports/${pointeusePreviewResponse.body.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    const uploadResponse = await request(app.getHttpServer())
      .post('/documents')
      .set('Authorization', `Bearer ${token}`)
      .field('period', period)
      .field('type', 'TIME_SHEET_SCAN')
      .attach('file', Buffer.from('fake-jpeg-content'), {
        filename: 'feuille-horaire-d.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);

    const ocrResponse = await request(app.getHttpServer())
      .post('/ocr-jobs')
      .set('Authorization', `Bearer ${token}`)
      .send({ documentFileId: uploadResponse.body.id })
      .expect(201);

    expect(ocrResponse.body.rows[0].workCode).toBe('D');

    await request(app.getHttpServer())
      .post('/validations/from-ocr')
      .set('Authorization', `Bearer ${token}`)
      .send({ ocrJobId: ocrResponse.body.id })
      .expect(201)
      .expect(({ body }) => {
        expect(body.created).toBe(1);
        const entry = body.entries.find(
          (current: { matricule: string }) => current.matricule === matricule,
        );
        expect(entry.workCode).toBe('D');
        expect(entry.sourceType).toBe('POINTEUSE');
        expect(entry.isDisplacement).toBe(true);
        expect(entry.workedMinutes).toBe(570);
        expect(entry.errors).toHaveLength(0);
      });
  });

  it('/ocr-jobs processes a scanned time sheet document', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'amine.benabdallah017@gmail.com',
        password: 'Admin@123456',
      })
      .expect(201);
    const token = loginResponse.body.accessToken as string;
    const suffix = Date.now();
    const year = 2090 + (suffix % 100);
    const period = `${year}-07`;
    const matricule = `OCR-${suffix % 100000000}`;
    mockedOcrText = `${matricule} 13/07/${year} 08:00 17:00`;
    const employeeCsv = [
      'matricule;nom;prenom;poste;service',
      `${matricule};Benali;Nadia;RH;Administration`,
    ].join('\n');

    const employeeImportResponse = await request(app.getHttpServer())
      .post('/employees/imports')
      .set('Authorization', `Bearer ${token}`)
      .field('period', period)
      .attach('file', Buffer.from(employeeCsv), {
        filename: 'employees-ocr.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/employees/imports/${employeeImportResponse.body.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    const uploadResponse = await request(app.getHttpServer())
      .post('/documents')
      .set('Authorization', `Bearer ${token}`)
      .field('period', period)
      .field('type', 'TIME_SHEET_SCAN')
      .attach('file', Buffer.from('fake-jpeg-content'), {
        filename: 'feuille-horaire.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);

    const ocrResponse = await request(app.getHttpServer())
      .post('/ocr-jobs')
      .set('Authorization', `Bearer ${token}`)
      .send({ documentFileId: uploadResponse.body.id })
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('COMPLETED');
        expect(body.rawText).toContain(matricule);
        expect(body.summary.candidateRows).toBe(1);
        expect(body.rows).toHaveLength(1);
        expect(body.rows[0].workedMinutes).toBe(540);
      });

    const validationResponse = await request(app.getHttpServer())
      .post('/validations/from-ocr')
      .set('Authorization', `Bearer ${token}`)
      .send({ ocrJobId: ocrResponse.body.id })
      .expect(201);
    const preparedEntry = validationResponse.body.entries.find(
      (entry: { sourceOcrRow?: { job?: { id: string } } }) =>
        entry.sourceOcrRow?.job?.id === ocrResponse.body.id,
    );

    expect(validationResponse.body.created).toBe(1);
    expect(preparedEntry.status).toBe('DRAFT');

    await request(app.getHttpServer())
      .post(`/validations/${preparedEntry.id}/validate`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('VALIDATED');
        expect(body.validatedBy.email).toBe('amine.benabdallah017@gmail.com');
      });

    await request(app.getHttpServer())
      .post('/calculations/holidays')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: `${year}-07-13`, label: 'Jour férié test' })
      .expect(201);

    const calculationResponse = await request(app.getHttpServer())
      .post('/calculations/run')
      .set('Authorization', `Bearer ${token}`)
      .send({ period })
      .expect(201);

    const employeeLines = calculationResponse.body.lines.filter(
      (line: { employee: { matricule: string } }) =>
        line.employee.matricule === matricule,
    );
    const workedLine = employeeLines.find(
      (line: { rubrique: { code: string } }) =>
        line.rubrique.code === 'HEURES_TRAVAILLEES',
    );
    const holidayLine = employeeLines.find(
      (line: { rubrique: { code: string } }) =>
        line.rubrique.code === 'HEURES_FERIE_TRAVAILLEES',
    );

    expect(workedLine.valueNumber).toBe('9');
    expect(holidayLine.valueNumber).toBe('9');

    const exportResponse = await request(app.getHttpServer())
      .post('/payroll-exports')
      .set('Authorization', `Bearer ${token}`)
      .send({ calculationRunId: calculationResponse.body.id })
      .expect(201);

    expect(exportResponse.body.format).toBe('XLSX');
    expect(exportResponse.body.status).toBe('GENERATED');
    expect(exportResponse.body.documentFile.type).toBe('ERP_EXPORT');
    expect(exportResponse.body.summary.lines).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .get(`/documents/${exportResponse.body.documentFile.id}/download`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ headers, text }) => {
        expect(headers['content-type']).toContain('spreadsheetml.sheet');
        expect(text.length).toBeGreaterThan(1000);
      });

    await request(app.getHttpServer())
      .get(`/audit-logs?period=${period}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect(({ body }) => {
        const actions = body.map((log: { action: string }) => log.action);
        expect(actions).toContain('VALIDATION_ENTRY_VALIDATED');
        expect(actions).toContain('CALCULATION_RUN_COMPLETED');
        expect(actions).toContain('PAYROLL_EXPORT_GENERATED');
      });
  });
});
