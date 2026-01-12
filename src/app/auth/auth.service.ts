import { Injectable, signal } from '@angular/core';

export type UserRole = 'buyer' | 'seller';

export interface AuthUser {
  email: string;
  role: UserRole;
  sellType?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'codemart_token';
  private readonly userKey = 'codemart_user';

  user = signal<AuthUser | null>(this.readUser());

  get token(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  get isLoggedIn(): boolean {
    return !!this.token;
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.user.set(null);
  }

  async signup(email: string, password: string, role: UserRole, sellType?: string) {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role, sellType })
    });

    if (!res.ok) {
      const msg = await this.safeMessage(res);
      throw new Error(msg);
    }

    const data = (await res.json()) as { token: string; user: AuthUser };
    this.persist(data.token, data.user);
  }

  async login(email: string, password: string) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!res.ok) {
      const msg = await this.safeMessage(res);
      throw new Error(msg);
    }

    const data = (await res.json()) as { token: string; user: AuthUser };
    this.persist(data.token, data.user);
  }

  authHeaders(): Record<string, string> {
    const token = this.token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private persist(token: string, user: AuthUser) {
    localStorage.setItem(this.tokenKey, token);
    localStorage.setItem(this.userKey, JSON.stringify(user));
    this.user.set(user);
  }

  private readUser(): AuthUser | null {
    const raw = localStorage.getItem(this.userKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  private async safeMessage(res: Response): Promise<string> {
    try {
      const body = (await res.json()) as any;
      return body?.message || res.statusText;
    } catch {
      return res.statusText;
    }
  }
}
