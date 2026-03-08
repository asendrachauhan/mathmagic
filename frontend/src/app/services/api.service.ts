import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(
    private http: HttpClient,
    private auth: AuthService
  ) {}

  private getOptions(): { headers: Record<string, string> } {
    const token = this.auth.getToken();
    return {
      headers: token
        ? { Authorization: `Bearer ${token}` }
        : {},
    };
  }

  get<T>(path: string, params?: Record<string, string | number>): Observable<ApiResponse<T>> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        httpParams = httpParams.set(k, String(v));
      });
    }
    return this.http
      .get<ApiResponse<T>>(`${environment.apiUrl}${path}`, {
        ...this.getOptions(),
        params: httpParams,
        responseType: 'json',
      })
      .pipe(catchError(this.handleError));
  }

  post<T>(path: string, body: unknown): Observable<ApiResponse<T>> {
    return this.http
      .post<ApiResponse<T>>(`${environment.apiUrl}${path}`, body, {
        ...this.getOptions(),
        responseType: 'json',
      })
      .pipe(catchError(this.handleError));
  }

  put<T>(path: string, body: unknown): Observable<ApiResponse<T>> {
    return this.http
      .put<ApiResponse<T>>(`${environment.apiUrl}${path}`, body, {
        ...this.getOptions(),
        responseType: 'json',
      })
      .pipe(catchError(this.handleError));
  }

  private handleError(err: { error?: ApiResponse; status?: number }) {
    const msg =
      err?.error?.message ||
      (err?.status === 401 ? 'Please log in again.' : 'Something went wrong.');
    return throwError(() => ({ ...err?.error, message: msg }));
  }
}
