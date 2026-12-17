import { Injectable, inject } from '@angular/core';
import { catchError, map, Observable, throwError } from 'rxjs';
import { AuthSession, LoginRequest, RegisterRequest, User } from '../../models/user.model';
import { isAuthSession } from '../../shared/utils/api-guards';
import { ApiClient } from '../api/api-client';
import { ApiError } from '../api/api-error';
import { AuthApi } from './auth-api';

interface HttpAuthUser {
  id: number | string;
  fullName: string;
  email: string;
  role?: User['role'];
  roles?: string[];
  departmentId?: number | null;
  departmentName?: string | null;
  department?: string;
}
interface HttpAuthResult {
  succeeded: boolean;
  errors?: string[];
  user?: HttpAuthUser;
  token?: string;
}

function mapBackendId(id: number | string): number {
  if (typeof id === 'number' && Number.isSafeInteger(id)) return id;
  if (/^\d+$/.test(String(id))) {
    const parsed = Number(String(id));
    if (Number.isSafeInteger(parsed)) return parsed;
  }
  let hash = 0;
  for (const char of String(id)) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
  return Math.abs(hash) || 1;
}
function mapBackendRole(user: HttpAuthUser): User['role'] {
  if (user.role) return user.role;
  if (user.roles?.includes('SuperAdmin')) return 'admin';
  if (user.roles?.includes('ITSupport')) return 'support';
  if (user.roles?.includes('HRAdmin')) return 'hr';
  return 'employee';
}
function mapBackendUser(user: HttpAuthUser): User {
  return {
    id: mapBackendId(user.id),
    fullName: user.fullName,
    email: user.email,
    role: mapBackendRole(user),
    departmentId: user.departmentId ?? 0,
    department: user.departmentName ?? user.department ?? '',
  };
}

// The real thing. It is NOT providedIn: 'root'; provideApi() decides when it is used.
@Injectable()
export class HttpAuthApi extends AuthApi {
  private readonly api = inject(ApiClient);

  login(request: LoginRequest): Observable<AuthSession> {
    return this.api.post<unknown>('/auth/login', { email: request.email.trim(), password: request.password }).pipe(
      map((body) => {
        if (typeof body !== 'object' || body === null) {
          throw new ApiError('unknown', 200, 'The server sent an unexpected response.');
        }
        const result = body as Partial<HttpAuthResult & AuthSession>;
        if (!result.token || !result.user) {
          throw new ApiError('unknown', 200, result.errors?.[0] ?? 'The server sent an unexpected response.');
        }
        const session: AuthSession = { user: mapBackendUser(result.user), token: result.token };
        if (!isAuthSession(session)) throw new ApiError('unknown', 200, 'The server sent an unexpected response.');
        return session;
      }),
      // A wrong email and a wrong password must look identical (and say nothing about which was wrong).
      catchError((error: unknown) =>
        throwError(() => (error instanceof ApiError && error.kind === 'unauthorized' ? error.withMessage('Invalid email or password.') : error)),
      ),
    );
  }

  register(request: RegisterRequest): Observable<User> {
    return this.api
      .post<unknown>('/auth/register', {
        fullName: request.fullName.trim(),
        email: request.email.trim(),
        password: request.password,
        confirmPassword: request.password,
        departmentId: request.departmentId,
      })
      .pipe(
        map((body) => {
          if (typeof body !== 'object' || body === null) throw new ApiError('unknown', 200, 'Registration failed.');
          const result = body as Partial<HttpAuthResult>;
          if (result.succeeded === false) throw new ApiError('unknown', 200, result.errors?.[0] ?? 'Registration failed.');
          if (result.user) return mapBackendUser(result.user);
          return mapBackendUser(body as HttpAuthUser);
        }),
        catchError((error: unknown) =>
          throwError(() => (error instanceof ApiError && error.kind === 'conflict' ? error.withMessage('An account with this email already exists.') : error)),
        ),
      );
  }

  // The server answers 202 whether or not the email exists, so attackers cannot probe for accounts.
  requestPasswordReset(email: string): Observable<void> {
    return this.api.post<unknown>('/auth/forgot-password', { email: email.trim() }).pipe(map(() => undefined));
  }

  resetPassword(request: { email: string; token: string; newPassword: string }): Observable<void> {
    return this.api
      .post<unknown>('/auth/reset-password', {
        email: request.email.trim(),
        token: request.token,
        newPassword: request.newPassword,
      })
      .pipe(map(() => undefined));
  }
}