import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../core/services/auth.service';
import { MOCK_USERS } from '../mock-data/mock-users';
import { DepartmentInput } from '../models/admin.model';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { CategoryStore } from './category-store';
import { DepartmentService } from './department.service';
import { UserService } from './user.service';
import { UserStore } from './user-store';

describe('DepartmentService', () => {
  let service: DepartmentService;
  const priya = MOCK_USERS[1]; // support
  const neha = MOCK_USERS[3]; // admin

  const input = (overrides: Partial<DepartmentInput> = {}): DepartmentInput => ({
    name: 'Research', notificationEmails: ['research@resolvex.dev'], ...overrides,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), ...mockApiProviders] });
    service = TestBed.inject(DepartmentService);
  });

  it('returns the department list', async () => {
    const departments = await firstValueFrom(service.getDepartments());
    expect(departments.length).toBeGreaterThan(0);
    expect(departments.map((d) => d.name)).toContain('Information Technology');
  });

  it('counts the active users and categories behind each department', async () => {
    const rows = await firstValueFrom(service.getDepartmentRows());
    expect(rows.length).toBe(8);
    expect(rows[0]).toEqual(jasmine.objectContaining({ name: 'Information Technology', userCount: 3, categoryCount: 6 }));
    expect(rows.find((r) => r.name === 'Legal')).toEqual(jasmine.objectContaining({ userCount: 0, categoryCount: 0 }));
  });

  describe('createDepartment', () => {
    it('creates an active department with clean emails', async () => {
      const created = await firstValueFrom(service.createDepartment(input({ notificationEmails: [' Research@ResolveX.dev '] }), neha));
      expect(created.id).toBeGreaterThanOrEqual(100);
      expect(created.active).toBe(true);
      expect(created.notificationEmails).toEqual(['research@resolvex.dev']);
      expect((await firstValueFrom(service.getDepartmentRows())).length).toBe(9);
      expect((await firstValueFrom(service.getDepartments())).map((d) => d.name)).toContain('Research');
    });

    it('refuses non-admins', async () => {
      expect((await errorOf(service.createDepartment(input(), priya)))?.message).toContain('Only administrators');
    });

    it('rejects bad input with a readable message', async () => {
      expect((await errorOf(service.createDepartment(input({ name: 'R' }), neha)))?.message).toContain('2 to 40');
      expect((await errorOf(service.createDepartment(input({ name: ' finance ' }), neha)))?.message).toContain('already exists');
      expect((await errorOf(service.createDepartment(input({ notificationEmails: ['nope'] }), neha)))?.message).toContain('valid address');
      expect((await errorOf(service.createDepartment(input({ notificationEmails: ['a@x.com', 'A@x.com'] }), neha)))?.message).toContain('different');
      const six = Array.from({ length: 6 }, (_, i) => `m${i}@x.com`);
      expect((await errorOf(service.createDepartment(input({ notificationEmails: six }), neha)))?.message).toContain('at most 5');
    });
  });

  describe('updateDepartment', () => {
    it('lets a department keep its own name while other details change', async () => {
      const updated = await firstValueFrom(service.updateDepartment(3, { name: 'Finance', notificationEmails: ['fin@resolvex.dev'] }, neha));
      expect(updated.notificationEmails).toEqual(['fin@resolvex.dev']);
    });

    it('copies a rename onto its users and categories', async () => {
      await firstValueFrom(service.updateDepartment(1, { name: 'IT and Digital', notificationEmails: [] }, neha));
      expect(TestBed.inject(UserStore).findById(2)?.department).toBe('IT and Digital');
      expect(TestBed.inject(CategoryStore).findById(1)?.department).toBe('IT and Digital');
    });

    it('refuses a name another department already has, and unknown ids', async () => {
      expect((await errorOf(service.updateDepartment(3, input({ name: 'sales' }), neha)))?.message).toContain('already exists');
      expect((await errorOf(service.updateDepartment(999, input(), neha)))?.message).toBe('Department not found.');
    });
  });

  describe('setActive', () => {
    it('deactivates an unused department and removes it from the dropdowns', async () => {
      expect((await firstValueFrom(service.setActive(8, false, neha))).active).toBe(false);
      expect((await firstValueFrom(service.getDepartments())).map((d) => d.name)).not.toContain('Legal');
      expect((await firstValueFrom(service.getDepartmentRows())).length).toBe(8); // still listed for admins

      expect((await firstValueFrom(service.setActive(8, true, neha))).active).toBe(true);
    });

    it('blocks a department that people and categories still depend on', async () => {
      const error = await errorOf(service.setActive(1, false, neha));
      expect(error?.message).toBe('This department still has 3 active users and 6 active categories. Move or deactivate them first.');
    });

    it('allows it once the people are gone', async () => {
      await firstValueFrom(TestBed.inject(UserService).setActive(1, false, neha)); // Aarav, the only Finance user
      expect((await firstValueFrom(service.setActive(3, false, neha))).active).toBe(false);
    });

    it('refuses non-admins and unknown ids', async () => {
      expect((await errorOf(service.setActive(8, false, priya)))?.message).toContain('Only administrators');
      expect((await errorOf(service.setActive(999, false, neha)))?.message).toBe('Department not found.');
    });
  });

  describe('effects on the rest of the app', () => {
    it('a deactivated department cannot be chosen for a new user or a new registration', async () => {
      await firstValueFrom(service.setActive(8, false, neha));

      const create = await errorOf(
        TestBed.inject(UserService).createUser({ fullName: 'Lee Wong', email: 'lee@resolvex.dev', role: 'employee', departmentId: 8 }, neha),
      );
      expect(create?.message).toContain('valid department');

      const register = await errorOf(
        TestBed.inject(AuthService).register({ fullName: 'Lee Wong', email: 'lee@resolvex.dev', password: 'Str0ng!Pass', departmentId: 8 }),
      );
      expect(register?.message).toContain('valid department');
    });
  });
});