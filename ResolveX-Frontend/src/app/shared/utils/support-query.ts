import { StatusCount } from '../../models/dashboard.model';
import {
  SupportAgent, SupportDashboard, SupportQuery, SupportRow, SupportScope, SupportSortField, SupportStats, SupportTicketDetail,
} from '../../models/support.model';
import { TicketComment, TicketHistoryEntry } from '../../models/ticket-activity.model';
import { Page } from '../../models/ticket-query.model';
import { STATUS_GROUPS, Ticket, TICKET_PRIORITIES, TICKET_STATUSES, TicketCategory } from '../../models/ticket.model';
import { isFinished } from './ticket-rules';
import { SlaTargets } from '../../models/settings.model';
import { SLA_TARGET_HOURS, slaFor } from './sla';

type Directory = ReadonlyMap<number, string>; // user id -> full name

const numeric = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true });

export function toSupportRow(
  ticket: Ticket, categories: TicketCategory[], directory: Directory, now: number, targets: SlaTargets = SLA_TARGET_HOURS,
): SupportRow {
  return {
    ticket,
    categoryName: categories.find((c) => c.id === ticket.categoryId)?.name ?? 'Other',
    requesterName: ticket.requesterName ?? directory.get(ticket.requesterId) ?? 'Unknown',
    sla: slaFor(ticket, now, targets),
  };
}

// IT Support only sees tickets whose category belongs to the IT team.
export function toSupportRows(
  tickets: Ticket[], categories: TicketCategory[], directory: Directory, now: number, targets: SlaTargets = SLA_TARGET_HOURS,
): SupportRow[] {
  const itCategories = new Set(categories.filter((c) => c.team === 'it').map((c) => c.id));
  return tickets
    .filter((t) => itCategories.has(t.categoryId))
    .map((t) => toSupportRow(t, categories, directory, now, targets));
}

// Each page opens with a sensible sort: most urgent SLA first, or newest first.
export function defaultSupportSort(scope: SupportScope): { field: SupportSortField; direction: 'asc' | 'desc' } {
  return scope === 'history' ? { field: 'updatedAt', direction: 'desc' } : { field: 'sla', direction: 'asc' };
}

function inScope(row: SupportRow, scope: SupportScope, agentName: string): boolean {
  const { ticket } = row;
  switch (scope) {
    case 'queue':
      return !isFinished(ticket) && ticket.assignedAgent === null;
    case 'assigned':
      return !isFinished(ticket) && ticket.assignedAgent === agentName;
    case 'history':
      return isFinished(ticket);
  }
}

export function compareRows(a: SupportRow, b: SupportRow, field: SupportSortField): number {
  switch (field) {
    case 'id':
      return numeric(a.ticket.id, b.ticket.id);
    case 'title':
      return a.ticket.title.localeCompare(b.ticket.title);
    case 'requester':
      return a.requesterName.localeCompare(b.requesterName);
    case 'priority': // by severity, not alphabetically
      return TICKET_PRIORITIES.indexOf(a.ticket.priority) - TICKET_PRIORITIES.indexOf(b.ticket.priority);
    case 'status': // by lifecycle order
      return TICKET_STATUSES.indexOf(a.ticket.status) - TICKET_STATUSES.indexOf(b.ticket.status);
    case 'sla': // earliest deadline first when ascending
      return new Date(a.sla.dueAt).getTime() - new Date(b.sla.dueAt).getTime();
    case 'assignedAgent':
      return (a.ticket.assignedAgent ?? '').localeCompare(b.ticket.assignedAgent ?? '');
    case 'updatedAt':
      return new Date(a.ticket.updatedAt).getTime() - new Date(b.ticket.updatedAt).getTime();
  }
}

// PURE: scope, then filter, then sort, then one page. Never changes its input.
export function applySupportQuery(rows: SupportRow[], query: SupportQuery, agentName: string): Page<SupportRow> {
  const needle = query.search.trim().toLowerCase();

  const matches = rows
    .filter((row) => inScope(row, query.scope, agentName))
    .filter(({ ticket, categoryName, requesterName }) => {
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

export function buildSupportDashboard(rows: SupportRow[], agentName: string): SupportDashboard {
  const open = rows.filter((r) => !isFinished(r.ticket));
  const mine = rows.filter((r) => r.ticket.assignedAgent === agentName);
  const countIn = (list: SupportRow[], statuses: readonly string[]): number =>
    list.filter((r) => statuses.includes(r.ticket.status)).length;

  const stats: SupportStats = {
    assigned: mine.filter((r) => !isFinished(r.ticket)).length,
    pending: open.filter((r) => r.ticket.assignedAgent === null).length,
    inProgress: countIn(mine, STATUS_GROUPS.inProgress),
    resolved: countIn(mine, STATUS_GROUPS.resolved),
    critical: open.filter((r) => r.ticket.priority === 'critical').length,
    slaApproaching: open.filter((r) => r.sla.state === 'at-risk').length,
    slaBreached: open.filter((r) => r.sla.state === 'breached').length,
  };

  const myStatusCounts: StatusCount[] = TICKET_STATUSES.map((status) => {
    const count = mine.filter((r) => r.ticket.status === status).length;
    return { status, count, percent: mine.length === 0 ? 0 : Math.round((count / mine.length) * 100) };
  });

  // Urgency: overdue first, then at risk, then critical. Earliest deadline wins ties.
  const urgency = (r: SupportRow): number => (r.sla.state === 'breached' ? 0 : r.sla.state === 'at-risk' ? 1 : 2);
  const attention = open
    .filter((r) => r.sla.state === 'breached' || r.sla.state === 'at-risk' || r.ticket.priority === 'critical')
    .sort((a, b) => urgency(a) - urgency(b) || new Date(a.sla.dueAt).getTime() - new Date(b.sla.dueAt).getTime())
    .slice(0, 5);

  return { stats, myStatusCounts, attention };
}

export function buildSupportTicketDetail(
  ticket: Ticket,
  categories: TicketCategory[],
  comments: TicketComment[],
  history: TicketHistoryEntry[],
  agents: SupportAgent[],
  directory: Directory,
  now: number,
): SupportTicketDetail {
  return {
    row: toSupportRow(ticket, categories, directory, now),
    categoryIcon: categories.find((c) => c.id === ticket.categoryId)?.icon ?? 'bi-tag',
    comments,
    history,
    agents,
  };
}