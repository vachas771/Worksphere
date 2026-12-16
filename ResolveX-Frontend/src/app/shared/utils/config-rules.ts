import { Team } from '../../models/admin.model';
import { User } from '../../models/user.model';
import { RuleResult } from './ticket-rules';

export type ConfigActor = Pick<User, 'role'>;

const ALLOWED: RuleResult = { allowed: true, reason: '' };
const deny = (reason: string): RuleResult => ({ allowed: false, reason });

export function canManageConfig(actor: ConfigActor): RuleResult {
  return actor.role === 'admin' ? ALLOWED : deny('Only administrators can change configuration.');
}

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

// A department that people or categories still depend on cannot be switched off.
export function canDeactivateDepartment(activeUsers: number, activeCategories: number): RuleResult {
  const reasons: string[] = [];
  if (activeUsers > 0) reasons.push(plural(activeUsers, 'active user'));
  if (activeCategories > 0) reasons.push(plural(activeCategories, 'active category', 'active categories'));
  return reasons.length === 0
    ? ALLOWED
    : deny(`This department still has ${reasons.join(' and ')}. Move or deactivate them first.`);
}

// `activeInTeam` counts this category too, so 1 means "it is the last one".
export function canDeactivateCategory(activeInTeam: number): RuleResult {
  return activeInTeam <= 1
    ? deny('Each team needs at least one active category, so this one cannot be deactivated.')
    : ALLOWED;
}

// Only the HR team has an approve/reject workflow.
export const canRequireApproval = (team: Team): boolean => team === 'hr';