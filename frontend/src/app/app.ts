import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuditLog } from './core/audit/audit.models';
import { AuditService } from './core/audit/audit.service';
import { AuthUser } from './core/auth/auth.models';
import { AuthService } from './core/auth/auth.service';
import { CalculationRun, Holiday, PayrollRubrique } from './core/calculations/calculations.models';
import { CalculationsService } from './core/calculations/calculations.service';
import { DocumentFile, DocumentType } from './core/documents/documents.models';
import { DocumentsService } from './core/documents/documents.service';
import { Employee, EmployeeImport } from './core/employees/employees.models';
import { EmployeesService } from './core/employees/employees.service';
import { PayrollExport } from './core/exports/payroll-exports.models';
import { PayrollExportsService } from './core/exports/payroll-exports.service';
import { OcrJob } from './core/ocr/ocr.models';
import { OcrService } from './core/ocr/ocr.service';
import { ScanSession } from './core/scan/scan.models';
import { ScanService } from './core/scan/scan.service';
import { TimeClockImport } from './core/time-clock/time-clock.models';
import { TimeClockService } from './core/time-clock/time-clock.service';
import { ValidatedTimeEntry } from './core/validations/validations.models';
import { ValidationsService } from './core/validations/validations.service';

type DashboardView =
  | 'overview'
  | 'scan'
  | 'ocr'
  | 'validation'
  | 'calculation'
  | 'export'
  | 'employee-import'
  | 'time-clock-import'
  | 'documents'
  | 'audit';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('BHM Time Management');
  protected readonly activeView = signal<DashboardView>('overview');
  protected readonly email = signal('amine.benabdallah017@gmail.com');
  protected readonly password = signal('');
  protected readonly error = signal('');
  protected readonly employeeError = signal('');
  protected readonly employeeSuccess = signal('');
  protected readonly documentError = signal('');
  protected readonly documentSuccess = signal('');
  protected readonly scanError = signal('');
  protected readonly scanSuccess = signal('');
  protected readonly timeClockError = signal('');
  protected readonly timeClockSuccess = signal('');
  protected readonly ocrError = signal('');
  protected readonly ocrSuccess = signal('');
  protected readonly validationError = signal('');
  protected readonly validationSuccess = signal('');
  protected readonly calculationError = signal('');
  protected readonly calculationSuccess = signal('');
  protected readonly exportError = signal('');
  protected readonly exportSuccess = signal('');
  protected readonly auditError = signal('');
  protected readonly loading = signal(false);
  protected readonly employeeImportLoading = signal(false);
  protected readonly documentLoading = signal(false);
  protected readonly scanLoading = signal(false);
  protected readonly timeClockLoading = signal(false);
  protected readonly ocrLoading = signal(false);
  protected readonly validationLoading = signal(false);
  protected readonly calculationLoading = signal(false);
  protected readonly exportLoading = signal(false);
  protected readonly user = signal<AuthUser | null>(null);
  protected readonly documents = signal<DocumentFile[]>([]);
  protected readonly employees = signal<Employee[]>([]);
  protected readonly employeeImport = signal<EmployeeImport | null>(null);
  protected readonly employeeFile = signal<File | null>(null);
  protected readonly documentFile = signal<File | null>(null);
  protected readonly scanSession = signal<ScanSession | null>(null);
  protected readonly mobileScanSession = signal<ScanSession | null>(null);
  protected readonly mobileScanToken = signal<string | null>(null);
  protected readonly scanPhotos = signal<{ file: File; previewUrl: string }[]>([]);
  protected readonly timeClockFile = signal<File | null>(null);
  protected readonly timeClockImport = signal<TimeClockImport | null>(null);
  protected readonly timeClockImports = signal<TimeClockImport[]>([]);
  protected readonly ocrJobs = signal<OcrJob[]>([]);
  protected readonly latestOcrJob = signal<OcrJob | null>(null);
  protected readonly validationEntries = signal<ValidatedTimeEntry[]>([]);
  protected readonly calculationRuns = signal<CalculationRun[]>([]);
  protected readonly latestCalculationRun = signal<CalculationRun | null>(null);
  protected readonly payrollExports = signal<PayrollExport[]>([]);
  protected readonly latestPayrollExport = signal<PayrollExport | null>(null);
  protected readonly auditLogs = signal<AuditLog[]>([]);
  protected readonly rubriques = signal<PayrollRubrique[]>([]);
  protected readonly holidays = signal<Holiday[]>([]);
  protected readonly scanPeriod = signal(this.currentPeriod());
  protected readonly timeClockPeriod = signal(this.currentPeriod());
  protected readonly employeeImportPeriod = signal(this.currentPeriod());
  protected readonly documentPeriod = signal(this.currentPeriod());
  protected readonly holidayDate = signal(`${this.currentPeriod()}-01`);
  protected readonly holidayLabel = signal('Jour férié');
  protected readonly documentType = signal<DocumentType>('TIME_SHEET_SCAN');
  protected readonly documentTypes: { value: DocumentType; label: string }[] = [
    { value: 'TIME_SHEET_SCAN', label: 'Feuille horaire scannée' },
    { value: 'POINTEUSE_REPORT', label: 'Rapport pointeuse' },
    { value: 'EMPLOYEE_LIST', label: 'Liste employés' },
    { value: 'ERP_EXPORT', label: 'Export ERP' },
    { value: 'OTHER', label: 'Autre document' },
  ];
  protected readonly navigationItems: { view: DashboardView; label: string; helper: string }[] = [
    { view: 'overview', label: 'Vue d’ensemble', helper: 'Flux mensuel' },
    { view: 'scan', label: 'Scan mobile', helper: 'QR et photos' },
    { view: 'ocr', label: 'OCR', helper: 'Extraction' },
    { view: 'validation', label: 'Validation', helper: 'Contrôle RH' },
    { view: 'calculation', label: 'Calcul', helper: 'Rubriques' },
    { view: 'export', label: 'Export ERP', helper: 'Excel final' },
    { view: 'employee-import', label: 'Import employés', helper: 'Liste mensuelle' },
    { view: 'time-clock-import', label: 'Import pointeuse', helper: 'Rapport mensuel' },
    { view: 'documents', label: 'Documents', helper: 'Archivage' },
    { view: 'audit', label: 'Audit', helper: 'Traçabilité' },
  ];

  constructor(
    private readonly auditService: AuditService,
    private readonly authService: AuthService,
    private readonly calculationsService: CalculationsService,
    private readonly documentsService: DocumentsService,
    private readonly employeesService: EmployeesService,
    private readonly payrollExportsService: PayrollExportsService,
    private readonly ocrService: OcrService,
    private readonly scanService: ScanService,
    private readonly timeClockService: TimeClockService,
    private readonly validationsService: ValidationsService,
  ) {}

  ngOnInit() {
    const scanToken = new URLSearchParams(window.location.search).get('scanToken');
    if (scanToken) {
      this.mobileScanToken.set(scanToken);
      this.loadMobileScanSession(scanToken);
      return;
    }

    if (!this.authService.getToken()) {
      return;
    }

    this.authService.me().subscribe({
      next: (user) => {
        this.user.set(user);
        this.loadEmployees();
        this.loadDocuments();
        this.loadTimeClockImports();
      },
      error: () => this.authService.clearToken(),
    });
  }

  login() {
    this.error.set('');
    this.loading.set(true);

    this.authService.login(this.email(), this.password()).subscribe({
      next: (response) => {
        this.user.set(response.user);
        this.password.set('');
        this.loading.set(false);
        this.loadEmployees();
        this.loadDocuments();
        this.loadTimeClockImports();
      },
      error: () => {
        this.error.set('Email ou mot de passe incorrect.');
        this.loading.set(false);
      },
    });
  }

  logout() {
    this.authService.logout().subscribe({ error: () => undefined });
    this.user.set(null);
    this.documents.set([]);
    this.employees.set([]);
    this.employeeImport.set(null);
    this.scanSession.set(null);
    this.timeClockImport.set(null);
    this.timeClockImports.set([]);
    this.ocrJobs.set([]);
    this.latestOcrJob.set(null);
    this.validationEntries.set([]);
    this.calculationRuns.set([]);
    this.latestCalculationRun.set(null);
    this.payrollExports.set([]);
    this.latestPayrollExport.set(null);
    this.auditLogs.set([]);
    this.rubriques.set([]);
    this.holidays.set([]);
    this.activeView.set('overview');
  }

  setActiveView(view: DashboardView) {
    this.activeView.set(view);
  }

  completedOcrJobsCount() {
    return this.ocrJobs().filter((job) => job.status === 'COMPLETED').length;
  }

  validatedEntriesCount() {
    return this.validationEntries().filter((entry) => entry.status === 'VALIDATED').length;
  }

  blockedEntriesCount() {
    return this.validationEntries().filter((entry) => entry.status === 'BLOCKED').length;
  }

  confirmedTimeClockImportsCount() {
    return this.timeClockImports().filter((timeClockImport) => timeClockImport.status !== 'PENDING').length;
  }

  loadOcrJobs() {
    this.ocrService.listJobs({ period: this.documentPeriod() }).subscribe({
      next: (jobs) => this.ocrJobs.set(jobs),
      error: () => this.ocrError.set('Impossible de charger les traitements OCR.'),
    });
  }

  runOcr(documentFile: DocumentFile) {
    this.ocrLoading.set(true);
    this.ocrError.set('');
    this.ocrSuccess.set('');

    this.ocrService.createJob(documentFile.id).subscribe({
      next: (job) => {
        this.latestOcrJob.set(job);
        this.ocrLoading.set(false);
        this.loadOcrJobs();
        if (job.status === 'COMPLETED') {
          this.ocrSuccess.set('Extraction OCR terminée. Les données sont prêtes pour validation.');
          return;
        }
        this.ocrError.set(job.errorMessage || 'Extraction OCR non terminée.');
      },
      error: () => {
        this.ocrError.set('Extraction OCR impossible pour ce document.');
        this.ocrLoading.set(false);
      },
    });
  }

  loadValidationEntries() {
    this.validationsService.listEntries(this.documentPeriod()).subscribe({
      next: (entries) => this.validationEntries.set(entries),
      error: () => this.validationError.set('Impossible de charger les lignes à valider.'),
    });
  }

  prepareValidationFromOcr(job: OcrJob) {
    if (job.status !== 'COMPLETED') {
      this.validationError.set('Seuls les traitements OCR terminés peuvent être préparés.');
      return;
    }

    this.validationLoading.set(true);
    this.validationError.set('');
    this.validationSuccess.set('');

    this.validationsService.createFromOcr(job.id).subscribe({
      next: (result) => {
        this.validationEntries.set(result.entries);
        this.validationSuccess.set(`${result.created} ligne(s) préparée(s) pour validation.`);
        this.validationLoading.set(false);
        this.loadAuditLogs();
      },
      error: () => {
        this.validationError.set('Préparation des lignes OCR impossible.');
        this.validationLoading.set(false);
      },
    });
  }

  saveValidationEntry(entry: ValidatedTimeEntry) {
    this.validationLoading.set(true);
    this.validationError.set('');
    this.validationSuccess.set('');

    this.validationsService.updateEntry(entry.id, {
      matricule: entry.matricule ?? '',
      employeeName: entry.employeeName ?? '',
      workDate: this.dateInputValue(entry.workDate),
      workCode: entry.workCode ?? '',
      workedMinutes: entry.workedMinutes ?? 0,
      isAbsence: entry.isAbsence,
      isDisplacement: entry.isDisplacement,
      notes: entry.notes ?? '',
    }).subscribe({
      next: (updated) => {
        this.replaceValidationEntry(updated);
        this.validationSuccess.set('Ligne corrigée.');
        this.validationLoading.set(false);
        this.loadAuditLogs();
      },
      error: () => {
        this.validationError.set('Correction impossible.');
        this.validationLoading.set(false);
      },
    });
  }

  validateEntry(entry: ValidatedTimeEntry) {
    this.validationLoading.set(true);
    this.validationError.set('');
    this.validationSuccess.set('');

    this.validationsService.validateEntry(entry.id).subscribe({
      next: (validated) => {
        this.replaceValidationEntry(validated);
        this.validationSuccess.set('Ligne validée.');
        this.validationLoading.set(false);
        this.loadAuditLogs();
      },
      error: () => {
        this.validationError.set('Corriger les erreurs avant validation.');
        this.validationLoading.set(false);
      },
    });
  }

  validateCurrentPeriod() {
    this.validationLoading.set(true);
    this.validationError.set('');
    this.validationSuccess.set('');

    this.validationsService.validatePeriod(this.documentPeriod()).subscribe({
      next: (entries) => {
        this.validationEntries.set(entries);
        this.validationSuccess.set('Toutes les lignes de la période sont validées.');
        this.validationLoading.set(false);
        this.loadAuditLogs();
      },
      error: () => {
        this.validationError.set('Validation globale impossible: il reste des erreurs.');
        this.validationLoading.set(false);
      },
    });
  }

  loadCalculationData() {
    const year = this.documentPeriod().slice(0, 4);

    this.calculationsService.listRubriques().subscribe({
      next: (rubriques) => this.rubriques.set(rubriques),
      error: () => this.calculationError.set('Impossible de charger les rubriques.'),
    });
    this.calculationsService.listRuns(this.documentPeriod()).subscribe({
      next: (runs) => {
        this.calculationRuns.set(runs);
        this.latestCalculationRun.set(runs[0] ?? null);
      },
      error: () => this.calculationError.set('Impossible de charger les calculs.'),
    });
    this.calculationsService.listHolidays(year).subscribe({
      next: (holidays) => this.holidays.set(holidays),
      error: () => this.calculationError.set('Impossible de charger les jours fériés.'),
    });
    this.loadPayrollExports();
  }

  saveHoliday() {
    this.calculationLoading.set(true);
    this.calculationError.set('');
    this.calculationSuccess.set('');

    this.calculationsService.saveHoliday(this.holidayDate(), this.holidayLabel()).subscribe({
      next: () => {
        this.calculationSuccess.set('Jour férié enregistré.');
        this.calculationLoading.set(false);
        this.loadCalculationData();
        this.loadAuditLogs();
      },
      error: () => {
        this.calculationError.set('Enregistrement du jour férié impossible.');
        this.calculationLoading.set(false);
      },
    });
  }

  runCalculation() {
    this.calculationLoading.set(true);
    this.calculationError.set('');
    this.calculationSuccess.set('');

    this.calculationsService.runCalculation(this.documentPeriod()).subscribe({
      next: (run) => {
        this.latestCalculationRun.set(run);
        this.calculationSuccess.set('Calcul métier terminé.');
        this.calculationLoading.set(false);
        this.loadCalculationData();
      },
      error: () => {
        this.calculationError.set('Calcul impossible: vérifier que les lignes sont validées.');
        this.calculationLoading.set(false);
      },
    });
  }

  loadPayrollExports() {
    this.payrollExportsService.listExports(this.documentPeriod()).subscribe({
      next: (exports) => {
        this.payrollExports.set(exports);
        this.latestPayrollExport.set(exports[0] ?? null);
      },
      error: () => this.exportError.set('Impossible de charger les exports.'),
    });
  }

  loadAuditLogs() {
    this.auditService.listLogs({ period: this.documentPeriod(), limit: 30 }).subscribe({
      next: (logs) => this.auditLogs.set(logs),
      error: () => this.auditError.set('Impossible de charger le journal d’audit.'),
    });
  }

  createPayrollExport() {
    const run = this.latestCalculationRun();
    if (!run) {
      this.exportError.set('Lancer un calcul avant export.');
      return;
    }

    this.exportLoading.set(true);
    this.exportError.set('');
    this.exportSuccess.set('');

    this.payrollExportsService.createExport(run.id).subscribe({
      next: (payrollExport) => {
        this.latestPayrollExport.set(payrollExport);
        this.exportSuccess.set('Export ERP généré et archivé.');
        this.exportLoading.set(false);
        this.loadPayrollExports();
        this.loadDocuments();
        this.loadAuditLogs();
      },
      error: () => {
        this.exportError.set('Export impossible.');
        this.exportLoading.set(false);
      },
    });
  }

  onTimeClockFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.timeClockFile.set(input.files?.[0] ?? null);
    this.timeClockImport.set(null);
    this.timeClockError.set('');
    this.timeClockSuccess.set('');

    if (this.timeClockFile()) {
      this.previewTimeClockReport();
    }
  }

  loadTimeClockImports() {
    this.timeClockService.listImports(this.timeClockPeriod()).subscribe({
      next: (imports) => this.timeClockImports.set(imports),
      error: () => this.timeClockError.set('Impossible de charger les imports pointeuse.'),
    });
  }

  importTimeClockReport() {
    const file = this.timeClockFile();
    if (!file) {
      this.timeClockError.set('Choisir un fichier pointeuse avant de continuer.');
      return;
    }

    this.timeClockLoading.set(true);
    this.timeClockError.set('');
    this.timeClockSuccess.set('');

    this.timeClockService.importReport(this.timeClockPeriod(), file).subscribe({
      next: (timeClockImport) => {
        this.timeClockImport.set(timeClockImport);
        this.timeClockSuccess.set('Rapport pointeuse importé avec succès.');
        this.timeClockLoading.set(false);
        this.loadTimeClockImports();
      },
      error: () => {
        this.timeClockError.set('Import pointeuse impossible. Vérifier le format du fichier.');
        this.timeClockLoading.set(false);
      },
    });
  }

  previewTimeClockReport() {
    const file = this.timeClockFile();
    if (!file) {
      this.timeClockError.set('Choisir un fichier pointeuse avant de continuer.');
      return;
    }

    this.timeClockLoading.set(true);
    this.timeClockError.set('');
    this.timeClockSuccess.set('');

    this.timeClockService.previewReport(this.timeClockPeriod(), file).subscribe({
      next: (timeClockImport) => {
        this.timeClockImport.set(timeClockImport);
        this.timeClockSuccess.set('Fichier analysé. Vérifier les lignes avant confirmation.');
        this.timeClockLoading.set(false);
        this.loadTimeClockImports();
      },
      error: () => {
        this.timeClockError.set('Analyse pointeuse impossible. Vérifier le format du fichier.');
        this.timeClockLoading.set(false);
      },
    });
  }

  confirmTimeClockImport() {
    const timeClockImport = this.timeClockImport();
    if (!timeClockImport) {
      return;
    }

    this.timeClockLoading.set(true);
    this.timeClockError.set('');
    this.timeClockSuccess.set('');

    this.timeClockService.confirmImport(timeClockImport.id).subscribe({
      next: (confirmedImport) => {
        this.timeClockImport.set(confirmedImport);
        this.timeClockSuccess.set('Rapport pointeuse confirmé avec succès.');
        this.timeClockLoading.set(false);
        this.loadTimeClockImports();
      },
      error: () => {
        this.timeClockError.set('Confirmation impossible. Corriger les lignes invalides.');
        this.timeClockLoading.set(false);
      },
    });
  }

  createScanSession() {
    this.scanLoading.set(true);
    this.scanError.set('');
    this.scanSuccess.set('');

    this.scanService.createSession(this.scanPeriod()).subscribe({
      next: (session) => {
        this.scanSession.set(session);
        this.scanLoading.set(false);
      },
      error: () => {
        this.scanError.set('Impossible de créer la session de scan.');
        this.scanLoading.set(false);
      },
    });
  }

  loadMobileScanSession(token: string) {
    this.scanLoading.set(true);
    this.scanService.getSession(token).subscribe({
      next: (session) => {
        this.mobileScanSession.set(session);
        this.scanLoading.set(false);
      },
      error: () => {
        this.scanError.set('Session de scan introuvable ou expirée.');
        this.scanLoading.set(false);
      },
    });
  }

  onScanPhotosSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const nextPhotos = files.map((file) => ({
      file,
      previewUrl: window.URL.createObjectURL(file),
    }));

    this.scanPhotos.set([...this.scanPhotos(), ...nextPhotos]);
    this.scanError.set('');
    this.scanSuccess.set('');
    input.value = '';
  }

  removeScanPhoto(index: number) {
    const photos = [...this.scanPhotos()];
    const [removed] = photos.splice(index, 1);
    if (removed) {
      window.URL.revokeObjectURL(removed.previewUrl);
    }
    this.scanPhotos.set(photos);
  }

  uploadScanPhotos() {
    const token = this.mobileScanToken();
    const photos = this.scanPhotos();
    if (!token || photos.length === 0) {
      this.scanError.set('Ajouter au moins une photo avant envoi.');
      return;
    }

    this.scanLoading.set(true);
    this.scanError.set('');

    this.scanService.uploadPhotos(token, photos.map((photo) => photo.file)).subscribe({
      next: (session) => {
        this.mobileScanSession.set(session);
        photos.forEach((photo) => window.URL.revokeObjectURL(photo.previewUrl));
        this.scanPhotos.set([]);
        this.scanSuccess.set('Photos envoyées avec succès.');
        this.scanLoading.set(false);
      },
      error: () => {
        this.scanError.set('Envoi impossible. Vérifier la connexion ou recommencer.');
        this.scanLoading.set(false);
      },
    });
  }

  onDocumentFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.documentFile.set(input.files?.[0] ?? null);
    this.documentError.set('');
    this.documentSuccess.set('');
  }

  loadDocuments() {
    this.documentsService.listDocuments({ period: this.documentPeriod() }).subscribe({
      next: (documents) => {
        this.documents.set(documents);
        this.loadOcrJobs();
        this.loadValidationEntries();
        this.loadCalculationData();
        this.loadAuditLogs();
      },
      error: () => this.documentError.set('Impossible de charger les documents.'),
    });
  }

  uploadDocument() {
    const file = this.documentFile();
    if (!file) {
      this.documentError.set('Choisir un fichier avant de continuer.');
      return;
    }

    this.documentLoading.set(true);
    this.documentError.set('');
    this.documentSuccess.set('');

    this.documentsService
      .uploadDocument(this.documentPeriod(), this.documentType(), file)
      .subscribe({
        next: () => {
          this.documentSuccess.set('Document archivé avec succès.');
          this.documentFile.set(null);
          this.documentLoading.set(false);
          this.loadDocuments();
        },
        error: () => {
          this.documentError.set('Upload impossible. Vérifier le fichier.');
          this.documentLoading.set(false);
        },
      });
  }

  downloadDocument(documentFile: DocumentFile) {
    this.documentsService.downloadDocument(documentFile.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = documentFile.originalName;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.documentError.set('Téléchargement impossible.'),
    });
  }

  timeSheetDocuments() {
    return this.documents().filter((documentFile) => documentFile.type === 'TIME_SHEET_SCAN');
  }

  dateInputValue(value: string | null) {
    return value ? value.slice(0, 10) : '';
  }

  minutesToHours(value: number | null) {
    if (value == null) {
      return '-';
    }

    const hours = Math.floor(value / 60);
    const minutes = value % 60;
    return `${hours}h${String(minutes).padStart(2, '0')}`;
  }

  validationErrorLabel(code: string) {
    const labels: Record<string, string> = {
      EMPLOYEE_NOT_FOUND: 'Employé introuvable',
      WORK_DATE_REQUIRED: 'Date manquante',
      WORKED_MINUTES_REQUIRED: 'Durée manquante',
    };

    return labels[code] ?? code;
  }

  latestCalculationLines() {
    return this.latestCalculationRun()?.lines ?? [];
  }

  private replaceValidationEntry(entry: ValidatedTimeEntry) {
    this.validationEntries.set(
      this.validationEntries().map((current) =>
        current.id === entry.id ? entry : current,
      ),
    );
  }

  onEmployeeFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.employeeFile.set(input.files?.[0] ?? null);
    this.employeeImport.set(null);
    this.employeeError.set('');
    this.employeeSuccess.set('');

    if (this.employeeFile()) {
      this.previewEmployeeImport();
    }
  }

  loadEmployees() {
    this.employeesService.listEmployees().subscribe({
      next: (employees) => this.employees.set(employees),
      error: () => this.employeeError.set('Impossible de charger les employés.'),
    });
  }

  previewEmployeeImport() {
    const file = this.employeeFile();
    if (!file) {
      this.employeeError.set('Choisir un fichier employés avant de continuer.');
      return;
    }

    this.employeeError.set('');
    this.employeeSuccess.set('');
    this.employeeImportLoading.set(true);

    this.employeesService.previewImport(this.employeeImportPeriod(), file).subscribe({
      next: (employeeImport) => {
        this.employeeImport.set(employeeImport);
        this.employeeSuccess.set('Fichier analysé. Vérifier les lignes avant confirmation.');
        this.employeeImportLoading.set(false);
      },
      error: () => {
        this.employeeError.set('Import impossible. Vérifier le format du fichier.');
        this.employeeImportLoading.set(false);
      },
    });
  }

  confirmEmployeeImport() {
    const employeeImport = this.employeeImport();
    if (!employeeImport) {
      return;
    }

    this.employeeImportLoading.set(true);
    this.employeeError.set('');

    this.employeesService.confirmImport(employeeImport.id).subscribe({
      next: (confirmedImport) => {
        this.employeeImport.set(confirmedImport);
        this.employeeSuccess.set('Liste employés synchronisée avec succès.');
        this.employeeImportLoading.set(false);
        this.loadEmployees();
      },
      error: () => {
        this.employeeError.set('Confirmation impossible. Corriger les erreurs bloquantes.');
        this.employeeImportLoading.set(false);
      },
    });
  }

  private currentPeriod() {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  }
}
