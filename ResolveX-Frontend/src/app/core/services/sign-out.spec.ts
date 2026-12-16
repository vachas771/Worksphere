import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { guestGuard } from '../guards/guest.guard';
import { mockApiProviders } from '../../testing/test-utils';
import { AuthService } from './auth.service';

describe('AuthService.signOut', () => {
  let auth: AuthService;
  let router: Router;
  let blocked: boolean; // does the current page refuse to be left?

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    blocked = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', canActivate: [guestGuard], children: [] },
          { path: 'employee/dashboard', children: [] }, // where guestGuard would send a signed-in user
          { path: 'page', canDeactivate: [() => !blocked], children: [] },
        ]),
        ...mockApiProviders,
      ],
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    await firstValueFrom(auth.login({ email: 'employee@resolvex.dev', password: 'x', rememberMe: false }));
    await router.navigateByUrl('/page');
  });

  it('signs out and lands on the login page (not bounced back to the dashboard)', async () => {
    await auth.signOut();
    expect(auth.isAuthenticated()).toBe(false);
    expect(router.url).toBe('/login?signedOut=true');
  });

  it('keeps the user signed in when the page refuses to be left', async () => {
    blocked = true;
    await auth.signOut();
    expect(auth.isAuthenticated()).toBe(true);
    expect(router.url).toBe('/page');
  });
});