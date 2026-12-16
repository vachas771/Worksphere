import { SupportRow, SupportSortField } from './support.model';
import { SortDirection } from './ticket-query.model';
import { TicketCategory, TicketPriority, TicketStatus } from './ticket.model';
import { Department, UserRole } from './user.model';

export type Team = 'it' | 'hr';
export const TEAM_LABELS: Record<Team, string> = { it: 'IT Support', hr: 'HR and Administration' };

// `extends` copies every field of SupportRow and adds one more.
export interface AdminRow extends SupportRow {
  team: Team;
}

export type AdminTeamFilter = Team | 'all';

export interface AdminTicketQuery {
  search: string;
  team: AdminTeamFilter;
  status: TicketStatus | 'all';
  priority: TicketPriority | 'all';
  sortField: SupportSortField;
  sortDirection: SortDirection;
  page: number;
  pageSize: number;
}

export const DEFAULT_ADMIN_QUERY: AdminTicketQuery = {
  search: '', team: 'all', status: 'all', priority: 'all',
  sortField: 'updatedAt', sortDirection: 'desc', page: 1, pageSize: 5,
};

export interface AdminStats {
  activeUsers: number;
  totalUsers: number;
  totalTickets: number;
  openTickets: number;
  unassigned: number; // open and without an agent
  critical: number; // open critical tickets
  slaBreached: number;
  slaAtRisk: number;
  pendingApprovals: number;
}

export interface TeamLoad {
  team: Team;
  open: number;
  total: number;
  breached: number;
  openPercent: number; // 0-100
}

export interface RoleCount {
  role: UserRole;
  count: number; // active users only
}

export interface AdminDashboard {
  stats: AdminStats;
  teams: TeamLoad[];
  roles: RoleCount[];
  attention: AdminRow[]; // most urgent open tickets, across both teams
}

// ----- Users -----
export type UserSortField = 'fullName' | 'role' | 'department' | 'status';
export type UserStatusFilter = 'all' | 'active' | 'inactive';

export interface UserQuery {
  search: string;
  role: UserRole | 'all';
  status: UserStatusFilter;
  sortField: UserSortField;
  sortDirection: SortDirection;
  page: number;
  pageSize: number;
}

export const DEFAULT_USER_QUERY: UserQuery = {
  search: '', role: 'all', status: 'all', sortField: 'fullName', sortDirection: 'asc', page: 1, pageSize: 5,
};

// What the add/edit user form sends.
export interface UserInput {
  fullName: string;
  email: string;
  role: UserRole;
  departmentId: number;
}
// ----- Departments -----
export const MAX_NOTIFICATION_EMAILS = 5;

// `extends` copies every field of Department and adds two counts.
export interface DepartmentRow extends Department {
  userCount: number; // active users
  categoryCount: number; // active categories handled by this department
}

export interface DepartmentInput {
  name: string;
  notificationEmails: string[];
}

// ----- Categories -----
export interface CategoryRow extends TicketCategory {
  ticketCount: number; // every ticket ever raised in this category
}

export interface CategoryInput {
  name: string;
  icon: string;
  team: Team;
  department: string;
  requiresApproval: boolean;
}

export const CATEGORY_ICONS: { value: string; label: string }[] = [
  { value: 'bi-laptop', label: 'Laptop' },
  { value: 'bi-envelope', label: 'Email' },
  { value: 'bi-wifi', label: 'Network' },
  { value: 'bi-download', label: 'Software' },
  { value: 'bi-printer', label: 'Printer' },
  { value: 'bi-key', label: 'Access' },
  { value: 'bi-person-badge', label: 'ID card' },
  { value: 'bi-tools', label: 'Tools' },
  { value: 'bi-box-seam', label: 'Furniture' },
  { value: 'bi-lightning-charge', label: 'Power' },
  { value: 'bi-phone', label: 'Phone' },
  { value: 'bi-shield-lock', label: 'Security' },
  { value: 'bi-tag', label: 'General' },
];