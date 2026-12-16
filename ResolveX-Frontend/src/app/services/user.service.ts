import { Injectable, inject } from '@angular/core';
import { defer, delay, map, Observable, of, timer } from 'rxjs';
import { isDepartmentActive } from '../models/user.model';
import { DepartmentStore } from './department-store';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { UserInput, UserQuery } from '../models/admin.model';
import { Page } from '../models/ticket-query.model';
import { User, USER_ROLES } from '../models/user.model';
import { applyUserQuery } from '../shared/utils/user-query';
import { canChangeUserRole, canManageUsers, canSetActive } from '../shared/utils/user-rules';
import { UserStore } from './user-store';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly store = inject(UserStore);
  private readonly latency = inject(MOCK_LATENCY_MS);
  private readonly departments = inject(DepartmentStore);

  // defer(): read the store when someone SUBSCRIBES, so the data is current.
  getUsers(): Observable<User[]> {
    return defer(() => of(this.store.all())).pipe(delay(this.latency));
  }

  queryUsers(query: UserQuery): Observable<Page<User>> {
    return this.getUsers().pipe(map((users) => applyUserQuery(users, query)));
  }

  // Everything that can fail uses timer + map, so errors arrive after the wait.
  // The same rules must run again on the real server in Phase 14.
  createUser(input: UserInput, actor: User): Observable<User> {
    return timer(this.latency).pipe(
      map(() => {
        const verdict = canManageUsers(actor);
        if (!verdict.allowed) throw new Error(verdict.reason);
        return this.store.add({ ...this.validate(input, null), active: true });
      }),
    );
  }

  updateUser(id: number, input: UserInput, actor: User): Observable<User> {
    return timer(this.latency).pipe(
      map(() => {
        const target = this.store.findById(id);
        if (!target) throw new Error('User not found.');

        const verdict = canChangeUserRole(target, input.role, actor); // also checks "admin only"
        if (!verdict.allowed) throw new Error(verdict.reason);
        return this.store.update(id, this.validate(input, id));
      }),
    );
  }

  setActive(id: number, active: boolean, actor: User): Observable<User> {
    return timer(this.latency).pipe(
      map(() => {
        const target = this.store.findById(id);
        if (!target) throw new Error('User not found.');

        const verdict = canSetActive(target, active, actor);
        if (!verdict.allowed) throw new Error(verdict.reason);
        return this.store.update(id, { active });
      }),
    );
  }

  // Cleans the input and throws a readable error for the first problem found.
  private validate(input: UserInput, ignoreId: number | null) {
    const fullName = input.fullName.trim();
    if (fullName.length < 2 || fullName.length > 60) throw new Error('Name must be 2 to 60 characters.');

    const email = input.email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) throw new Error('Enter a valid email address.');

    const existing = this.store.findByEmail(email);
    if (existing && existing.id !== ignoreId) throw new Error('A user with this email already exists.');

    if (!USER_ROLES.includes(input.role)) throw new Error('Please choose a valid role.');

    // Part 2 switches this lookup to the editable department list.
        // A deactivated department can't be chosen, unless this user already belongs to it.
    const currentId = ignoreId === null ? undefined : this.store.findById(ignoreId)?.departmentId;
    const department = this.departments.findById(input.departmentId);
    if (!department || (!isDepartmentActive(department) && department.id !== currentId)) {
      throw new Error('Please choose a valid department.');
    }

    return { fullName, email, role: input.role, departmentId: department.id, department: department.name };
  }
}