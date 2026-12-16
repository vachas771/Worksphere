import { Page, TicketPage, TicketQuery, TicketRow, TicketSortField } from '../../models/ticket-query.model';
import { Ticket, TICKET_PRIORITIES, TICKET_STATUSES, TicketCategory } from '../../models/ticket.model';

// Compares two rows on ONE field. A `switch` over a union type is checked for
// completeness: if you add a field to TicketSortField and forget it here,
// TypeScript refuses to compile.
function compareRows(a: TicketRow, b: TicketRow, field: TicketSortField): number {
  switch (field) {
    case 'id':
      return a.ticket.id.localeCompare(b.ticket.id, undefined, { numeric: true });
    case 'title':
      return a.ticket.title.localeCompare(b.ticket.title);
    case 'category':
      return a.categoryName.localeCompare(b.categoryName);
    case 'priority': // by severity, not alphabetically
      return TICKET_PRIORITIES.indexOf(a.ticket.priority) - TICKET_PRIORITIES.indexOf(b.ticket.priority);
    case 'status': // by lifecycle order, not alphabetically
      return TICKET_STATUSES.indexOf(a.ticket.status) - TICKET_STATUSES.indexOf(b.ticket.status);
    case 'assignedAgent':
      return (a.ticket.assignedAgent ?? '').localeCompare(b.ticket.assignedAgent ?? '');
    case 'createdAt':
      return new Date(a.ticket.createdAt).getTime() - new Date(b.ticket.createdAt).getTime();
  }
}

// PURE: filter, then sort, then slice one page. Never changes its inputs.
export function applyTicketQuery(
  tickets: Ticket[],
  categories: TicketCategory[],
  query: TicketQuery,
): TicketPage {
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const needle = query.search.trim().toLowerCase();

  // map() and filter() each create a NEW array, so the sort below is safe.
  const rows: TicketRow[] = tickets
    .map((ticket) => ({ ticket, categoryName: categoryNames.get(ticket.categoryId) ?? 'Other' }))
    .filter(({ ticket, categoryName }) => {
      if (query.status !== 'all' && ticket.status !== query.status) return false;
      if (query.priority !== 'all' && ticket.priority !== query.priority) return false;
      if (!needle) return true;
      return [ticket.id, ticket.title, categoryName, ticket.assignedAgent ?? ''].some((text) =>
        text.toLowerCase().includes(needle),
      );
    });

  const direction = query.sortDirection === 'asc' ? 1 : -1;
  // `||` falls through to the tie-breaker when the first comparison returns 0,
  // so rows that tie always keep a stable, predictable order.
  rows.sort(
    (a, b) =>
      direction * compareRows(a, b, query.sortField) ||
      b.ticket.id.localeCompare(a.ticket.id, undefined, { numeric: true }),
  );

  const total = rows.length;
  const pageSize = Math.max(1, query.pageSize);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, query.page), totalPages); // clamp into range
  const items = rows.slice((page - 1) * pageSize, page * pageSize);

  const result: Page<TicketRow> = { items, total, page, pageSize, totalPages };
  return result;
}