import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { ScanSession } from './scan.models';

@Injectable({ providedIn: 'root' })
export class ScanService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  createSession(period: string) {
    return this.http.post<ScanSession>(
      `${this.apiUrl}/scan-sessions`,
      { period },
      { headers: this.authService.authHeaders() },
    );
  }

  getSession(token: string) {
    return this.http.get<ScanSession>(`${this.apiUrl}/scan-sessions/${token}`);
  }

  uploadPhotos(token: string, files: File[]) {
    const formData = new FormData();
    files.forEach((file) => formData.append('photos', file));
    return this.http.post<ScanSession>(
      `${this.apiUrl}/scan-sessions/${token}/photos`,
      formData,
    );
  }
}
