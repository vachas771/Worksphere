import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { mockApiProviders } from './testing/test-utils';

describe('route protection (the real route table)', () => {
  let router: Router;

  const signIn = (email: string) =>
    firstValueFrom(TestBed.inject(AuthService).login({ email, password: 'x', rememberMe: false }));

  // Navigates, then reports where the router ended up (after any redirects).
  const visit = async (url: string) => {
    await router.navigateByUrl(url);
    return router.url;
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes), ...mockApiProviders] });
    router = TestBed.inject(Router);
  });

  describe('a visitor', () => {
    it('is sent to sign in, with the page remembered', async () => {
      await visit('/admin/users');
      const tree = router.parseUrl(router.url);
      expect(tree.root.children['primary'].segments.map((s) => s.path)).toEqual(['login']);
      expect(tree.queryParams['returnUrl']).toBe('/admin/users');
    });

    it('is blocked from every area and from the developer page', async () => {
      for (const url of ['/employee/dashboard', '/support/queue', '/hr/requests', '/admin/dashboard', '/ui-kit']) {
        expect(await visit(url)).toContain('/login');
      }
    });

    it('can open the public pages', async () => {
      expect(await visit('/register')).toBe('/register');
      expect(await visit('/forgot-password')).toBe('/forgot-password');
      expect(await visit('/reset-password?email=user%40company.com&token=token')).toBe('/reset-password?email=user@company.com&token=token');
      expect(await visit('/forbidden')).toBe('/forbidden');
      expect(await visit('/nonsense')).toBe('/nonsense'); // the 404 page, not a redirect
    });
  });

  describe('an employee', () => {
    beforeEach(() => signIn('employee@resolvex.dev'));

    it('can open the employee area', async () => {
      expect(await visit('/employee/dashboard')).toBe('/employee/dashboard');
      expect(await visit('/employee/tickets')).toBe('/employee/tickets');
    });

    it('is sent to the forbidden page for every other area', async () => {
      for (const url of ['/support/dashboard', '/hr/dashboard', '/admin/dashboard', '/admin/settings', '/ui-kit']) {
        expect(await visit(url)).toBe('/forbidden');
      }
    });
  });

  describe('IT Support', () => {
    beforeEach(() => signIn('support@resolvex.dev'));

    it('can open the support area but not HR, admin or employee', async () => {
      expect(await visit('/support/queue')).toBe('/support/queue');
      expect(await visit('/hr/requests')).toBe('/forbidden');
      expect(await visit('/admin/users')).toBe('/forbidden');
      expect(await visit('/employee/dashboard')).toBe('/forbidden');
    });
  });

  describe('HR', () => {
    beforeEach(() => signIn('hr@resolvex.dev'));

    it('can open the HR area but not support or admin', async () => {
      expect(await visit('/hr/requests')).toBe('/hr/requests');
      expect(await visit('/support/queue')).toBe('/forbidden');
      expect(await visit('/admin/users')).toBe('/forbidden');
    });
  });

  describe('an administrator', () => {
    beforeEach(() => signIn('admin@resolvex.dev'));

    it('can open the admin area, both workspaces and the developer page', async () => {
      expect(await visit('/admin/reports')).toBe('/admin/reports');
      expect(await visit('/support/tickets/TKT-1042')).toBe('/support/tickets/TKT-1042');
      expect(await visit('/hr/requests/TKT-1024')).toBe('/hr/requests/TKT-1024');
      expect(await visit('/ui-kit')).toBe('/ui-kit');
    });

    it('cannot open the employee area (the AI assistant and ticket creation are for employees)', async () => {
      expect(await visit('/employee/dashboard')).toBe('/forbidden');
    });
  });

  describe('a signed-in user on a public page', () => {
    it('is sent to their own dashboard', async () => {
      await signIn('hr@resolvex.dev');
      expect(await visit('/login')).toBe('/hr/dashboard');
      expect(await visit('/register')).toBe('/hr/dashboard');
      expect(await visit('/')).toBe('/hr/dashboard');
    });

    it('can open a password reset link while signed in', async () => {
      expect(await visit('/reset-password?email=user%40company.com&token=token'))
        .toBe('/reset-password?email=user@company.com&token=token');
    });
  });
});