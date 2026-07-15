import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { TimeClockImport } from './time-clock.models';

@Injectable({ providedIn: 'root' })
export class TimeClockService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  listImports(period?: string) {
    let params = new HttpParams();
    if (period) {
      params = params.set('period', period);
    }

    return this.http.get<TimeClockImport[]>(`${this.apiUrl}/time-clock-imports`, {
      headers: this.authService.authHeaders(),
      params,
    });
  }

  importReport(period: string, file: File) {
    const formData = new FormData();
    formData.append('period', period);
    formData.append('file', file);

    return this.http.post<TimeClockImport>(
      `${this.apiUrl}/time-clock-imports`,
      formData,
      { headers: this.authService.authHeaders() },
    );
  }

  previewReport(period: string, file: File) {
    const formData = new FormData();
    formData.append('period', period);
    formData.append('file', file);

    return this.http.post<TimeClockImport>(
      `${this.apiUrl}/time-clock-imports/preview`,
      formData,
      { headers: this.authService.authHeaders() },
    );
  }

  confirmImport(importId: string) {
    return this.http.post<TimeClockImport>(
      `${this.apiUrl}/time-clock-imports/${importId}/confirm`,
      {},
      { headers: this.authService.authHeaders() },
    );
  }
}
