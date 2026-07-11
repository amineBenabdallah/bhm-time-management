import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthUser } from './core/auth/auth.models';
import { AuthService } from './core/auth/auth.service';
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
  protected readonly loading = signal(false);
  protected readonly employeeImportLoading = signal(false);
  protected readonly user = signal<AuthUser | null>(null);
  protected readonly employees = signal<Employee[]>([]);
  protected readonly employeeImport = signal<EmployeeImport | null>(null);
  protected readonly employeeFile = signal<File | null>(null);
  protected readonly employeeImportPeriod = signal(this.currentPeriod());

  constructor(
    private readonly authService: AuthService,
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
    this.employees.set([]);
    this.employeeImport.set(null);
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
