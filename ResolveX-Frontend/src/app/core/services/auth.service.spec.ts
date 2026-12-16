import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MOCK_USERS } from '../../mock-data/mock-users';
import { errorOf, mockApiProviders } from '../../testing/test-utils';
import { AuthService, SESSION_STORAGE_KEY } from './auth.service';

describe('AuthService', () => {
  const create = () => TestBed.inject(AuthService);
  const employee = { email: 'employee@resolvex.dev', password: 'anything', rememberMe: false };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'login', children: [] }]), ...mockApiProviders],
    });
  });

  it('starts logged out', () => {
    const service = create();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
  });

  it('logs in a known user and updates the signals', async () => {
    const service = create();
    const user = await firstValueFrom(service.login(employee));
    expect(user.role).toBe('employee');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.role()).toBe('employee');
    expect(service.token).toContain('mock-token');
  });

  it('ignores email case and surrounding spaces', async () => {
    const user = await firstValueFrom(create().login({ ...employee, email: '  EMPLOYEE@ResolveX.dev ' }));
    expect(user.email).toBe('employee@resolvex.dev');
  });

  it('rejects an unknown account', async () => {
    const service = create();
    const error = await errorOf(service.login({ ...employee, email: 'nobody@resolvex.dev' }));
    expect(error?.message).toBe('Invalid email or password.');
    expect(service.isAuthenticated()).toBe(false);
  });

  it('uses localStorage when "remember me" is on', async () => {
    await firstValueFrom(create().login({ ...employee, rememberMe: true }));
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('uses sessionStorage when "remember me" is off', async () => {
    await firstValueFrom(create().login(employee));
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('restores a stored session on startup', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ user: MOCK_USERS[0], token: 'mock-token-1' }));
    expect(create().currentUser()?.email).toBe(MOCK_USERS[0].email);
  });

  it('logout clears the session and storage', async () => {
    const service = create();
    await firstValueFrom(service.login({ ...employee, rememberMe: true }));
    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('registers a new employee without logging in', async () => {
    const service = create();
    const user = await firstValueFrom(
      service.register({ fullName: 'Kabir Singh', email: 'kabir@resolvex.dev', password: 'Str0ng!Pass', departmentId: 4 }),
    );
    expect(user.role).toBe('employee');
    expect(user.department).toBe('Sales');
    expect(service.isAuthenticated()).toBe(false);
  });

  it('rejects a duplicate email on register', async () => {
    const error = await errorOf(
      create().register({ fullName: 'Copy Cat', email: 'employee@resolvex.dev', password: 'Str0ng!Pass', departmentId: 3 }),
    );
    expect(error?.message).toContain('already exists');
  });
});