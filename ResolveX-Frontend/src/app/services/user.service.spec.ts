import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../core/services/auth.service';
import { MOCK_USERS } from '../mock-data/mock-users';
import { UserInput } from '../models/admin.model';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { SupportService } from './support.service';
import { TicketService } from './ticket.service';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  const priya = MOCK_USERS[1]; // support
  const neha = MOCK_USERS[3]; // admin

  const input = (overrides: Partial<UserInput> = {}): UserInput => ({
    fullName: 'Divya Menon', email: 'divya@resolvex.dev', role: 'employee', departmentId: 1, ...overrides,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), ...mockApiProviders] });
    service = TestBed.inject(UserService);
  });

  it('lists every user', async () => {
    expect((await firstValueFrom(service.getUsers())).length).toBe(11);
  });

  describe('createUser', () => {
    it('creates an active user with a clean email and a department name', async () => {
      const user = await firstValueFrom(service.createUser(input({ email: '  Divya@ResolveX.dev ' }), neha));
      expect(user.id).toBeGreaterThanOrEqual(100);
      expect(user.email).toBe('divya@resolvex.dev');
      expect(user.department).toBe('Information Technology');
      expect(user.active).toBe(true);
      expect((await firstValueFrom(service.getUsers())).length).toBe(12);
    });

    it('refuses non-admins', async () => {
      expect((await errorOf(service.createUser(input(), priya)))?.message).toContain('Only administrators');
    });

    it('rejects bad input with a readable message', async () => {
      expect((await errorOf(service.createUser(input({ fullName: 'D' }), neha)))?.message).toContain('2 to 60');
      expect((await errorOf(service.createUser(input({ email: 'nope' }), neha)))?.message).toContain('valid email');
      expect((await errorOf(service.createUser(input({ email: 'hr@resolvex.dev' }), neha)))?.message).toContain('already exists');
      expect((await errorOf(service.createUser(input({ departmentId: 999 }), neha)))?.message).toContain('valid department');
    });
  });

  describe('updateUser', () => {
    it('changes someone\'s role and department', async () => {
      const user = await firstValueFrom(
        service.updateUser(11, { fullName: 'Kavya Iyer', email: 'kavya@resolvex.dev', role: 'support', departmentId: 1 }, neha),
      );
      expect(user.role).toBe('support');
      expect(user.department).toBe('Information Technology');
    });

    it('lets an admin edit their own details but not their own role', async () => {
      const own: UserInput = { fullName: 'Neha V. Verma', email: 'admin@resolvex.dev', role: 'admin', departmentId: 7 };
      expect((await firstValueFrom(service.updateUser(4, own, neha))).fullName).toBe('Neha V. Verma');
      expect((await errorOf(service.updateUser(4, { ...own, role: 'employee' }, neha)))?.message).toBe('You cannot change your own role.');
    });

    it('refuses a duplicate email and an unknown user', async () => {
      const kavya: UserInput = { fullName: 'Kavya Iyer', email: 'hr@resolvex.dev', role: 'employee', departmentId: 4 };
      expect((await errorOf(service.updateUser(11, kavya, neha)))?.message).toContain('already exists');
      expect((await errorOf(service.updateUser(999, kavya, neha)))?.message).toBe('User not found.');
    });
  });

  describe('setActive', () => {
    it('deactivates and reactivates another user', async () => {
      expect((await firstValueFrom(service.setActive(11, false, neha))).active).toBe(false);
      expect((await firstValueFrom(service.setActive(11, true, neha))).active).toBe(true);
    });

    it('refuses self-deactivation and non-admins', async () => {
      expect((await errorOf(service.setActive(4, false, neha)))?.message).toBe('You cannot deactivate your own account.');
      expect((await errorOf(service.setActive(11, false, priya)))?.message).toContain('Only administrators');
    });
  });

  describe('effects on the rest of the app', () => {
    it('a deactivated user can no longer sign in', async () => {
      await firstValueFrom(service.setActive(11, false, neha));
      const error = await errorOf(
        TestBed.inject(AuthService).login({ email: 'kavya@resolvex.dev', password: 'x', rememberMe: false }),
      );
      expect(error?.message).toContain('deactivated');
    });

    it('a new IT Support user appears in the assignment dropdown and can take tickets', async () => {
      await firstValueFrom(service.createUser(input({ role: 'support' }), neha));

      const agents = await firstValueFrom(TestBed.inject(SupportService).getAgents());
      expect(agents.map((a) => a.fullName)).toContain('Divya Menon');

      const ticket = await firstValueFrom(TestBed.inject(TicketService).assignTicket('TKT-1041', 'Divya Menon', priya));
      expect(ticket.assignedAgent).toBe('Divya Menon');
    });

    it('a deactivated agent disappears from the dropdown and cannot be assigned', async () => {
      await firstValueFrom(service.setActive(5, false, neha)); // Arjun Kapoor
      const agents = await firstValueFrom(TestBed.inject(SupportService).getAgents());
      expect(agents.map((a) => a.fullName)).toEqual(['Priya Nair', 'Meera Joshi']);

      const error = await errorOf(TestBed.inject(TicketService).assignTicket('TKT-1041', 'Arjun Kapoor', priya));
      expect(error?.message).toContain('valid support agent');
    });
  });
});