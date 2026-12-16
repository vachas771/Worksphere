import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BehaviorSubject, combineLatest, switchMap, tap } from 'rxjs';
import { FileDownloader } from '../../../core/services/file-downloader';
import { AnalyticsReport, DateRange, LabelCount, RANGE_PRESETS, RangePreset } from '../../../models/analytics.model';
import { LoadState } from '../../../models/load-state.model';
import { TicketPriority, TicketStatus } from '../../../models/ticket.model';
import { AnalyticsService } from '../../../services/analytics.service';
import { ChartCard, ChartSeries } from '../../../shared/components/chart-card/chart-card';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import {
  customRange, describeCounts, describeResolution, describeTrend, presetRange,
} from '../../../shared/utils/analytics';
import { CHART_COLORS, PRIORITY_COLORS, STATUS_COLORS } from '../../../shared/utils/chart-setup';
import { ticketsToCsv } from '../../../shared/utils/csv';
import { withLoadState } from '../../../shared/utils/load-state';
import { formatHours } from '../../../shared/utils/sla';
import { dateRangeOrder } from '../../../shared/validators/date.validators';

const LOADING: LoadState<AnalyticsReport> = { status: 'loading' };

interface ChartView {
  labels: string[];
  series: ChartSeries[];
  summary: string;
}

const counts = (items: LabelCount[]): number[] => items.map((i) => i.count);
const round1 = (value: number | null): number => (value === null ? 0 : Math.round(value * 10) / 10);

@Component({
  selector: 'app-reports',
  imports: [ReactiveFormsModule, PageHeader, StatCard, ChartCard, Loader],
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
})
export class Reports {
  private readonly analytics = inject(AnalyticsService);
  private readonly downloader = inject(FileDownloader);

  readonly presets = RANGE_PRESETS;

  // The two date inputs start DISABLED: they only apply to the "Custom range" preset.
  readonly form = new FormGroup(
    {
      preset: new FormControl<RangePreset | 'custom'>('90d', { nonNullable: true }),
      from: new FormControl<string>({ value: '', disabled: true }, { nonNullable: true }),
      to: new FormControl<string>({ value: '', disabled: true }, { nonNullable: true }),
    },
    { validators: [dateRangeOrder('from', 'to')] },
  );

  // ---- The report pipeline (field order matters: toSignal subscribes immediately) ----
  readonly range = signal<DateRange>(presetRange('90d', Date.now()));
  readonly lastReport = signal<AnalyticsReport | null>(null); // stays visible (dimmed) while reloading
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  // Every new range CANCELS the request still in flight (switchMap).
  readonly state = toSignal(
    combineLatest([toObservable(this.range), this.refresh$]).pipe(
      switchMap(([range]) =>
        this.analytics.getReport(range).pipe(
          tap((report) => this.lastReport.set(report)),
          withLoadState(),
        ),
      ),
    ),
    { initialValue: LOADING },
  );

  readonly notice = signal('');

  // One computed turns the report into the five chart view models. It recalculates
  // whenever lastReport changes, and the ChartCards update their charts in place.
  readonly charts = computed(() => {
    const r = this.lastReport();
    if (!r) return null;

    const monthly: ChartView = {
      labels: r.monthly.map((p) => p.label),
      series: [
        { label: 'Created', data: r.monthly.map((p) => p.created), color: CHART_COLORS.blue },
        { label: 'Resolved', data: r.monthly.map((p) => p.resolved), color: CHART_COLORS.green },
      ],
      summary: describeTrend(r.monthly),
    };
    const department: ChartView = {
      labels: r.byDepartment.map((d) => d.label),
      series: [{ label: 'Tickets', data: counts(r.byDepartment), color: CHART_COLORS.blue }],
      summary: describeCounts(r.byDepartment),
    };
    const priority: ChartView = {
      labels: r.byPriority.map((p) => p.label),
      series: [{ label: 'Tickets', data: counts(r.byPriority), color: r.byPriority.map((p) => PRIORITY_COLORS[p.key as TicketPriority]) }],
      summary: describeCounts(r.byPriority),
    };
    const status: ChartView = {
      labels: r.byStatus.map((s) => s.label),
      series: [{ label: 'Tickets', data: counts(r.byStatus), color: r.byStatus.map((s) => STATUS_COLORS[s.key as TicketStatus]) }],
      summary: describeCounts(r.byStatus),
    };
    const resolution: ChartView = {
      labels: r.resolution.byPriority.map((p) => p.label),
      series: [
        { label: 'Average hours', data: r.resolution.byPriority.map((p) => round1(p.averageHours)), color: CHART_COLORS.blue },
        { label: 'SLA target (hours)', data: r.resolution.byPriority.map((p) => p.targetHours), color: CHART_COLORS.amber },
      ],
      summary: describeResolution(r.resolution),
    };
    return { monthly, department, priority, status, resolution };
  });

  // Read by screen readers after each update (a polite live region).
  readonly announcement = computed(() => {
    const report = this.lastReport();
    return report && this.state().status === 'ready' ? `Report updated: ${report.kpis.total} tickets in this period.` : '';
  });

  constructor() {
    // When the preset changes, the date inputs switch on or off.
    this.form.controls.preset.valueChanges.pipe(takeUntilDestroyed()).subscribe((preset) => this.syncDates(preset));
    // A control's valueChanges fires BEFORE its group's, so the dates are already in sync here.
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.applyForm());
  }

  get rangeInvalid(): boolean {
    return this.form.hasError('dateRangeOrder');
  }

  // ---- Template helpers ----
  pct(value: number | null): string {
    return value === null ? '–' : `${value}%`;
  }

  hours(value: number | null): string {
    return value === null ? '–' : formatHours(value);
  }

  // ---- Actions ----
  refresh(): void {
    this.refresh$.next();
  }

  exportCsv(): void {
    const report = this.lastReport();
    if (!report) return;

    const stamp = new Date().toISOString().slice(0, 10); // 2026-03-20
    // The leading \uFEFF (a byte order mark) helps Excel read the file as UTF-8.
    this.downloader.save(`resolvex-tickets-${stamp}.csv`, `\uFEFF${ticketsToCsv(report.rows)}`, 'text/csv');
    const n = report.rows.length;
    this.notice.set(`Exported ${n} ${n === 1 ? 'ticket' : 'tickets'}.`);
  }

  // ---- Internals ----
  private syncDates(preset: RangePreset | 'custom'): void {
    const { from, to } = this.form.controls;
    if (preset === 'custom') {
      from.enable({ emitEvent: false });
      to.enable({ emitEvent: false });
    } else {
      from.reset('', { emitEvent: false });
      to.reset('', { emitEvent: false });
      from.disable({ emitEvent: false });
      to.disable({ emitEvent: false });
    }
  }

  // An invalid range keeps the last good one on screen. The error message explains why.
  private applyForm(): void {
    if (this.form.invalid) return;
    const { preset, from, to } = this.form.getRawValue(); // getRawValue includes disabled controls
    this.range.set(preset === 'custom' ? customRange(from, to) : presetRange(preset, Date.now()));
  }
}