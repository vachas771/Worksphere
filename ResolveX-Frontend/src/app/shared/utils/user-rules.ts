import { User, UserRole } from '../../models/user.model';
import { RuleResult } from './ticket-rules';

// Pick<User, 'id' | 'role'> = "just these two fields". The rules need no more.
export type UserActor = Pick<User, 'id' | 'role'>;

const ALLOWED: RuleResult = { allowed: true, reason: '' };
const deny = (reason: string): RuleResult => ({ allowed: false, reason });

export function canManageUsers(actor: UserActor): RuleResult {
  return actor.role === 'admin' ? ALLOWED : deny('Only administrators can manage users.');
}

// Nobody can change their OWN role. That is how a company ends up with zero
// administrators. Because an admin can never demote themselves, at least one
// admin always remains: the one doing the demoting.
export function canChangeUserRole(target: User, newRole: UserRole, actor: UserActor): RuleResult {
  const base = canManageUsers(actor);
  if (!base.allowed) return base;
  if (target.id === actor.id && newRole !== target.role) return deny('You cannot change your own role.');
  return ALLOWED;
}

export function canSetActive(target: User, active: boolean, actor: UserActor): RuleResult {
  const base = canManageUsers(actor);
  if (!base.allowed) return base;
  if (target.id === actor.id && !active) return deny('You cannot deactivate your own account.');
  return ALLOWED;
}