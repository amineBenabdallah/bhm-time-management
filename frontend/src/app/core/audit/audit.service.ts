import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { AuditLog } from './audit.models';

@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  listLogs(filters: { period?: string; limit?: number } = {}) {
    let params = new HttpParams();
    if (filters.period) {
      params = params.set('period', filters.period);
    }
    if (filters.limit) {
      params = params.set('limit', filters.limit);
    }

    return this.http.get<AuditLog[]>(`${this.apiUrl}/audit-logs`, {
      headers: this.authService.authHeaders(),
      params,
    });
  }
}
