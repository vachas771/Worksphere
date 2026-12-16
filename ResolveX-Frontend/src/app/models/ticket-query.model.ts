import { Ticket, TicketPriority, TicketStatus } from './ticket.model';

export type TicketSortField =
  | 'id'
  | 'title'
  | 'category'
  | 'priority'
  | 'status'
  | 'createdAt'
  | 'assignedAgent';

export type SortDirection = 'asc' | 'desc';

// Everything the list page can ask for. In Phase 14 this becomes query-string
// parameters such as ?status=closed&page=2.
export interface TicketQuery {
  search: string;
  status: TicketStatus | 'all';
  priority: TicketPriority | 'all';
  sortField: TicketSortField;
  sortDirection: SortDirection;
  page: number; // 1-based
  pageSize: number;
}

export const DEFAULT_TICKET_QUERY: TicketQuery = {
  search: '',
  status: 'all',
  priority: 'all',
  sortField: 'createdAt',
  sortDirection: 'desc',
  page: 1,
  pageSize: 5,
};

// A GENERIC type: Page<TicketRow> is "a page of ticket rows", and the same
// type will serve users, departments and every other list later.
export interface Page<T> {
  items: T[];
  total: number; // matches across ALL pages
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface TicketRow {
  ticket: Ticket;
  categoryName: string;
}

export type TicketPage = Page<TicketRow>;