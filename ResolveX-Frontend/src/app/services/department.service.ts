import { Injectable, inject } from '@angular/core';
import { defer, delay, map, Observable, of, timer } from 'rxjs';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { DepartmentInput, DepartmentRow, MAX_NOTIFICATION_EMAILS } from '../models/admin.model';
import { Department, isDepartmentActive, User } from '../models/user.model';
import { canDeactivateDepartment, canManageConfig } from '../shared/utils/config-rules';
import { EMAIL_PATTERN } from '../shared/validators/auth.validators';
import { CategoryStore } from './category-store';
import { DepartmentStore } from './department-store';
import { UserStore } from './user-store';
import { ApiClient } from '../core/api/api-client';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly latency = inject(MOCK_LATENCY_MS);
  private readonly store = inject(DepartmentStore);
  private readonly users = inject(UserStore);
  private readonly categories = inject(CategoryStore);
  private readonly api = inject(ApiClient);

  // For dropdowns (register, user form): only departments that can still be chosen.
  getDepartments(): Observable<Department[]> {
    const useHttp = environment.apiModes.auth === 'http'
      && (typeof window === 'undefined' || window.location.port !== '9876');
    if (useHttp) {
      return this.api.get<Array<{ id: number; name: string; isActive: boolean }>>('/departments').pipe(
        map((departments) => departments
          .filter((department) => department.isActive)
          .map((department) => ({ id: department.id, name: department.name, active: true }))),
      );
    }
    return defer(() => of(this.store.all().filter(isDepartmentActive))).pipe(delay(this.latency));
  }

  // For the admin page: everything, with how many people and categories depend on each.
  getDepartmentRows(): Observable<DepartmentRow[]> {
    return defer(() =>
      of(
        this.store.all().map((d) => ({
          ...d,
          userCount: this.users.countActiveIn(d.id),
          categoryCount: this.categories.countActiveIn(d.name),
        })),
      ),
    ).pipe(delay(this.latency));
  }

  // Everything that can fail uses timer + map, so errors arrive after the wait.
  // The same rules must run again on the real server in Phase 14.
  createDepartment(input: DepartmentInput, actor: User): Observable<Department> {
    return timer(this.latency).pipe(
      map(() => {
        this.requireAdmin(actor);
        return this.store.add({ ...this.clean(input, null), active: true });
      }),
    );
  }

  updateDepartment(id: number, input: DepartmentInput, actor: User): Observable<Department> {
    return timer(this.latency).pipe(
      map(() => {
        this.requireAdmin(actor);
        const existing = this.store.findById(id);
        if (!existing) throw new Error('Department not found.');

        const clean = this.clean(input, id);
        if (clean.name !== existing.name) {
          // Users and categories store the NAME, so copy the rename over.
          this.users.renameDepartment(id, clean.name);
          this.categories.renameDepartment(existing.name, clean.name);
        }
        return this.store.update(id, clean);
      }),
    );
  }

  setActive(id: number, active: boolean, actor: User): Observable<Department> {
    return timer(this.latency).pipe(
      map(() => {
        this.requireAdmin(actor);
        const department = this.store.findById(id);
        if (!department) throw new Error('Department not found.');

        if (!active) {
          const verdict = canDeactivateDepartment(this.users.countActiveIn(id), this.categories.countActiveIn(department.name));
          if (!verdict.allowed) throw new Error(verdict.reason);
        }
        return this.store.update(id, { active });
      }),
    );
  }

  private requireAdmin(actor: User): void {
    const verdict = canManageConfig(actor);
    if (!verdict.allowed) throw new Error(verdict.reason);
  }

  // Cleans the input and throws a readable error for the first problem found.
  private clean(input: DepartmentInput, ignoreId: number | null): DepartmentInput {
    const name = input.name.trim();
    if (name.length < 2 || name.length > 40) throw new Error('Department name must be 2 to 40 characters.');

    const clash = this.store.findByName(name);
    if (clash && clash.id !== ignoreId) throw new Error('A department with this name already exists.');

    const emails = input.notificationEmails.map((email) => email.trim().toLowerCase());
    if (emails.length > MAX_NOTIFICATION_EMAILS) {
      throw new Error(`A department can have at most ${MAX_NOTIFICATION_EMAILS} notification emails.`);
    }
    if (emails.some((email) => !EMAIL_PATTERN.test(email))) throw new Error('Every notification email must be a valid address.');
    if (new Set(emails).size !== emails.length) throw new Error('Notification emails must be different from each other.');

    return { name, notificationEmails: emails };
  }
}