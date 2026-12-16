import { SLA_MAX_HOURS, SLA_MIN_HOURS, SLA_PRIORITY_ORDER, SlaTargets } from '../../models/settings.model';
import { TICKET_PRIORITY_LABELS, TicketPriority } from '../../models/ticket.model';

export interface SlaOrderViolation {
  higher: TicketPriority; // the more urgent priority...
  lower: TicketPriority; // ...which must have the SHORTER target
}

// Walks the priorities from most to least urgent. Each filled-in target must be
// strictly bigger than the previous one. Blank values are skipped (the `required`
// validator reports those separately).
export function findSlaOrderViolation(targets: Partial<Record<TicketPriority, number | null>>): SlaOrderViolation | null {
  let previous: TicketPriority | null = null;
  for (const priority of SLA_PRIORITY_ORDER) {
    const hours = targets[priority];
    if (hours === null || hours === undefined) continue;
    if (previous !== null && hours <= (targets[previous] as number)) {
      return { higher: previous, lower: priority };
    }
    previous = priority;
  }
  return null;
}

// Used by the service. The form uses the same rules through its validators.
export function validateSlaTargets(targets: SlaTargets): string | null {
  for (const priority of SLA_PRIORITY_ORDER) {
    const hours = targets[priority];
    if (!Number.isInteger(hours) || hours < SLA_MIN_HOURS || hours > SLA_MAX_HOURS) {
      return `${TICKET_PRIORITY_LABELS[priority]} target must be a whole number of hours from ${SLA_MIN_HOURS} to ${SLA_MAX_HOURS}.`;
    }
  }
  const violation = findSlaOrderViolation(targets);
  return violation
    ? `${TICKET_PRIORITY_LABELS[violation.higher]} must have a shorter target than ${TICKET_PRIORITY_LABELS[violation.lower]}.`
    : null;
}