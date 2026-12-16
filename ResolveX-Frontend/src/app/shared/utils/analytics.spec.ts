import { Team } from '../../models/admin.model';
import { AnalyticsRow } from '../../models/analytics.model';
import { DEFAULT_SLA_TARGETS } from '../../models/settings.model';
import { Ticket } from '../../models/ticket.model';
import { MOCK_TICKET_CATEGORIES } from '../../mock-data/mock-ticket-categories';
import {
  buildReport, customRange, describeCounts, describeResolution, describeTrend, filterByRange, isCompleted, monthlyTrend,
  presetRange, resolutionHours, resolutionStats, slaMetPercent, ticketsByDepartment, ticketsByPriority, ticketsByStatus,
  toAnalyticsRows,
} from './analytics';

const HOUR = 3_600_000;
// LOCAL-time constructors, so month boundaries are right in every time zone.
const at = (y: number, m: number, d: number, h = 9): number => new Date(y, m, d, h).getTime();

const make = (id: string, created: number, finishHours: number | null, over: Partial<Ticket> = {}, team: Team = 'it'): AnalyticsRow => ({
  team,
  categoryName: 'Cat',
  ticket: {
    id, title: id, description: 'd', categoryId: 1, department: 'Information Technology', priority: 'medium',
    status: finishHours !== null ? 'resolved' : 'assigned', requesterId: 1, assignedAgent: null,
    createdAt: new Date(created).toISOString(),
    updatedAt: new Date(created + (finishHours ?? 0) * HOUR).toISOString(),
    ...over,
  },
});

// Seven tickets: five completed, two open.
const A = make('A', at(2026, 0, 10), 6, { priority: 'high' });
const B = make('B', at(2026, 0, 20), 5, { priority: 'critical' });
const C = make('C', at(2026, 1, 5), 30, { priority: 'medium', status: 'closed', department: 'Human Resources' }, 'hr');
const D = make('D', at(2026, 1, 15), 10, { priority: 'low' });
const E = make('E', at(2026, 2, 1), null, { priority: 'high' });
const F = make('F', at(2026, 2, 10), 20, { priority: 'low', department: 'Administration' }, 'hr');
const G = make('G', at(2026, 2, 15), null, { priority: 'medium', status: 'on-hold' });
const ROWS = [A, B, C, D, E, F, G];
const NOW = at(2026, 2, 20, 12);
const ALL = { from: null, to: null };
const ids = (rows: AnalyticsRow[]) => rows.map((r) => r.ticket.id);

