import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { Employee, EmployeeImport } from './employees.models';

@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  listEmployees() {
    return this.http.get<Employee[]>(`${this.apiUrl}/employees`, {
      headers: this.authService.authHeaders(),
    });
  }

  previewImport(period: string, file: File) {
    const formData = new FormData();
    formData.append('period', period);
    formData.append('file', file);

    return this.http.post<EmployeeImport>(`${this.apiUrl}/employees/imports`, formData, {
      headers: this.authService.authHeaders(),
    });
  }

  confirmImport(importId: string) {
    return this.http.post<EmployeeImport>(
      `${this.apiUrl}/employees/imports/${importId}/confirm`,
      {},
      { headers: this.authService.authHeaders() },
    );
  }
}
