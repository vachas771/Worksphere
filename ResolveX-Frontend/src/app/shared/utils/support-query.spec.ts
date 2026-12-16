import { MOCK_SUPPORT_TICKETS } from '../../mock-data/mock-support-tickets';
import { MOCK_TICKET_CATEGORIES } from '../../mock-data/mock-ticket-categories';
import { MOCK_TICKETS } from '../../mock-data/mock-tickets';
import { MOCK_USERS } from '../../mock-data/mock-users';
import { SupportQuery, SupportScope } from '../../models/support.model';
import {
  applySupportQuery, buildSupportDashboard, defaultSupportSort, toSupportRow, toSupportRows,
} from './support-query';

describe('support query functions', () => {
  const directory = new Map(MOCK_USERS.map((u) => [u.id, u.fullName]));
  const rows = toSupportRows([...MOCK_TICKETS, ...MOCK_SUPPORT_TICKETS], MOCK_TICKET_CATEGORIES, directory, Date.now());

  const run = (scope: SupportScope, change: Partial<SupportQuery> = {}, agent = 'Priya Nair') => {
    const sort = defaultSupportSort(scope);
    return applySupportQuery(
      rows,
      { scope, search: '', status: 'all', priority: 'all', sortField: sort.field, sortDirection: sort.direction, page: 1, pageSize: 50, ...change },
      agent,
    );
  };
  const ids = (scope: SupportScope, change: Partial<SupportQuery> = {}) => run(scope, change).items.map((r) => r.ticket.id);

  it('keeps only IT tickets', () => {
    expect(rows.length).toBe(19);
    const all = rows.map((r) => r.ticket.id);
    expect(all).not.toContain('TKT-1019'); // employee ID card (HR)
    expect(all).not.toContain('TKT-1040'); // office AC (Administration)
  });

  it('looks requester names up, falling back to "Unknown"', () => {
    expect(rows.find((r) => r.ticket.id === 'TKT-1046')?.requesterName).toBe('Aarav Sharma'); // directory
    expect(rows.find((r) => r.ticket.id === 'TKT-1043')?.requesterName).toBe('Kavya Iyer'); // on the ticket
    const stranger = { ...MOCK_TICKETS[0], requesterId: 999, requesterName: undefined };
    expect(toSupportRow(stranger, MOCK_TICKET_CATEGORIES, directory, Date.now()).requesterName).toBe('Unknown');
  });

  describe('scopes', () => {
    it('queue: unassigned open tickets, most urgent deadline first', () => {
      expect(ids('queue')).toEqual(['TKT-1041', 'TKT-1039', 'TKT-1043', 'TKT-1037', 'TKT-1045', 'TKT-1046']);
    });

    it('assigned: only the agent\'s open tickets, most overdue first', () => {
      expect(ids('assigned')).toEqual([
        'TKT-1003', 'TKT-1027', 'TKT-1038', 'TKT-1042', 'TKT-1030', 'TKT-1034', 'TKT-1033', 'TKT-1044',
      ]);
    });

    it('assigned: a different agent sees different tickets', () => {
      expect(run('assigned', {}, 'Arjun Kapoor').items.map((r) => r.ticket.id)).toEqual(['TKT-1036']);
    });

    it('history: finished tickets, newest update first', () => {
      expect(ids('history')).toEqual(['TKT-1032', 'TKT-1035', 'TKT-1031', 'TKT-1012']);
    });
  });

  describe('filters and sorting', () => {
    it('filters by priority', () => {
      expect(ids('queue', { priority: 'critical' })).toEqual(['TKT-1041', 'TKT-1043']);
    });

    it('filters by status', () => {
      expect(ids('queue', { status: 'pending-assignment' })).toEqual(['TKT-1043', 'TKT-1037', 'TKT-1045']);
    });

    it('searches requester names, ignoring case', () => {
      expect(ids('queue', { search: 'KAVYA' })).toEqual(['TKT-1043']);
    });

    it('sorts priority by severity, highest first when descending', () => {
      expect(ids('queue', { sortField: 'priority', sortDirection: 'desc' }).slice(0, 2)).toEqual(['TKT-1043', 'TKT-1041']);
    });

    it('paginates and reports the total across pages', () => {
      const page = run('queue', { pageSize: 4, page: 2 });
      expect(page.items.length).toBe(2);
      expect(page.total).toBe(6);
      expect(page.totalPages).toBe(2);
    });

    it('does not reorder the rows it was given', () => {
      const before = rows.map((r) => r.ticket.id);
      run('queue', { sortField: 'title', sortDirection: 'desc' });
      expect(rows.map((r) => r.ticket.id)).toEqual(before);
    });
  });

  describe('buildSupportDashboard', () => {
    const dashboard = buildSupportDashboard(rows, 'Priya Nair');

    it('counts the personal and team-wide numbers', () => {
      expect(dashboard.stats).toEqual({
        assigned: 8, pending: 6, inProgress: 4, resolved: 3, critical: 3, slaApproaching: 3, slaBreached: 3,
      });
    });

    it('breaks the agent\'s own tickets down by status', () => {
      const count = (status: string) => dashboard.myStatusCounts.find((c) => c.status === status)?.count;
      expect(dashboard.myStatusCounts.reduce((sum, c) => sum + c.count, 0)).toBe(11);
      expect(count('assigned')).toBe(3);
      expect(count('in-progress')).toBe(3);
      expect(count('on-hold')).toBe(1);
    });

    it('lists the five most urgent tickets: overdue first, then at risk', () => {
      expect(dashboard.attention.map((r) => r.ticket.id)).toEqual([
        'TKT-1003', 'TKT-1027', 'TKT-1038', 'TKT-1041', 'TKT-1039',
      ]);
    });
  });
});