describe('analytics', () => {
  it('tags tickets with their team and category name', () => {
    const idCard = make('X', at(2026, 0, 1), null, { categoryId: 7 }).ticket;
    const unknown = make('Y', at(2026, 0, 1), null, { categoryId: 999 }).ticket;
    const rows = toAnalyticsRows([idCard, unknown], MOCK_TICKET_CATEGORIES);
    expect(rows[0]).toEqual(jasmine.objectContaining({ team: 'hr', categoryName: 'Employee ID Card' }));
    expect(rows[1]).toEqual(jasmine.objectContaining({ team: 'it', categoryName: 'Other' }));
  });

  describe('date ranges', () => {
    it('builds presets from "now"', () => {
      expect(presetRange('7d', NOW)).toEqual({ from: NOW - 7 * 86_400_000, to: NOW });
      expect(presetRange('12m', NOW).from).toBe(NOW - 365 * 86_400_000);
      expect(presetRange('all', NOW)).toEqual({ from: null, to: null });
    });

    it('treats the custom end date as the END of that day', () => {
      expect(ids(filterByRange(ROWS, customRange('2026-02-01', '2026-02-28')))).toEqual(['C', 'D']);
      expect(ids(filterByRange(ROWS, customRange('2026-02-15', '')))).toEqual(['D', 'E', 'F', 'G']);
    });

    it('treats an empty or malformed date as no limit', () => {
      expect(customRange('', '')).toEqual({ from: null, to: null });
      expect(customRange('nonsense', '').from).toBeNull();
    });

    it('filters by the created date only', () => {
      expect(ids(filterByRange(ROWS, { from: at(2026, 1, 1, 0), to: null }))).toEqual(['C', 'D', 'E', 'F', 'G']);
    });
  });

  describe('counts', () => {
    it('groups by department, busiest first and then alphabetically', () => {
      expect(ticketsByDepartment(ROWS).map((d) => [d.label, d.count])).toEqual([
        ['Information Technology', 5], ['Administration', 1], ['Human Resources', 1],
      ]);
    });

    it('lists every priority, most urgent first, including zeros', () => {
      expect(ticketsByPriority(ROWS).map((p) => [p.key, p.count])).toEqual([['critical', 1], ['high', 2], ['medium', 2], ['low', 2]]);
      expect(ticketsByPriority([]).every((p) => p.count === 0)).toBe(true);
    });

    it('lists every status in lifecycle order', () => {
      const counts = ticketsByStatus(ROWS);
      expect(counts.length).toBe(8);
      expect(counts.filter((c) => c.count > 0).map((c) => [c.key, c.count])).toEqual([
        ['assigned', 1], ['on-hold', 1], ['resolved', 4], ['closed', 1],
      ]);
    });
  });

  describe('monthlyTrend', () => {
    it('counts created and resolved tickets per month', () => {
      expect(monthlyTrend(ROWS, ALL, NOW).map((p) => [p.label, p.created, p.resolved])).toEqual([
        ['Jan 2026', 2, 2], ['Feb 2026', 2, 2], ['Mar 2026', 3, 1],
      ]);
    });

    it('includes empty months inside the range', () => {
      const recent = filterByRange(ROWS, { from: NOW - 30 * 86_400_000, to: NOW });
      expect(monthlyTrend(recent, { from: NOW - 30 * 86_400_000, to: NOW }, NOW).map((p) => [p.label, p.created])).toEqual([
        ['Feb 2026', 0], ['Mar 2026', 3],
      ]);
    });

    it('returns nothing for no tickets and keeps only the latest 24 months', () => {
      expect(monthlyTrend([], ALL, NOW)).toEqual([]);
      const old = make('OLD', at(2023, 0, 5), null);
      const points = monthlyTrend([old], ALL, NOW);
      expect(points.length).toBe(24);
      expect(points[0].label).toBe('Apr 2024');
      expect(points[23].label).toBe('Mar 2026');
    });
  });

  describe('resolution time and SLA', () => {
    it('measures only completed tickets', () => {
      expect(resolutionHours(A.ticket)).toBe(6);
      expect(resolutionHours(E.ticket)).toBeNull();
    });

    it('never goes negative', () => {
      const odd = make('ODD', at(2026, 0, 1), 0, { updatedAt: new Date(at(2026, 0, 1) - HOUR).toISOString() });
      expect(resolutionHours(odd.ticket)).toBe(0);
    });

    it('does not count a rejected request as completed work', () => {
      const rejected = make('R', at(2026, 0, 1), 10, { status: 'closed', approval: { state: 'rejected' } });
      expect(isCompleted(rejected.ticket)).toBe(false);
      expect(resolutionHours(rejected.ticket)).toBeNull();
      expect(slaMetPercent([rejected], NOW, DEFAULT_SLA_TARGETS)).toBeNull();
    });

    it('averages overall, per priority (with targets) and per team', () => {
      const stats = resolutionStats(ROWS, DEFAULT_SLA_TARGETS);
      expect(stats.overall).toBeCloseTo(14.2, 5);
      expect(stats.count).toBe(5);
      expect(stats.byPriority.map((p) => [p.priority, p.averageHours, p.targetHours, p.count])).toEqual([
        ['critical', 5, 4, 1], ['high', 6, 8, 1], ['medium', 30, 24, 1], ['low', 15, 72, 2],
      ]);
      expect(stats.byTeam.map((t) => [t.team, t.averageHours, t.count])).toEqual([['it', 7, 3], ['hr', 25, 2]]);
    });

    it('reports null averages when nothing is completed', () => {
      const stats = resolutionStats([E], DEFAULT_SLA_TARGETS);
      expect(stats.overall).toBeNull();
      expect(stats.byPriority.find((p) => p.priority === 'high')).toEqual(jasmine.objectContaining({ averageHours: null, count: 0 }));
    });

    it('measures SLA compliance against the supplied targets', () => {
      expect(slaMetPercent(ROWS, NOW, DEFAULT_SLA_TARGETS)).toBe(60); // A, D and F met; B and C missed
      expect(slaMetPercent(ROWS, NOW, { critical: 48, high: 48, medium: 48, low: 72 })).toBe(100);
      expect(slaMetPercent([E, G], NOW, DEFAULT_SLA_TARGETS)).toBeNull();
    });
  });

  describe('buildReport', () => {
    it('builds the key figures', () => {
      const { kpis } = buildReport(ROWS, ALL, NOW, DEFAULT_SLA_TARGETS);
      expect(kpis).toEqual(jasmine.objectContaining({ total: 7, open: 2, completed: 5, rejected: 0, resolutionRate: 71, slaMetPercent: 60 }));
      expect(kpis.avgResolutionHours).toBeCloseTo(14.2, 5);
    });

    it('applies the range to every figure', () => {
      const report = buildReport(ROWS, customRange('2026-03-01', ''), NOW, DEFAULT_SLA_TARGETS);
      expect(ids(report.rows)).toEqual(['E', 'F', 'G']);
      expect(report.kpis.total).toBe(3);
      expect(report.byDepartment.reduce((sum, d) => sum + d.count, 0)).toBe(3);
    });

    it('copes with an empty period', () => {
      const report = buildReport([], ALL, NOW, DEFAULT_SLA_TARGETS);
      expect(report.kpis).toEqual({ total: 0, open: 0, completed: 0, rejected: 0, resolutionRate: null, avgResolutionHours: null, slaMetPercent: null });
      expect(report.monthly).toEqual([]);
    });

    it('does not change the rows it was given', () => {
      const before = ids(ROWS);
      buildReport(ROWS, ALL, NOW, DEFAULT_SLA_TARGETS);
      expect(ids(ROWS)).toEqual(before);
    });
  });

  describe('text alternatives', () => {
    it('lists non-zero counts, or says there are none', () => {
      expect(describeCounts(ticketsByDepartment(ROWS))).toBe('Information Technology: 5, Administration: 1, Human Resources: 1.');
      expect(describeCounts(ticketsByPriority([]))).toBe('No tickets.');
    });

    it('names the peak month, keeping the first on a tie', () => {
      expect(describeTrend(monthlyTrend(ROWS, ALL, NOW))).toBe(
        'Created tickets peaked in Mar 2026 (3). Resolved tickets peaked in Jan 2026 (2).',
      );
      expect(describeTrend([])).toBe('No tickets in this period.');
    });

    it('describes resolution time against the targets', () => {
      const text = describeResolution(resolutionStats([B, E], DEFAULT_SLA_TARGETS));
      expect(text).toContain('Critical: 5h on average (target 4h)');
      expect(text).toContain('High: no completed tickets (target 8h)');
    });
  });
});