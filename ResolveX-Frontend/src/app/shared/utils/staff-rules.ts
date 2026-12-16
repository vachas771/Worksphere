import { Ticket, TicketStatus } from '../../models/ticket.model';
import { User, UserRole } from '../../models/user.model';
import { isFinished, RuleResult } from './ticket-rules';

// Pick<User, 'fullName' | 'role'> means "just these two fields of User".
// The rules need no more, so tests can pass tiny objects.
export type Actor = Pick<User, 'fullName' | 'role'>;

const ALLOWED: RuleResult = { allowed: true, reason: '' };
const deny = (reason: string): RuleResult => ({ allowed: false, reason });

export const isStaff = (role: UserRole): boolean => role === 'support' || role === 'admin';

// The lifecycle: which statuses a ticket may move to by a status update.
// 'assigned' is missing everywhere: it is reached only by ASSIGNING.
export const STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  created: [],
  'pending-assignment': [],
  assigned: ['in-progress', 'on-hold'],
  'in-progress': ['on-hold', 'resolved'],
  'on-hold': ['in-progress', 'resolved'],
  resolved: ['closed'],
  closed: [],
  reopened: ['in-progress', 'on-hold'],
};

// Assigning a ticket in one of these states moves it to 'assigned'.
export const AUTO_ASSIGN_STATUSES: TicketStatus[] = ['created', 'pending-assignment', 'reopened'];

export const MIN_NOTE_LENGTH = 10;
export const noteRequiredFor = (to: TicketStatus): boolean => to === 'on-hold' || to === 'resolved';
export const allowedNextStatuses = (ticket: Ticket): TicketStatus[] => STATUS_TRANSITIONS[ticket.status];

export function canAssign(ticket: Ticket, actor: Actor): RuleResult {
  if (!isStaff(actor.role)) return deny('Only IT Support can assign tickets.');
  if (isFinished(ticket)) return deny('Resolved and closed tickets cannot be reassigned.');
  if (ticket.assignedAgent && ticket.assignedAgent !== actor.fullName && actor.role !== 'admin') {
    return deny(`This ticket is assigned to ${ticket.assignedAgent}. Only they or an administrator can reassign it.`);
  }
  return ALLOWED;
}

export function canChangeStatus(ticket: Ticket, actor: Actor): RuleResult {
  if (!isStaff(actor.role)) return deny('Only IT Support can change a ticket status.');
  if (ticket.status === 'closed') return deny('Closed tickets cannot be changed.');
  if (!ticket.assignedAgent) return deny('Assign this ticket to an agent before changing its status.');
  if (ticket.assignedAgent !== actor.fullName && actor.role !== 'admin') {
    return deny(`Only ${ticket.assignedAgent} can change the status of this ticket.`);
  }
  return ALLOWED;
}