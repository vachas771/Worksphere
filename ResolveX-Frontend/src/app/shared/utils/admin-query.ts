import {
  AdminDashboard, AdminRow, AdminStats, AdminTicketQuery, RoleCount, Team, TEAM_LABELS, TeamLoad,
} from '../../models/admin.model';
import { Page } from '../../models/ticket-query.model';
import { Ticket, TicketCategory } from '../../models/ticket.model';
import { isUserActive, User, USER_ROLES } from '../../models/user.model';
import { isApprovalPending } from './hr-rules';
import { compareRows, toSupportRow } from './support-query';
import { isFinished } from './ticket-rules';
import { SlaTargets } from '../../models/settings.model';
import { SLA_TARGET_HOURS } from './sla';

type Directory = ReadonlyMap<number, string>; // user id -> full name

const numeric = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true });
const TEAMS: Team[] = ['it', 'hr'];

// Every ticket, tagged with the team that handles it (decided by its category).
export function toAdminRows(
  tickets: Ticket[], categories: TicketCategory[], directory: Directory, now: number, targets: SlaTargets = SLA_TARGET_HOURS,): AdminRow[] {
  return tickets.map((ticket) => ({
    ...toSupportRow(ticket, categories, directory, now, targets),
    team: categories.find((c) => c.id === ticket.categoryId)?.team ?? 'it',
  }));
}

// Which workspace can act on this ticket?
export const workspaceLink = (row: AdminRow): string[] =>
  row.team === 'it' ? ['/support/tickets', row.ticket.id] : ['/hr/requests', row.ticket.id];

// PURE: filter, sort, then slice one page. Never changes its input.
export function applyAdminQuery(rows: AdminRow[], query: AdminTicketQuery): Page<AdminRow> {
  const needle = query.search.trim().toLowerCase();

  const matches = rows.filter((row) => {
    const { ticket, categoryName, requesterName } = row;
    if (query.team !== 'all' && row.team !== query.team) return false;
    if (query.status !== 'all' && ticket.status !== query.status) return false;
    if (query.priority !== 'all' && ticket.priority !== query.priority) return false;
    if (!needle) return true;
    return [ticket.id, ticket.title, categoryName, requesterName, ticket.assignedAgent ?? ''].some((text) =>
      text.toLowerCase().includes(needle),
    );
  });

  const direction = query.sortDirection === 'asc' ? 1 : -1;
  matches.sort((a, b) => direction * compareRows(a, b, query.sortField) || numeric(b.ticket.id, a.ticket.id));

  const total = matches.length;
  const pageSize = Math.max(1, query.pageSize);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, query.page), totalPages);

  return { items: matches.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, totalPages };
}

export function buildAdminDashboard(rows: AdminRow[], users: User[]): AdminDashboard {
  const open = rows.filter((r) => !isFinished(r.ticket));

  const stats: AdminStats = {
    activeUsers: users.filter(isUserActive).length,
    totalUsers: users.length,
    totalTickets: rows.length,
    openTickets: open.length,
    unassigned: open.filter((r) => r.ticket.assignedAgent === null).length,
    critical: open.filter((r) => r.ticket.priority === 'critical').length,
    slaBreached: open.filter((r) => r.sla.state === 'breached').length,
    slaAtRisk: open.filter((r) => r.sla.state === 'at-risk').length,
    pendingApprovals: open.filter((r) => isApprovalPending(r.ticket)).length,
  };

  const teams: TeamLoad[] = TEAMS.map((team) => {
    const mine = rows.filter((r) => r.team === team);
    const mineOpen = mine.filter((r) => !isFinished(r.ticket));
    return {
      team,
      open: mineOpen.length,
      total: mine.length,
      breached: mineOpen.filter((r) => r.sla.state === 'breached').length,
      openPercent: mine.length === 0 ? 0 : Math.round((mineOpen.length / mine.length) * 100),
    };
  });

  const roles: RoleCount[] = USER_ROLES.map((role) => ({
    role,
    count: users.filter((u) => u.role === role && isUserActive(u)).length,
  }));

  // Urgency: overdue first, then at risk, then everything else that is critical.
  // The earliest deadline wins a tie.
  const urgency = (r: AdminRow): number => (r.sla.state === 'breached' ? 0 : r.sla.state === 'at-risk' ? 1 : 2);
  const attention = open
    .filter((r) => r.sla.state === 'breached' || r.sla.state === 'at-risk' || r.ticket.priority === 'critical')
    .sort((a, b) => urgency(a) - urgency(b) || new Date(a.sla.dueAt).getTime() - new Date(b.sla.dueAt).getTime())
    .slice(0, 5);

  return { stats, teams, roles, attention };
}

export { TEAM_LABELS };