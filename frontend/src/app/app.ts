import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthUser } from './core/auth/auth.models';
import { AuthService } from './core/auth/auth.service';
import { DocumentFile, DocumentType } from './core/documents/documents.models';
import { DocumentsService } from './core/documents/documents.service';
import { Employee, EmployeeImport } from './core/employees/employees.models';
import { EmployeesService } from './core/employees/employees.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('BHM Time Management');
  protected readonly email = signal('amine.benabdallah017@gmail.com');
  protected readonly password = signal('');
  protected readonly error = signal('');
  protected readonly employeeError = signal('');
  protected readonly employeeSuccess = signal('');
  protected readonly documentError = signal('');
  protected readonly documentSuccess = signal('');
  protected readonly loading = signal(false);
  protected readonly employeeImportLoading = signal(false);
  protected readonly documentLoading = signal(false);
  protected readonly user = signal<AuthUser | null>(null);
  protected readonly documents = signal<DocumentFile[]>([]);
  protected readonly employees = signal<Employee[]>([]);
  protected readonly employeeImport = signal<EmployeeImport | null>(null);
  protected readonly employeeFile = signal<File | null>(null);
  protected readonly documentFile = signal<File | null>(null);
  protected readonly employeeImportPeriod = signal(this.currentPeriod());
  protected readonly documentPeriod = signal(this.currentPeriod());
  protected readonly documentType = signal<DocumentType>('TIME_SHEET_SCAN');
  protected readonly documentTypes: { value: DocumentType; label: string }[] = [
    { value: 'TIME_SHEET_SCAN', label: 'Feuille horaire scannée' },
    { value: 'POINTEUSE_REPORT', label: 'Rapport pointeuse' },
    { value: 'EMPLOYEE_LIST', label: 'Liste employés' },
    { value: 'ERP_EXPORT', label: 'Export ERP' },
    { value: 'OTHER', label: 'Autre document' },
  ];

  constructor(
    private readonly authService: AuthService,
    private readonly documentsService: DocumentsService,
    private readonly employeesService: EmployeesService,
  ) {}

  ngOnInit() {
    if (!this.authService.getToken()) {
      return;
    }

    this.authService.me().subscribe({
      next: (user) => {
        this.user.set(user);
        this.loadEmployees();
        this.loadDocuments();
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
  }

  onDocumentFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.documentFile.set(input.files?.[0] ?? null);
    this.documentError.set('');
    this.documentSuccess.set('');
  }

  loadDocuments() {
    this.documentsService.listDocuments({ period: this.documentPeriod() }).subscribe({
      next: (documents) => this.documents.set(documents),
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

  onEmployeeFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.employeeFile.set(input.files?.[0] ?? null);
    this.employeeImport.set(null);
    this.employeeError.set('');
    this.employeeSuccess.set('');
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
