import { Ticket, TicketStatus } from './ticket.model';

export interface DashboardStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
}

export interface StatusCount {
  status: TicketStatus;
  count: number;
  percent: number; // 0-100, of all the user's tickets
}

export interface RecentTicketRow {
  ticket: Ticket;
  categoryName: string; // joined in from the categories list
}

// The "view model": exactly what the dashboard template needs, nothing more.
export interface EmployeeDashboard {
  stats: DashboardStats;
  statusCounts: StatusCount[];
  recent: RecentTicketRow[];
}