import { TicketPriority } from './ticket.model';

// Hours allowed to resolve a ticket, per priority.
export type SlaTargets = Record<TicketPriority, number>;

// Most urgent first. This is also the order the targets must increase in.
export const SLA_PRIORITY_ORDER: TicketPriority[] = ['critical', 'high', 'medium', 'low'];

export const DEFAULT_SLA_TARGETS: SlaTargets = { critical: 4, high: 8, medium: 24, low: 72 };

export const SLA_MIN_HOURS = 1;
export const SLA_MAX_HOURS = 720; // 30 days