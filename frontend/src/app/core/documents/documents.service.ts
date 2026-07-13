import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { DocumentFile, DocumentType } from './documents.models';

@Injectable({ providedIn: 'root' })
export class DocumentsService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  listDocuments(filters: { period?: string; type?: DocumentType } = {}) {
    let params = new HttpParams();
    if (filters.period) {
      params = params.set('period', filters.period);
    }
    if (filters.type) {
      params = params.set('type', filters.type);
    }

    return this.http.get<DocumentFile[]>(`${this.apiUrl}/documents`, {
      headers: this.authService.authHeaders(),
      params,
    });
  }

  uploadDocument(period: string, type: DocumentType, file: File) {
    const formData = new FormData();
    formData.append('period', period);
    formData.append('type', type);
    formData.append('file', file);

    return this.http.post<DocumentFile>(`${this.apiUrl}/documents`, formData, {
      headers: this.authService.authHeaders(),
    });
  }

  downloadDocument(id: string) {
    return this.http.get(`${this.apiUrl}/documents/${id}/download`, {
      headers: this.authService.authHeaders(),
      responseType: 'blob',
    });
  }
}
