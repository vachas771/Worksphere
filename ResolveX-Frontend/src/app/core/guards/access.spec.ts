import { USER_ROLES, UserRole } from '../../models/user.model';
import { AppArea, areaOf, AREA_ROLES, canAccessArea, postLoginUrl, safeReturnUrl } from './access';


describe('access rules', () => {
  describe('the access table', () => {
      const expected: Record<AppArea, UserRole[]> = {
      employee: ['employee'],
      support: ['support', 'admin'],
      hr: ['hr', 'admin'],
      admin: ['admin'],
    };

    (Object.keys(expected) as AppArea[]).forEach((area) => {
      it(`/${area} is open to exactly: ${expected[area].join(', ')}`, () => {
        expect(USER_ROLES.filter((role) => canAccessArea(role, area))).toEqual(
          USER_ROLES.filter((role) => expected[area].includes(role)),
        );
        expect(AREA_ROLES[area]).toEqual(expected[area]);
      });
    });
  });

  describe('areaOf', () => {
    it('reads the first path segment', () => {
      expect(areaOf('/admin/users')).toBe('admin');
      expect(areaOf('/hr/requests?scope=new')).toBe('hr');
      expect(areaOf('/support')).toBe('support');
    });

    it('returns null for anything that is not an area', () => {
      expect(areaOf('/ui-kit')).toBeNull();
      expect(areaOf('/administrator')).toBeNull();
      expect(areaOf('')).toBeNull();
    });
  });

  describe('safeReturnUrl', () => {
    it('accepts an internal path and keeps its query and fragment', () => {
      expect(safeReturnUrl('/employee/tickets')).toBe('/employee/tickets');
      expect(safeReturnUrl('/employee/tickets?created=TKT-1#top')).toBe('/employee/tickets?created=TKT-1#top');
    });

    it('rejects empty values', () => {
      expect(safeReturnUrl(null)).toBeNull();
      expect(safeReturnUrl(undefined)).toBeNull();
      expect(safeReturnUrl('')).toBeNull();
    });

    it('rejects anything that could leave the site (open redirect)', () => {
      expect(safeReturnUrl('https://evil.com')).toBeNull();
      expect(safeReturnUrl('//evil.com')).toBeNull();
      expect(safeReturnUrl('/\\evil.com')).toBeNull();
      expect(safeReturnUrl('javascript:alert(1)')).toBeNull();
      expect(safeReturnUrl('employee/tickets')).toBeNull(); // no leading slash
      expect(safeReturnUrl('/ok\nSet-Cookie: x=1')).toBeNull(); // control characters
    });

    it('rejects the public pages, so sign-in can never loop', () => {
      expect(safeReturnUrl('/login')).toBeNull();
      expect(safeReturnUrl('/login?returnUrl=/admin')).toBeNull();
      expect(safeReturnUrl('/register')).toBeNull();
      expect(safeReturnUrl('/forgot-password')).toBeNull();
      expect(safeReturnUrl('/forbidden')).toBeNull();
    });

    it('rejects a very long value', () => {
      expect(safeReturnUrl('/employee/' + 'a'.repeat(2000))).toBeNull();
    });

    it('normalises dot segments, so one area cannot pose as another', () => {
      expect(safeReturnUrl('/employee/../admin/users')).toBe('/admin/users');
      expect(safeReturnUrl('/employee/%2e%2e/admin/users')).toBe('/admin/users');
    });
  });

  describe('postLoginUrl', () => {
    it('returns to the requested page when the role may open it', () => {
      expect(postLoginUrl('/employee/tickets', 'employee')).toBe('/employee/tickets');
      expect(postLoginUrl('/support/tickets/TKT-1', 'admin')).toBe('/support/tickets/TKT-1');
    });

    it('goes to the dashboard when the role may not open that area', () => {
      expect(postLoginUrl('/admin/users', 'support')).toBe('/support/dashboard');
      expect(postLoginUrl('/employee/tickets', 'hr')).toBe('/hr/dashboard');
    });

    it('goes to the dashboard for missing, unsafe or non-area addresses', () => {
      expect(postLoginUrl(null, 'employee')).toBe('/employee/dashboard');
      expect(postLoginUrl('//evil.com', 'admin')).toBe('/admin/dashboard');
      expect(postLoginUrl('/ui-kit', 'admin')).toBe('/admin/dashboard');
    });

    it('cannot be tricked into the wrong area with dot segments', () => {
      expect(postLoginUrl('/employee/../admin/users', 'employee')).toBe('/employee/dashboard');
    });
  });
});