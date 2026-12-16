import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot,convertToParamMap, provideRouter, Route, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { mockApiProviders } from '../../testing/test-utils';
import { AuthService } from '../services/auth.service';
import { ConfirmService } from '../services/confirm.service';
import { AREA_ROLES } from './access';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';
import { roleGuard } from './role.guard';
import { unsavedChangesGuard } from './unsaved-changes.guard';

describe('route guards', () => {
  let router: Router;

  const signIn = (email: string) =>
    firstValueFrom(TestBed.inject(AuthService).login({ email, password: 'x', rememberMe: false }));
  const segments = (...parts: string[]) => parts.map((part) => new UrlSegment(part, {}));
  const pathOf = (tree: UrlTree) => router.serializeUrl(tree).split('?')[0];

  // Guards are plain functions that call inject(), so a test runs them in an injection context.
  const runAuth = (url: string) =>
    TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));
  const runRole = (guard: ReturnType<typeof roleGuard>, ...parts: string[]) =>
    TestBed.runInInjectionContext(() => guard({} as Route, segments(...parts)));
  const runGuest = (query: Record<string, string> = {}) =>
    TestBed.runInInjectionContext(() =>
      guestGuard({ queryParamMap: convertToParamMap(query) } as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), ...mockApiProviders] });
    router = TestBed.inject(Router);
  });

  describe('authGuard', () => {
    it('lets a signed-in user through', async () => {
      await signIn('employee@resolvex.dev');
      expect(runAuth('/employee/dashboard')).toBe(true);
    });

    it('sends a visitor to the sign-in page, remembering the page and its query', () => {
      const result = runAuth('/admin/users?x=1') as UrlTree;
      expect(pathOf(result)).toBe('/login');
      expect(result.queryParams['returnUrl']).toBe('/admin/users?x=1');
    });
  });

  describe('roleGuard', () => {
    it('sends a visitor to sign in, rebuilding the page from the URL segments', () => {
      const result = runRole(roleGuard('admin'), 'admin', 'users') as UrlTree;
      expect(pathOf(result)).toBe('/login');
      expect(result.queryParams['returnUrl']).toBe('/admin/users');
    });

    it('lets a user with the right role through', async () => {
      await signIn('admin@resolvex.dev');
      expect(runRole(roleGuard('admin'), 'admin')).toBe(true);
    });

    it('sends a signed-in user with the wrong role to the forbidden page', async () => {
      await signIn('employee@resolvex.dev');
      const result = runRole(roleGuard('admin'), 'admin') as UrlTree;
      expect(pathOf(result)).toBe('/forbidden');
    });

    it('works with the shared access table: support area admits support and admin only', async () => {
      const guard = roleGuard(...AREA_ROLES.support);

      await signIn('support@resolvex.dev');
      expect(runRole(guard, 'support')).toBe(true);

      TestBed.inject(AuthService).logout();
      await signIn('hr@resolvex.dev');
      expect(pathOf(runRole(guard, 'support') as UrlTree)).toBe('/forbidden');

      TestBed.inject(AuthService).logout();
      await signIn('admin@resolvex.dev');
      expect(runRole(guard, 'support')).toBe(true);
    });
  });

  describe('guestGuard', () => {
    it('lets a visitor see the sign-in page', () => {
      expect(runGuest()).toBe(true);
    });
    it('lets a signed-in user through when they are in the middle of signing out', async () => {
      await signIn('employee@resolvex.dev');
      expect(runGuest({ signedOut: 'true' })).toBe(true);
      expect(pathOf(runGuest({ signedOut: 'yes' }) as UrlTree)).toBe('/employee/dashboard');
    });

    it('sends a signed-in user to their own dashboard', async () => {
      await signIn('employee@resolvex.dev');
      expect(pathOf(runGuest() as UrlTree)).toBe('/employee/dashboard');

      TestBed.inject(AuthService).logout();
      await signIn('admin@resolvex.dev');
      expect(pathOf(runGuest() as UrlTree)).toBe('/admin/dashboard');
    });
  });

  describe('unsavedChangesGuard', () => {
    const run = (hasChanges: boolean) =>
      TestBed.runInInjectionContext(() =>
        unsavedChangesGuard(
          { hasChanges: () => hasChanges },
          {} as ActivatedRouteSnapshot,
          {} as RouterStateSnapshot,
          {} as RouterStateSnapshot,
        ),
      );

    it('lets the user leave when nothing changed, without asking', () => {
      const ask = spyOn(TestBed.inject(ConfirmService), 'ask');
      expect(run(false)).toBe(true);
      expect(ask).not.toHaveBeenCalled();
    });

    it('asks first when there are unsaved changes, and follows the answer', async () => {
      const ask = spyOn(TestBed.inject(ConfirmService), 'ask').and.resolveTo(false);
      expect(await run(true)).toBe(false); // "Stay on page"
      expect(ask.calls.mostRecent().args[0]).toEqual(
        jasmine.objectContaining({ title: 'Discard unsaved changes?', danger: true, cancelLabel: 'Stay on page' }),
      );

      ask.and.resolveTo(true);
      expect(await run(true)).toBe(true); // "Leave page"
    });
  });
});