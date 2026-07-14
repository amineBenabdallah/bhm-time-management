import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { PayrollExport } from './payroll-exports.models';

@Injectable({ providedIn: 'root' })
export class PayrollExportsService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  listExports(period?: string) {
    let params = new HttpParams();
    if (period) {
      params = params.set('period', period);
    }

    return this.http.get<PayrollExport[]>(`${this.apiUrl}/payroll-exports`, {
      headers: this.authService.authHeaders(),
      params,
    });
  }

  createExport(calculationRunId: string) {
    return this.http.post<PayrollExport>(
      `${this.apiUrl}/payroll-exports`,
      { calculationRunId },
      { headers: this.authService.authHeaders() },
    );
  }
}
