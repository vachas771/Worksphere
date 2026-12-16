import { StatusCount } from './dashboard.model';
import { TicketComment, TicketHistoryEntry } from './ticket-activity.model';
import { Ticket, TicketPriority, TicketStatus } from './ticket.model';

export interface SupportAgent {
  id: number | string;
  fullName: string;
}

// 'paused' = on hold, 'met'/'missed' = finished tickets.
export type SlaState = 'ok' | 'at-risk' | 'breached' | 'paused' | 'met' | 'missed';

export interface SlaInfo {
  state: SlaState;
  targetHours: number;
  elapsedHours: number;
  remainingHours: number; // negative once breached
  dueAt: string; // ISO
  percentUsed: number; // 0-100
}

// One ticket plus everything a support list needs to show it.
export interface SupportRow {
  ticket: Ticket;
  categoryName: string;
  requesterName: string;
  sla: SlaInfo;
}

export type SupportScope = 'queue' | 'assigned' | 'history';

export type SupportSortField =
  | 'id' | 'title' | 'requester' | 'priority' | 'status' | 'sla' | 'assignedAgent' | 'updatedAt';

export interface SupportQuery {
  scope: SupportScope;
  search: string;
  status: TicketStatus | 'all';
  priority: TicketPriority | 'all';
  sortField: SupportSortField;
  sortDirection: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export interface SupportStats {
  assigned: number; // open tickets assigned to the agent
  pending: number; // unassigned open tickets (the queue), team-wide
  inProgress: number; // the agent's in-progress and on-hold tickets
  resolved: number; // the agent's resolved and closed tickets
  critical: number; // open critical tickets, team-wide
  slaApproaching: number; // open tickets at risk, team-wide
  slaBreached: number; // open tickets already overdue, team-wide
}

export interface SupportDashboard {
  stats: SupportStats;
  myStatusCounts: StatusCount[];
  attention: SupportRow[]; // most urgent open tickets
}

export interface SupportTicketDetail {
  row: SupportRow;
  categoryIcon: string;
  comments: TicketComment[]; // includes internal notes
  history: TicketHistoryEntry[];
  agents: SupportAgent[];
}