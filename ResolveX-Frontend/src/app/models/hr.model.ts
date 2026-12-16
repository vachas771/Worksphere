import { SupportAgent, SupportRow, SupportSortField } from './support.model';
import { TicketComment, TicketHistoryEntry } from './ticket-activity.model';
import { SortDirection } from './ticket-query.model';
import { TicketPriority, TicketStatus } from './ticket.model';

export type HrScope = 'new' | 'approvals' | 'active' | 'completed';
export const HR_SCOPES: HrScope[] = ['new', 'approvals', 'active', 'completed'];

export type ApprovalDecision = 'approved' | 'rejected';

export interface HrQuery {
  scope: HrScope;
  search: string;
  status: TicketStatus | 'all';
  priority: TicketPriority | 'all';
  categoryId: number | 'all';
  sortField: SupportSortField;
  sortDirection: SortDirection;
  page: number;
  pageSize: number;
}

export interface HrStats {
  newRequests: number; // open, unassigned
  pendingApprovals: number; // open, approval pending
  inProgress: number; // open, assigned (including on hold)
  completed: number; // resolved or closed (rejected included)
  rejected: number; // how many of the completed ones were rejected
}

export interface HrTypeCount {
  categoryId: number;
  name: string;
  icon: string;
  open: number;
  total: number;
}

export interface HrDashboard {
  stats: HrStats;
  byType: HrTypeCount[];
  awaiting: SupportRow[]; // pending approvals, earliest deadline first
}

export interface HrTicketDetail {
  row: SupportRow;
  categoryIcon: string;
  comments: TicketComment[]; // includes internal notes
  history: TicketHistoryEntry[];
  agents: SupportAgent[];
}