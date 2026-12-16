import { MOCK_HR_TICKETS } from '../../mock-data/mock-hr-tickets';
import { MOCK_SUPPORT_TICKETS } from '../../mock-data/mock-support-tickets';
import { MOCK_TICKET_CATEGORIES } from '../../mock-data/mock-ticket-categories';
import { MOCK_TICKETS } from '../../mock-data/mock-tickets';
import { MOCK_USERS } from '../../mock-data/mock-users';
import { AdminTicketQuery, DEFAULT_ADMIN_QUERY } from '../../models/admin.model';
import { applyAdminQuery, buildAdminDashboard, toAdminRows, workspaceLink } from './admin-query';

describe('admin query functions', () => {
  const directory = new Map(MOCK_USERS.map((u) => [u.id, u.fullName]));
  const all = [...MOCK_TICKETS, ...MOCK_SUPPORT_TICKETS, ...MOCK_HR_TICKETS];
  const rows = toAdminRows(all, MOCK_TICKET_CATEGORIES, directory, Date.now());

  const run = (change: Partial<AdminTicketQuery> = {}) =>
    applyAdminQuery(rows, { ...DEFAULT_ADMIN_QUERY, pageSize: 50, ...change });
  const ids = (change: Partial<AdminTicketQuery> = {}) => run(change).items.map((r) => r.ticket.id);

  it('tags every ticket with its team', () => {
    expect(rows.length).toBe(31);
    expect(rows.filter((r) => r.team === 'it').length).toBe(19);
    expect(rows.filter((r) => r.team === 'hr').length).toBe(12);
  });

  it('links each ticket to the workspace that can act on it', () => {
    expect(workspaceLink(rows.find((r) => r.ticket.id === 'TKT-1042')!)).toEqual(['/support/tickets', 'TKT-1042']);
    expect(workspaceLink(rows.find((r) => r.ticket.id === 'TKT-1024')!)).toEqual(['/hr/requests', 'TKT-1024']);
  });

  describe('applyAdminQuery', () => {
    it('shows the most recently updated tickets first', () => {
      expect(ids().slice(0, 5)).toEqual(['TKT-1046', 'TKT-1030', 'TKT-1042', 'TKT-1025', 'TKT-1043']);
    });

    it('filters by team, status and priority', () => {
      expect(run({ team: 'hr' }).total).toBe(12);
      expect(ids({ status: 'closed' })).toEqual(['TKT-1021', 'TKT-1012', 'TKT-1008']);
      expect(ids({ priority: 'critical' })).toEqual(['TKT-1030', 'TKT-1025', 'TKT-1043', 'TKT-1041']);
    });

    it('combines filters', () => {
      expect(ids({ team: 'hr', priority: 'critical' })).toEqual(['TKT-1025']);
    });

    it('searches requesters and agents, ignoring case', () => {
      const kavya = run({ search: 'KAVYA' });
      expect(kavya.total).toBe(5);
      expect(kavya.items[0].ticket.id).toBe('TKT-1025');
      expect(run({ search: 'sunita' }).total).toBe(3);
    });

    it('breaks priority ties by newest ticket id', () => {
      expect(ids({ sortField: 'priority', sortDirection: 'desc' }).slice(0, 4)).toEqual([
        'TKT-1043', 'TKT-1041', 'TKT-1030', 'TKT-1025',
      ]);
    });

    it('paginates and reports totals across pages', () => {
      const last = run({ pageSize: 10, page: 4 });
      expect(last.items.length).toBe(1);
      expect(last.total).toBe(31);
      expect(last.totalPages).toBe(4);
    });

    it('does not change the rows it was given', () => {
      const before = rows.map((r) => r.ticket.id);
      run({ sortField: 'title', sortDirection: 'asc' });
      expect(rows.map((r) => r.ticket.id)).toEqual(before);
    });
  });

  describe('buildAdminDashboard', () => {
    const dashboard = buildAdminDashboard(rows, MOCK_USERS);

    it('counts the company-wide numbers', () => {
      expect(dashboard.stats).toEqual({
        activeUsers: 11, totalUsers: 11, totalTickets: 31, openTickets: 23, unassigned: 9,
        critical: 4, slaBreached: 4, slaAtRisk: 5, pendingApprovals: 3,
      });
    });

    it('reports the load on each team', () => {
      expect(dashboard.teams).toEqual([
        { team: 'it', open: 15, total: 19, breached: 3, openPercent: 79 },
        { team: 'hr', open: 8, total: 12, breached: 1, openPercent: 67 },
      ]);
    });

    it('counts active users by role', () => {
      expect(dashboard.roles.map((r) => [r.role, r.count])).toEqual([
        ['employee', 4], ['support', 3], ['hr', 3], ['admin', 1],
      ]);
    });

    it('does not count deactivated users', () => {
      const users = MOCK_USERS.map((u) => (u.id === 11 ? { ...u, active: false } : u));
      const result = buildAdminDashboard(rows, users);
      expect(result.stats.activeUsers).toBe(10);
      expect(result.stats.totalUsers).toBe(11);
      expect(result.roles[0].count).toBe(3);
    });

    it('lists the five most urgent tickets across both teams: overdue first, then at risk', () => {
      expect(dashboard.attention.map((r) => r.ticket.id)).toEqual([
        'TKT-1003', 'TKT-1027', 'TKT-1038', 'TKT-1026', 'TKT-1041',
      ]);
    });
  });
});