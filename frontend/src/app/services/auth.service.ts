import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError, of } from 'rxjs';
import { environment } from '../../environments/environment';

const TOKEN_KEY = 'mathmagic_token';
const PARENT_KEY = 'mathmagic_parent';

export interface Parent {
  id: string;
  name: string;
  email: string;
  phone: string;
  subscription?: { plan: string; active: boolean };
}

export interface AuthResponse {
  success: boolean;
  data: { token: string; parent: Parent };
  message: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private token = signal<string | null>(this.getStoredToken());
  private parent = signal<Parent | null>(this.getStoredParent());

  readonly isLoggedIn = computed(() => !!this.token());
  readonly currentParent = computed(() => this.parent());

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  getToken(): string | null {
    return this.token();
  }

  private getStoredToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private getStoredParent(): Parent | null {
    try {
      const raw = localStorage.getItem(PARENT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  register(name: string, email: string, password: string, phone: string) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, {
        name,
        email,
        password,
        phone,
      })
      .pipe(
        tap((res) => {
          if (res.success && res.data?.token) {
            this.setSession(res.data.token, res.data.parent);
          }
        }),
        catchError((err) => of(err.error ?? { success: false, message: 'Registration failed' }))
      );
  }

  login(email: string, password: string) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(
        tap((res) => {
          if (res.success && res.data?.token) {
            this.setSession(res.data.token, res.data.parent);
          }
        }),
        catchError((err) => of(err.error ?? { success: false, message: 'Login failed' }))
      );
  }

  private setSession(token: string, parent: Parent) {
    this.token.set(token);
    this.parent.set(parent);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(PARENT_KEY, JSON.stringify(parent));
  }

  logout() {
    this.token.set(null);
    this.parent.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(PARENT_KEY);
    this.router.navigate(['/login']);
  }
}
