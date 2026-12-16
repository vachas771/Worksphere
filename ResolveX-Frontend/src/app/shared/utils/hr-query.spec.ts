import { MOCK_HR_TICKETS } from '../../mock-data/mock-hr-tickets';
import { MOCK_SUPPORT_TICKETS } from '../../mock-data/mock-support-tickets';
import { MOCK_TICKET_CATEGORIES } from '../../mock-data/mock-ticket-categories';
import { MOCK_TICKETS } from '../../mock-data/mock-tickets';
import { MOCK_USERS } from '../../mock-data/mock-users';
import { HrQuery, HrScope } from '../../models/hr.model';
import { applyHrQuery, buildHrDashboard, defaultHrSort, toHrRows } from './hr-query';

describe('HR query functions', () => {
  const directory = new Map(MOCK_USERS.map((u) => [u.id, u.fullName]));
  const all = [...MOCK_TICKETS, ...MOCK_SUPPORT_TICKETS, ...MOCK_HR_TICKETS];
  const rows = toHrRows(all, MOCK_TICKET_CATEGORIES, directory, Date.now());

  const run = (scope: HrScope, change: Partial<HrQuery> = {}) => {
    const sort = defaultHrSort(scope);
    return applyHrQuery(rows, {
      scope, search: '', status: 'all', priority: 'all', categoryId: 'all',
      sortField: sort.field, sortDirection: sort.direction, page: 1, pageSize: 50, ...change,
    });
  };
  const ids = (scope: HrScope, change: Partial<HrQuery> = {}) => run(scope, change).items.map((r) => r.ticket.id);

  it('keeps only HR-team tickets', () => {
    expect(rows.length).toBe(12);
    const found = rows.map((r) => r.ticket.id);
    expect(found).not.toContain('TKT-1042'); // IT
    expect(found).toContain('TKT-1019'); // employee ID card
  });

  it('looks requester names up from the directory when the ticket has none', () => {
    expect(rows.find((r) => r.ticket.id === 'TKT-1022')?.requesterName).toBe('Neha Verma');
    expect(rows.find((r) => r.ticket.id === 'TKT-1029')?.requesterName).toBe('Kavya Iyer');
  });

  describe('scopes', () => {
    it('new: open and unassigned, closest deadline first', () => {
      expect(ids('new')).toEqual(['TKT-1028', 'TKT-1029', 'TKT-1040']);
    });

    it('approvals: open requests waiting for a decision', () => {
      expect(ids('approvals')).toEqual(['TKT-1028', 'TKT-1024', 'TKT-1029']);
    });

    it('active: open and assigned, most overdue first', () => {
      expect(ids('active')).toEqual(['TKT-1019', 'TKT-1026', 'TKT-1025', 'TKT-1024', 'TKT-1023']);
    });

    it('completed: resolved or closed, newest update first', () => {
      expect(ids('completed')).toEqual(['TKT-1020', 'TKT-1021', 'TKT-1022', 'TKT-1008']);
    });
  });

  describe('filters and paging', () => {
    it('filters by category', () => {
      expect(ids('active', { categoryId: 9 })).toEqual(['TKT-1024']);
      expect(ids('active', { categoryId: 7 })).toEqual(['TKT-1019', 'TKT-1023']);
    });

    it('filters by priority and status', () => {
      expect(ids('active', { priority: 'critical' })).toEqual(['TKT-1025']);
      expect(ids('new', { status: 'pending-assignment' })).toEqual(['TKT-1028']);
    });

    it('searches requester names and category names, ignoring case', () => {
      expect(ids('new', { search: 'KAVYA' })).toEqual(['TKT-1029']);
      expect(ids('approvals', { search: 'furniture' })).toEqual(['TKT-1028', 'TKT-1024']);
    });

    it('paginates and reports the total across pages', () => {
      const page = run('active', { pageSize: 2, page: 3 });
      expect(page.items.length).toBe(1);
      expect(page.total).toBe(5);
      expect(page.totalPages).toBe(3);
    });

    it('does not reorder the rows it was given', () => {
      const before = rows.map((r) => r.ticket.id);
      run('active', { sortField: 'title', sortDirection: 'desc' });
      expect(rows.map((r) => r.ticket.id)).toEqual(before);
    });
  });

  describe('buildHrDashboard', () => {
    const dashboard = buildHrDashboard(rows, MOCK_TICKET_CATEGORIES);

    it('counts the four dashboard numbers and the rejected ones', () => {
      expect(dashboard.stats).toEqual({ newRequests: 3, pendingApprovals: 3, inProgress: 5, completed: 4, rejected: 1 });
    });

    it('breaks requests down by type', () => {
      expect(dashboard.byType.map((t) => [t.name, t.open, t.total])).toEqual([
        ['Employee ID Card', 3, 4],
        ['Office Maintenance', 1, 2],
        ['Furniture', 2, 3],
        ['Electricity and AC', 2, 3],
      ]);
    });

    it('lists pending approvals, earliest deadline first', () => {
      expect(dashboard.awaiting.map((r) => r.ticket.id)).toEqual(['TKT-1028', 'TKT-1024', 'TKT-1029']);
    });
  });
});