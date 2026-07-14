import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { OcrJob } from './ocr.models';

@Injectable({ providedIn: 'root' })
export class OcrService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  listJobs(filters: { documentFileId?: string; period?: string } = {}) {
    let params = new HttpParams();
    if (filters.documentFileId) {
      params = params.set('documentFileId', filters.documentFileId);
    }
    if (filters.period) {
      params = params.set('period', filters.period);
    }

    return this.http.get<OcrJob[]>(`${this.apiUrl}/ocr-jobs`, {
      headers: this.authService.authHeaders(),
      params,
    });
  }

  createJob(documentFileId: string) {
    return this.http.post<OcrJob>(
      `${this.apiUrl}/ocr-jobs`,
      { documentFileId },
      { headers: this.authService.authHeaders() },
    );
  }
}
