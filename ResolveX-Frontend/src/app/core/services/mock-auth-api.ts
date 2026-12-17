import { Injectable, inject } from '@angular/core';
import { map, Observable, timer } from 'rxjs';
import { DepartmentStore } from '../../services/department-store';
import { MOCK_LATENCY_MS } from '../../mock-data/mock-latency';
import { AuthSession, isUserActive, LoginRequest, RegisterRequest, User,isDepartmentActive } from '../../models/user.model';
import { UserStore } from '../../services/user-store';
import { AuthApi } from './auth-api';

// Fake backend. Phase 14 replaces it with an HttpClient version.
// It is NOT providedIn: 'root'; app.config.ts decides which AuthApi is used.
@Injectable()
export class MockAuthApi extends AuthApi {
  private readonly latency = inject(MOCK_LATENCY_MS);
  private readonly store = inject(UserStore); // shared with the admin screens
  private readonly departments = inject(DepartmentStore);

  // timer(ms) + map: throwing inside map becomes an error after the wait.
  login(request: LoginRequest): Observable<AuthSession> {
    return timer(this.latency).pipe(
      map(() => {
        const user = this.store.findByEmail(request.email);
        if (!user) {
          throw new Error('Invalid email or password.');
        }
        if (!isUserActive(user)) {
          throw new Error('This account has been deactivated. Please contact an administrator.');
        }
        return { user, token: `mock-token-${user.id}` };
      }),
    );
  }

  register(request: RegisterRequest): Observable<User> {
    return timer(this.latency).pipe(
      map(() => {
        const email = request.email.trim().toLowerCase();
        if (this.store.findByEmail(email)) {
          throw new Error('An account with this email already exists.');
        }
        const department = this.departments.findById(request.departmentId);
        if (!department || !isDepartmentActive(department)) throw new Error('Please choose a valid department.');
        return this.store.add({
          fullName: request.fullName.trim(),
          email,
          role: 'employee', // self-registration always creates an employee
          departmentId: department.id,
          department: department.name,
          active: true,
        });
      }),
    );
  }

  // Real systems answer identically whether or not the email exists.
  requestPasswordReset(_email: string): Observable<void> {
    return timer(this.latency).pipe(map(() => undefined));
  }

  resetPassword(_request: { email: string; token: string; newPassword: string }): Observable<void> {
    return timer(this.latency).pipe(map(() => undefined));
  }
}