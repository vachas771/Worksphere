import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { mockApiProviders, sleep } from '../../testing/test-utils';
import { AuthService, SESSION_STORAGE_KEY } from './auth.service';

describe('AuthService.expireSession', () => {
  let auth: AuthService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }, { path: 'admin/settings', children: [] }]),
        ...mockApiProviders,
      ],
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    await firstValueFrom(auth.login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: true }));
  });

  it('clears the session and storage, and goes to login with the current page', async () => {
    await router.navigateByUrl('/admin/settings');
    auth.expireSession();
    await sleep();

    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(router.parseUrl(router.url).queryParams).toEqual({ expired: 'true', returnUrl: '/admin/settings' });
  });

  it('does not remember the login page itself', async () => {
    await router.navigateByUrl('/login');
    auth.expireSession();
    await sleep();
    expect(router.parseUrl(router.url).queryParams).toEqual({ expired: 'true' });
  });
});