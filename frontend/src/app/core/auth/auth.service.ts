import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { AuthResponse, AuthUser } from './auth.models';

const TOKEN_KEY = 'bhm_access_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(private readonly http: HttpClient) {}

  login(email: string, password: string) {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/auth/login`, { email, password })
      .pipe(tap((response) => this.setToken(response.accessToken)));
  }

  me() {
    return this.http.get<AuthUser>(`${this.apiUrl}/auth/me`, {
      headers: this.authHeaders(),
    });
  }

  logout() {
    const request = this.http.post<{ success: boolean }>(
      `${this.apiUrl}/auth/logout`,
      {},
      { headers: this.authHeaders() },
    );

    this.clearToken();
    return request;
  }

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  setToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  }

  clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  private authHeaders() {
    const token = this.getToken();
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }
}
