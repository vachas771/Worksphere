import { MOCK_USERS } from '../../mock-data/mock-users';
import { User } from '../../models/user.model';
import { canChangeUserRole, canManageUsers, canSetActive, UserActor } from './user-rules';

const admin: UserActor = { id: 4, role: 'admin' };
const support: UserActor = { id: 2, role: 'support' };
const kavya = MOCK_USERS.find((u) => u.id === 11) as User;
const neha = MOCK_USERS.find((u) => u.id === 4) as User;

describe('user rules', () => {
  it('only administrators manage users', () => {
    expect(canManageUsers(admin).allowed).toBe(true);
    expect(canManageUsers(support).reason).toContain('Only administrators');
  });

  describe('canChangeUserRole', () => {
    it('lets an admin change someone else\'s role', () => {
      expect(canChangeUserRole(kavya, 'support', admin).allowed).toBe(true);
    });

    it('refuses an admin changing their own role', () => {
      expect(canChangeUserRole(neha, 'employee', admin).reason).toBe('You cannot change your own role.');
    });

    it('allows an admin to "keep" their own role (no change)', () => {
      expect(canChangeUserRole(neha, 'admin', admin).allowed).toBe(true);
    });

    it('refuses non-admins', () => {
      expect(canChangeUserRole(kavya, 'support', support).allowed).toBe(false);
    });
  });

  describe('canSetActive', () => {
    it('lets an admin deactivate and activate others', () => {
      expect(canSetActive(kavya, false, admin).allowed).toBe(true);
      expect(canSetActive(kavya, true, admin).allowed).toBe(true);
    });

    it('refuses self-deactivation but allows self-activation', () => {
      expect(canSetActive(neha, false, admin).reason).toBe('You cannot deactivate your own account.');
      expect(canSetActive(neha, true, admin).allowed).toBe(true);
    });

    it('refuses non-admins', () => {
      expect(canSetActive(kavya, false, support).allowed).toBe(false);
    });
  });
});