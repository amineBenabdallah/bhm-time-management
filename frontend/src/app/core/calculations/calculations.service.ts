import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { CalculationRun, Holiday, PayrollRubrique } from './calculations.models';

@Injectable({ providedIn: 'root' })
export class CalculationsService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  listRubriques() {
    return this.http.get<PayrollRubrique[]>(`${this.apiUrl}/calculations/rubriques`, {
      headers: this.authService.authHeaders(),
    });
  }

  listRuns(period?: string) {
    let params = new HttpParams();
    if (period) {
      params = params.set('period', period);
    }

    return this.http.get<CalculationRun[]>(`${this.apiUrl}/calculations/runs`, {
      headers: this.authService.authHeaders(),
      params,
    });
  }

  runCalculation(period: string) {
    return this.http.post<CalculationRun>(
      `${this.apiUrl}/calculations/run`,
      { period },
      { headers: this.authService.authHeaders() },
    );
  }

  listHolidays(year?: string) {
    let params = new HttpParams();
    if (year) {
      params = params.set('year', year);
    }

    return this.http.get<Holiday[]>(`${this.apiUrl}/calculations/holidays`, {
      headers: this.authService.authHeaders(),
      params,
    });
  }

  saveHoliday(date: string, label: string) {
    return this.http.post<Holiday>(
      `${this.apiUrl}/calculations/holidays`,
      { date, label },
      { headers: this.authService.authHeaders() },
    );
  }
}
