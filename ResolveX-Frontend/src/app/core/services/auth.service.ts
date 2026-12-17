import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { map, Observable, tap } from 'rxjs';
import {
  AuthSession, LoginRequest, RegisterRequest, ROLE_HOME_ROUTES, User, UserRole,
} from '../../models/user.model';
import { AuthApi } from './auth-api';
import { safeReturnUrl } from '../guards/access';

export const SESSION_STORAGE_KEY = 'resolvex.session';

@Injectable({ providedIn: 'root' }) // one shared instance for the whole app
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);

  // Private writable signal; the public API is read-only.
  private readonly session = signal<AuthSession | null>(this.readStoredSession());

  // `computed` signals recalculate automatically when `session` changes.
  readonly currentUser = computed<User | null>(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly role = computed<UserRole | null>(() => this.currentUser()?.role ?? null);

  // Read by the JWT interceptor in Phase 13/14.
  get token(): string | null {
    return this.session()?.token ?? null;
  }

  login(request: LoginRequest): Observable<User> {
    return this.api.login(request).pipe(
      tap((session) => this.startSession(session, request.rememberMe)), // side effect
      map((session) => session.user), // transform
    );
  }

  register(request: RegisterRequest): Observable<User> {
    return this.api.register(request);
  }

  requestPasswordReset(email: string): Observable<void> {
    return this.api.requestPasswordReset(email);
  }

  resetPassword(request: { email: string; token: string; newPassword: string }): Observable<void> {
    return this.api.resetPassword(request);
  }

  logout(): void {
    this.clearStorage();
    this.session.set(null);
    this.router.navigateByUrl('/login').catch(() => undefined);
  }
    // The user-facing "Log out". It LEAVES first and clears the session only if the navigation
  // went through. If a page cancels it (unsaved changes and the user chose "Stay on page"),
  // the user simply stays signed in. logout() stays as the immediate, synchronous version.
  async signOut(): Promise<void> {
    const left = await this.router.navigate(['/login'], { queryParams: { signedOut: true } });
    if (left) {
      this.clearStorage();
      this.session.set(null);
    }
  }
    // The server said the token is no longer valid (HTTP 401). Clear everything and go to the
  // sign-in page, remembering where the user was so they can continue after signing in again.
  expireSession(): void {
    const returnUrl = safeReturnUrl(this.router.url); // null on the login page itself
    this.clearStorage();
    this.session.set(null);
    this.router
      .navigate(['/login'], { queryParams: { expired: true, ...(returnUrl ? { returnUrl } : {}) } })
      .catch(() => undefined); // a failed navigation must never become an unhandled rejection
  }
  homeRouteFor(role: UserRole): string {
    return ROLE_HOME_ROUTES[role];
  }

  // "Remember me" = localStorage (survives closing the browser).
  // Otherwise sessionStorage (cleared when the tab closes).
  private startSession(session: AuthSession, rememberMe: boolean): void {
    this.clearStorage();
    const store = rememberMe ? localStorage : sessionStorage;
    try {
      store.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Storage blocked (private mode, quota): the session lives in memory only.
    }
    this.session.set(session);
  }

  private readStoredSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY) ?? sessionStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null; // corrupt JSON or blocked storage: treat as logged out
    }
  }

  private clearStorage(): void {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
}