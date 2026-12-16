import { Team, TEAM_LABELS } from '../../models/admin.model';
import {
  AnalyticsReport, AnalyticsRow, DateRange, LabelCount, MonthPoint, PriorityResolution, RangePreset, ReportKpis,
  ResolutionStats, TeamResolution,
} from '../../models/analytics.model';
import { DEFAULT_SLA_TARGETS, SLA_PRIORITY_ORDER, SlaTargets } from '../../models/settings.model';
import { Ticket, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS, TICKET_STATUSES, TicketCategory } from '../../models/ticket.model';
import { formatHours, slaFor } from './sla';
import { isFinished } from './ticket-rules';

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
export const MAX_TREND_MONTHS = 24;
const TEAMS: Team[] = ['it', 'hr'];

// A rejected request is closed at once, so it is NOT "completed work".
export const isRejected = (ticket: Ticket): boolean => ticket.approval?.state === 'rejected';
export const isCompleted = (ticket: Ticket): boolean => isFinished(ticket) && !isRejected(ticket);

const createdAt = (row: AnalyticsRow): number => new Date(row.ticket.createdAt).getTime();

export function toAnalyticsRows(tickets: Ticket[], categories: TicketCategory[]): AnalyticsRow[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  return tickets.map((ticket) => {
    const category = byId.get(ticket.categoryId);
    return { ticket, team: category?.team ?? 'it', categoryName: category?.name ?? 'Other' };
  });
}

// ===================== Date ranges =====================

export function presetRange(preset: RangePreset, now: number): DateRange {
  switch (preset) {
    case '7d':
      return { from: now - 7 * DAY_MS, to: now };
    case '30d':
      return { from: now - 30 * DAY_MS, to: now };
    case '90d':
      return { from: now - 90 * DAY_MS, to: now };
    case '12m':
      return { from: now - 365 * DAY_MS, to: now };
    case 'all':
      return { from: null, to: null };
  }
}

// '2026-02-15' (the value of <input type="date">) to local midnight, or to the END of that day.
function parseDate(value: string, endOfDay: boolean): number | null {
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null; // empty or malformed: no limit
  return endOfDay ? new Date(y, m - 1, d, 23, 59, 59, 999).getTime() : new Date(y, m - 1, d).getTime();
}

export function customRange(from: string, to: string): DateRange {
  return { from: parseDate(from, false), to: parseDate(to, true) }; // the end date is inclusive
}

export function filterByRange(rows: AnalyticsRow[], range: DateRange): AnalyticsRow[] {
  return rows.filter((row) => {
    const created = createdAt(row);
    return (range.from === null || created >= range.from) && (range.to === null || created <= range.to);
  });
}

// ===================== Counts =====================

