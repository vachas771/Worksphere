import { Team } from './admin.model';
import { Ticket, TicketPriority } from './ticket.model';

// One ticket, tagged with its team and category name.
export interface AnalyticsRow {
  ticket: Ticket;
  team: Team;
  categoryName: string;
}

// Epoch milliseconds. `null` means "no limit" on that side.
export interface DateRange {
  from: number | null;
  to: number | null;
}

export type RangePreset = '7d' | '30d' | '90d' | '12m' | 'all';

export const RANGE_PRESETS: { value: RangePreset; label: string }[] = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '12m', label: 'Last 12 months' },
  { value: 'all', label: 'All time' },
];

export interface LabelCount {
  key: string;
  label: string;
  count: number;
}

export interface MonthPoint {
  key: string; // '2026-03'
  label: string; // 'Mar 2026'
  created: number;
  resolved: number;
}

export interface PriorityResolution {
  priority: TicketPriority;
  label: string;
  averageHours: number | null; // null = nothing completed yet
  targetHours: number;
  count: number;
}

export interface TeamResolution {
  team: Team;
  label: string;
  averageHours: number | null;
  count: number;
}

export interface ResolutionStats {
  overall: number | null;
  count: number;
  byPriority: PriorityResolution[]; // most urgent first
  byTeam: TeamResolution[];
}

export interface ReportKpis {
  total: number;
  open: number;
  completed: number;
  rejected: number;
  resolutionRate: number | null; // percent of all tickets that were completed
  avgResolutionHours: number | null;
  slaMetPercent: number | null; // percent of completed tickets resolved within target
}

export interface AnalyticsReport {
  range: DateRange;
  rows: AnalyticsRow[]; // the tickets inside the range (also used for the CSV export)
  kpis: ReportKpis;
  byDepartment: LabelCount[];
  byPriority: LabelCount[];
  byStatus: LabelCount[];
  monthly: MonthPoint[];
  resolution: ResolutionStats;
}