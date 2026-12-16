import { AuthSession, USER_ROLES, UserRole } from '../../models/user.model';

// A TYPE GUARD: returns `value is AuthSession`, so after `if (isAuthSession(x))` TypeScript treats x
// as an AuthSession. The input is `unknown`, because a server response must never be assumed correct.
export function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false;
  const session = value as Record<string, unknown>;
  const token = session['token'];
  const user = session['user'];
  if (typeof token !== 'string' || token.length === 0) return false;
  if (typeof user !== 'object' || user === null) return false;

  const u = user as Record<string, unknown>;
  return (
    typeof u['id'] === 'number' &&
    typeof u['fullName'] === 'string' &&
    typeof u['email'] === 'string' &&
    USER_ROLES.includes(u['role'] as UserRole) &&
    typeof u['departmentId'] === 'number' &&
    typeof u['department'] === 'string'
  );
}