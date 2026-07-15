import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import {
  CreateValidationFromOcrResult,
  ValidatedTimeEntry,
} from './validations.models';

export type UpdateValidationEntryPayload = {
  matricule?: string;
  employeeName?: string;
  workDate?: string;
  workCode?: string;
  workedMinutes?: number;
  isAbsence?: boolean;
  isDisplacement?: boolean;
  notes?: string;
};

@Injectable({ providedIn: 'root' })
export class ValidationsService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
  ) {}

  listEntries(period?: string) {
    let params = new HttpParams();
    if (period) {
      params = params.set('period', period);
    }

    return this.http.get<ValidatedTimeEntry[]>(`${this.apiUrl}/validations`, {
      headers: this.authService.authHeaders(),
      params,
    });
  }

  createFromOcr(ocrJobId: string) {
    return this.http.post<CreateValidationFromOcrResult>(
      `${this.apiUrl}/validations/from-ocr`,
      { ocrJobId },
      { headers: this.authService.authHeaders() },
    );
  }

  updateEntry(id: string, payload: UpdateValidationEntryPayload) {
    return this.http.patch<ValidatedTimeEntry>(
      `${this.apiUrl}/validations/${id}`,
      payload,
      { headers: this.authService.authHeaders() },
    );
  }

  validateEntry(id: string) {
    return this.http.post<ValidatedTimeEntry>(
      `${this.apiUrl}/validations/${id}/validate`,
      {},
      { headers: this.authService.authHeaders() },
    );
  }

  validatePeriod(period: string) {
    return this.http.post<ValidatedTimeEntry[]>(
      `${this.apiUrl}/validations/validate-period`,
      { period },
      { headers: this.authService.authHeaders() },
    );
  }
}
