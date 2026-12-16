import { Injectable } from '@angular/core';
import { MOCK_USERS } from '../mock-data/mock-users';
import { SupportAgent } from '../models/support.model';
import { isUserActive, User } from '../models/user.model';

export type NewUser = Omit<User, 'id'>; // "a User without its id": the store assigns it

// The ONE place user data lives. Login, registration, user management and the
// agent dropdowns all read from here. Phase 14 replaces it with the real API.
@Injectable({ providedIn: 'root' })
export class UserStore {
  private readonly users: User[] = MOCK_USERS.map((u) => ({ ...u, active: u.active ?? true }));
  private nextId = 100; // clear of the mock ids (1 to 13)

  // Every read returns COPIES, so callers can never change the store by accident.
  all(): User[] {
    return this.users.map((u) => ({ ...u }));
  }

  findById(id: number): User | undefined {
    const user = this.users.find((u) => u.id === id);
    return user ? { ...user } : undefined;
  }

  findByEmail(email: string): User | undefined {
    const key = email.trim().toLowerCase();
    const user = this.users.find((u) => u.email === key);
    return user ? { ...user } : undefined;
  }

  add(user: NewUser): User {
    const created: User = { ...user, id: this.nextId++, active: user.active ?? true };
    this.users.push(created);
    return { ...created };
  }

  update(id: number, change: Partial<NewUser>): User {
    const index = this.users.findIndex((u) => u.id === id);
    if (index < 0) throw new Error('User not found.');
    this.users[index] = { ...this.users[index], ...change };
    return { ...this.users[index] };
  }

  // Who may be picked in an "assign to" dropdown: active people with that role.
  agentsFor(role: 'support' | 'hr'): SupportAgent[] {
    return this.users
      .filter((u) => u.role === role && isUserActive(u))
      .map((u) => ({ id: u.id, fullName: u.fullName }));
  }
  countActiveIn(departmentId: number): number {
    return this.users.filter((u) => u.departmentId === departmentId && isUserActive(u)).length;
  }

  // Users store their department as a NAME, so a rename must be copied over.
  renameDepartment(departmentId: number, name: string): void {
    this.users.forEach((u, i) => {
      if (u.departmentId === departmentId) this.users[i] = { ...u, department: name };
    });
  }
}