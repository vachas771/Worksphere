import { MOCK_TICKET_CATEGORIES } from '../../mock-data/mock-ticket-categories';
import { MOCK_TICKETS } from '../../mock-data/mock-tickets';
import { DEFAULT_TICKET_QUERY, TicketPage, TicketQuery } from '../../models/ticket-query.model';
import { applyTicketQuery } from './ticket-query';

describe('applyTicketQuery', () => {
  const mine = MOCK_TICKETS.filter((t) => t.requesterId === 1);

  // pageSize 50 keeps everything on one page unless a test says otherwise.
  const run = (change: Partial<TicketQuery> = {}) =>
    applyTicketQuery(mine, MOCK_TICKET_CATEGORIES, { ...DEFAULT_TICKET_QUERY, pageSize: 50, ...change });
  const ids = (page: TicketPage) => page.items.map((row) => row.ticket.id);

  it('sorts newest first by default', () => {
    expect(ids(run())).toEqual([
      'TKT-1046', 'TKT-1045', 'TKT-1042', 'TKT-1038', 'TKT-1031',
      'TKT-1027', 'TKT-1019', 'TKT-1012', 'TKT-1008', 'TKT-1003',
    ]);
  });

  it('filters by status', () => {
    expect(ids(run({ status: 'closed' }))).toEqual(['TKT-1012', 'TKT-1008']);
  });

  it('filters by priority', () => {
    expect(ids(run({ priority: 'high' }))).toEqual(['TKT-1042', 'TKT-1038']);
  });

  it('combines filters', () => {
    expect(ids(run({ status: 'in-progress', priority: 'high' }))).toEqual(['TKT-1038']);
  });

  it('searches subject and category, ignoring case', () => {
    expect(ids(run({ search: 'vpn' }))).toEqual(['TKT-1038', 'TKT-1003']); // one by title, one by category
  });

  it('searches by ticket id and by agent name', () => {
    expect(ids(run({ search: 'tkt-1019' }))).toEqual(['TKT-1019']);
    expect(run({ search: 'priya' }).total).toBe(6);
  });

  it('treats a whitespace-only search as no search', () => {
    expect(run({ search: '   ' }).total).toBe(10);
  });

  it('sorts priority by severity, not alphabetically', () => {
    expect(ids(run({ sortField: 'priority', sortDirection: 'desc' })).slice(0, 2)).toEqual(['TKT-1042', 'TKT-1038']);
  });

  it('sorts status by lifecycle order', () => {
    expect(ids(run({ sortField: 'status', sortDirection: 'asc' })).slice(0, 3)).toEqual([
      'TKT-1046', 'TKT-1045', 'TKT-1042',
    ]);
  });

  it('sorts by subject', () => {
    expect(ids(run({ sortField: 'title', sortDirection: 'asc' }))[0]).toBe('TKT-1012'); // "Access to shared..."
  });

  it('paginates and reports the total across all pages', () => {
    const second = run({ pageSize: 4, page: 3 });
    expect(second.items.length).toBe(2);
    expect(second.total).toBe(10);
    expect(second.totalPages).toBe(3);
  });

  it('clamps an out-of-range page to the last page', () => {
    expect(run({ pageSize: 4, page: 9 }).page).toBe(3);
  });

  it('joins category names', () => {
    const row = run().items.find((r) => r.ticket.id === 'TKT-1038');
    expect(row?.categoryName).toBe('VPN and Network');
  });

  it('does not change the array it was given', () => {
    const before = mine.map((t) => t.id);
    run({ sortField: 'title', sortDirection: 'asc' });
    expect(mine.map((t) => t.id)).toEqual(before);
  });
});