import { Ticket } from '../../models/ticket.model';

export const REOPEN_WINDOW_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface RuleResult {
  allowed: boolean;
  reason: string; // shown to the user when not allowed
}

export const isFinished = (ticket: Ticket): boolean =>
  ticket.status === 'resolved' || ticket.status === 'closed';

// `now` is a DEFAULT PARAMETER (ES6): production code omits it, while tests
// pass a fixed time, so the rule can be checked without waiting a week.
export function canReopen(ticket: Ticket, userId: number, now: number = Date.now()): RuleResult {
  if (ticket.requesterId !== userId) {
    return { allowed: false, reason: 'Only the person who raised a ticket can reopen it.' };
  }
  if (ticket.approval?.state === 'rejected') {
    return { allowed: false, reason: 'A rejected request cannot be reopened. Please raise a new request.' };
  }
  if (!isFinished(ticket)) {
    return { allowed: false, reason: 'Only resolved or closed tickets can be reopened.' };
  }
  const ageDays = (now - new Date(ticket.updatedAt).getTime()) / DAY_MS;
  if (ageDays > REOPEN_WINDOW_DAYS) {
    return { allowed: false, reason: `The ${REOPEN_WINDOW_DAYS}-day reopen window has passed. Please raise a new ticket.` };
  }
  return { allowed: true, reason: '' };
}

export function canGiveFeedback(ticket: Ticket, userId: number): RuleResult {
  if (ticket.requesterId !== userId) {
    return { allowed: false, reason: 'Only the requester can rate a ticket.' };
  }
  if (ticket.approval?.state === 'rejected') {
    return { allowed: false, reason: 'Rejected requests cannot be rated.' };
  }
  if (!isFinished(ticket)) {
    return { allowed: false, reason: 'You can rate a ticket once it is resolved.' };
  }
  if (ticket.feedback) {
    return { allowed: false, reason: 'You have already rated this ticket.' };
  }
  return { allowed: true, reason: '' };
}

// Comments are closed on closed tickets (reopen first).
export const canComment = (ticket: Ticket): boolean => ticket.status !== 'closed';