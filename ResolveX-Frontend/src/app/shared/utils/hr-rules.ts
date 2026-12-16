import { Ticket, TicketStatus } from '../../models/ticket.model';
import { Actor, STATUS_TRANSITIONS } from './staff-rules';
import { isFinished, RuleResult } from './ticket-rules';

const ALLOWED: RuleResult = { allowed: true, reason: '' };
const deny = (reason: string): RuleResult => ({ allowed: false, reason });

// Actor['role'] is an INDEXED ACCESS TYPE: "whatever type the role field has".
export const isHrStaff = (role: Actor['role']): boolean => role === 'hr' || role === 'admin';

export const isApprovalPending = (ticket: Ticket): boolean => ticket.approval?.state === 'pending';

// Work cannot start (or finish) until the request is approved.
export const APPROVAL_GATED_STATUSES: TicketStatus[] = ['in-progress', 'resolved'];

export function canAssignHr(ticket: Ticket, actor: Actor): RuleResult {
  if (!isHrStaff(actor.role)) return deny('Only HR and Administration can assign requests.');
  if (isFinished(ticket)) return deny('Resolved and closed requests cannot be reassigned.');
  if (ticket.assignedAgent && ticket.assignedAgent !== actor.fullName && actor.role !== 'admin') {
    return deny(`This request is assigned to ${ticket.assignedAgent}. Only they or an administrator can reassign it.`);
  }
  return ALLOWED;
}

export function canChangeStatusHr(ticket: Ticket, actor: Actor): RuleResult {
  if (!isHrStaff(actor.role)) return deny('Only HR and Administration can change a request status.');
  if (ticket.status === 'closed') return deny('Closed requests cannot be changed.');
  if (!ticket.assignedAgent) return deny('Assign this request to an agent before changing its status.');
  if (ticket.assignedAgent !== actor.fullName && actor.role !== 'admin') {
    return deny(`Only ${ticket.assignedAgent} can change the status of this request.`);
  }
  return ALLOWED;
}

// The IT lifecycle, minus the statuses that need an approval first.
export function allowedNextStatusesHr(ticket: Ticket): TicketStatus[] {
  const next = STATUS_TRANSITIONS[ticket.status];
  return isApprovalPending(ticket) ? next.filter((s) => !APPROVAL_GATED_STATUSES.includes(s)) : next;
}

export function canDecideApproval(ticket: Ticket, actor: Actor): RuleResult {
  if (!isHrStaff(actor.role)) return deny('Only HR can approve or reject requests.');
  if (!ticket.approval) return deny('This request does not need approval.');
  if (ticket.approval.state !== 'pending') return deny(`This request was already ${ticket.approval.state}.`);
  if (isFinished(ticket)) return deny('Finished requests cannot be decided.');
  return ALLOWED;
}