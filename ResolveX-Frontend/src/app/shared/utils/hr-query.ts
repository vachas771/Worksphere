import { HrDashboard, HrQuery, HrScope, HrStats, HrTicketDetail, HrTypeCount } from '../../models/hr.model';
import { SupportAgent, SupportRow, SupportSortField } from '../../models/support.model';
import { TicketComment, TicketHistoryEntry } from '../../models/ticket-activity.model';
import { Page, SortDirection } from '../../models/ticket-query.model';
import { Ticket, TicketCategory } from '../../models/ticket.model';
import { isApprovalPending } from './hr-rules';
import { compareRows, toSupportRow } from './support-query';
import { isFinished } from './ticket-rules';
import { SlaTargets } from '../../models/settings.model';
import { SLA_TARGET_HOURS } from './sla';

type Directory = ReadonlyMap<number, string>; // user id -> full name

const numeric = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true });
const byDeadline = (a: SupportRow, b: SupportRow): number =>
  new Date(a.sla.dueAt).getTime() - new Date(b.sla.dueAt).getTime();

// HR only sees tickets whose category belongs to the HR team.
export function toHrRows(
  tickets: Ticket[], categories: TicketCategory[], directory: Directory, now: number, targets: SlaTargets = SLA_TARGET_HOURS,): SupportRow[] {
  const hrCategories = new Set(categories.filter((c) => c.team === 'hr').map((c) => c.id));
  return tickets
    .filter((t) => hrCategories.has(t.categoryId))
    .map((t) => toSupportRow(t, categories, directory, now, targets));
}

export function defaultHrSort(scope: HrScope): { field: SupportSortField; direction: SortDirection } {
  return scope === 'completed' ? { field: 'updatedAt', direction: 'desc' } : { field: 'sla', direction: 'asc' };
}

function inScope(row: SupportRow, scope: HrScope): boolean {
  const { ticket } = row;
  switch (scope) {
    case 'new':
      return !isFinished(ticket) && ticket.assignedAgent === null;
    case 'approvals':
      return !isFinished(ticket) && isApprovalPending(ticket);
    case 'active':
      return !isFinished(ticket) && ticket.assignedAgent !== null;
    case 'completed':
      return isFinished(ticket);
  }
}

// PURE: scope, then filter, then sort, then one page. Never changes its input.
export function applyHrQuery(rows: SupportRow[], query: HrQuery): Page<SupportRow> {
  const needle = query.search.trim().toLowerCase();

  const matches = rows
    .filter((row) => inScope(row, query.scope))
    .filter(({ ticket, categoryName, requesterName }) => {
      if (query.status !== 'all' && ticket.status !== query.status) return false;
      if (query.priority !== 'all' && ticket.priority !== query.priority) return false;
      if (query.categoryId !== 'all' && ticket.categoryId !== query.categoryId) return false;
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

export function buildHrDashboard(rows: SupportRow[], categories: TicketCategory[]): HrDashboard {
  const open = rows.filter((r) => !isFinished(r.ticket));

  const stats: HrStats = {
    newRequests: open.filter((r) => r.ticket.assignedAgent === null).length,
    pendingApprovals: open.filter((r) => isApprovalPending(r.ticket)).length,
    inProgress: open.filter((r) => r.ticket.assignedAgent !== null).length,
    completed: rows.length - open.length,
    rejected: rows.filter((r) => r.ticket.approval?.state === 'rejected').length,
  };

  const byType: HrTypeCount[] = categories
    .filter((c) => c.team === 'hr')
    .map((c) => {
      const mine = rows.filter((r) => r.ticket.categoryId === c.id);
      return { categoryId: c.id, name: c.name, icon: c.icon, open: mine.filter((r) => !isFinished(r.ticket)).length, total: mine.length };
    });

  const awaiting = open.filter((r) => isApprovalPending(r.ticket)).sort(byDeadline).slice(0, 5);

  return { stats, byType, awaiting };
}

export function buildHrTicketDetail(
  ticket: Ticket,
  categories: TicketCategory[],
  comments: TicketComment[],
  history: TicketHistoryEntry[],
  agents: SupportAgent[],
  directory: Directory,
  now: number,
  targets: SlaTargets = SLA_TARGET_HOURS
): HrTicketDetail {
  return {
    row: toSupportRow(ticket, categories, directory, now, targets),
    categoryIcon: categories.find((c) => c.id === ticket.categoryId)?.icon ?? 'bi-tag',
    comments,
    history,
    agents,
  };
}