function tally(rows: AnalyticsRow[], keyOf: (row: AnalyticsRow) => string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const key = keyOf(row);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

// Busiest first; ties in alphabetical order, so the order is always stable.
export function ticketsByDepartment(rows: AnalyticsRow[]): LabelCount[] {
  return [...tally(rows, (r) => r.ticket.department)]
    .map(([key, count]) => ({ key, label: key, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

// Every priority appears, even with zero tickets, most urgent first.
export function ticketsByPriority(rows: AnalyticsRow[]): LabelCount[] {
  const counts = tally(rows, (r) => r.ticket.priority);
  return SLA_PRIORITY_ORDER.map((p) => ({ key: p, label: TICKET_PRIORITY_LABELS[p], count: counts.get(p) ?? 0 }));
}

// Every status appears, in lifecycle order.
export function ticketsByStatus(rows: AnalyticsRow[]): LabelCount[] {
  const counts = tally(rows, (r) => r.ticket.status);
  return TICKET_STATUSES.map((s) => ({ key: s, label: TICKET_STATUS_LABELS[s], count: counts.get(s) ?? 0 }));
}

// ===================== Monthly trend =====================

const monthKey = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const monthLabel = (year: number, month: number): string =>
  new Date(year, month, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); // "Mar 2026"

// One point per calendar month between the start and end of the range, with
// empty months included (a gap in a trend line would be misleading).
export function monthlyTrend(rows: AnalyticsRow[], range: DateRange, now: number, maxMonths = MAX_TREND_MONTHS): MonthPoint[] {
  if (rows.length === 0) return [];

  const earliest = rows.reduce((min, row) => Math.min(min, createdAt(row)), Infinity);
  const start = new Date(range.from ?? earliest);
  const end = new Date(range.to ?? now);

  const points = new Map<string, MonthPoint>();
  const last = new Date(end.getFullYear(), end.getMonth(), 1);
  for (
    let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    cursor <= last;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
  ) {
    const key = monthKey(cursor.getTime());
    points.set(key, { key, label: monthLabel(cursor.getFullYear(), cursor.getMonth()), created: 0, resolved: 0 });
  }

  for (const row of rows) {
    const created = points.get(monthKey(createdAt(row)));
    if (created) created.created++;

    if (isCompleted(row.ticket)) {
      const resolved = points.get(monthKey(new Date(row.ticket.updatedAt).getTime()));
      if (resolved) resolved.resolved++;
    }
  }
  return [...points.values()].slice(-maxMonths); // keep the most recent months
}

// ===================== Resolution time and SLA =====================

export function resolutionHours(ticket: Ticket): number | null {
  if (!isCompleted(ticket)) return null;
  return Math.max(0, (new Date(ticket.updatedAt).getTime() - new Date(ticket.createdAt).getTime()) / HOUR_MS);
}

const mean = (values: number[]): number | null =>
  values.length === 0 ? null : values.reduce((sum, v) => sum + v, 0) / values.length;

export function resolutionStats(rows: AnalyticsRow[], targets: SlaTargets): ResolutionStats {
  // A TYPE PREDICATE: after this filter TypeScript knows `hours` is a number.
  const timed = rows
    .map((row) => ({ row, hours: resolutionHours(row.ticket) }))
    .filter((x): x is { row: AnalyticsRow; hours: number } => x.hours !== null);

  const byPriority: PriorityResolution[] = SLA_PRIORITY_ORDER.map((priority) => {
    const hours = timed.filter((x) => x.row.ticket.priority === priority).map((x) => x.hours);
    return { priority, label: TICKET_PRIORITY_LABELS[priority], averageHours: mean(hours), targetHours: targets[priority], count: hours.length };
  });

  const byTeam: TeamResolution[] = TEAMS.map((team) => {
    const hours = timed.filter((x) => x.row.team === team).map((x) => x.hours);
    return { team, label: TEAM_LABELS[team], averageHours: mean(hours), count: hours.length };
  });

  return { overall: mean(timed.map((x) => x.hours)), count: timed.length, byPriority, byTeam };
}

export function slaMetPercent(rows: AnalyticsRow[], now: number, targets: SlaTargets): number | null {
  const completed = rows.filter((r) => isCompleted(r.ticket));
  if (completed.length === 0) return null;
  const met = completed.filter((r) => slaFor(r.ticket, now, targets).state === 'met').length;
  return Math.round((met / completed.length) * 100);
}

// ===================== The whole report =====================

export function buildReport(
  rows: AnalyticsRow[], range: DateRange, now: number = Date.now(), targets: SlaTargets = DEFAULT_SLA_TARGETS,
): AnalyticsReport {
  const inRange = filterByRange(rows, range);
  const resolution = resolutionStats(inRange, targets);
  const total = inRange.length;
  const completed = inRange.filter((r) => isCompleted(r.ticket)).length;

  const kpis: ReportKpis = {
    total,
    open: inRange.filter((r) => !isFinished(r.ticket)).length,
    completed,
    rejected: inRange.filter((r) => isRejected(r.ticket)).length,
    resolutionRate: total === 0 ? null : Math.round((completed / total) * 100),
    avgResolutionHours: resolution.overall,
    slaMetPercent: slaMetPercent(inRange, now, targets),
  };

  return {
    range,
    rows: inRange,
    kpis,
    byDepartment: ticketsByDepartment(inRange),
    byPriority: ticketsByPriority(inRange),
    byStatus: ticketsByStatus(inRange),
    monthly: monthlyTrend(inRange, range, now),
    resolution,
  };
}

// ===================== Text alternatives for the charts =====================

export function describeCounts(items: LabelCount[]): string {
  const nonZero = items.filter((i) => i.count > 0);
  return nonZero.length === 0 ? 'No tickets.' : `${nonZero.map((i) => `${i.label}: ${i.count}`).join(', ')}.`;
}

export function describeTrend(points: MonthPoint[]): string {
  if (points.length === 0) return 'No tickets in this period.';
  // reduce keeps the FIRST month on a tie, because the comparison is strict.
  const peak = (value: (p: MonthPoint) => number) => points.reduce((best, p) => (value(p) > value(best) ? p : best));
  const created = peak((p) => p.created);
  const resolved = peak((p) => p.resolved);
  return `Created tickets peaked in ${created.label} (${created.created}). Resolved tickets peaked in ${resolved.label} (${resolved.resolved}).`;
}

export function describeResolution(stats: ResolutionStats): string {
  const parts = stats.byPriority.map((p) =>
    p.averageHours === null
      ? `${p.label}: no completed tickets (target ${formatHours(p.targetHours)})`
      : `${p.label}: ${formatHours(p.averageHours)} on average (target ${formatHours(p.targetHours)})`,
  );
  return `${parts.join('. ')}.`;
}