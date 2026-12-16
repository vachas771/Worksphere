import { Injectable, inject } from '@angular/core';
import { combineLatest, defer, delay, map, Observable, of } from 'rxjs';
import { MOCK_ARCHIVE } from '../mock-data/mock-archive';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { AnalyticsReport, AnalyticsRow, DateRange } from '../models/analytics.model';
import { buildReport, toAnalyticsRows } from '../shared/utils/analytics';
import { SettingsStore } from './settings-store';
import { TicketService } from './ticket.service';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly tickets = inject(TicketService);
  private readonly settings = inject(SettingsStore);
  private readonly latency = inject(MOCK_LATENCY_MS);

  // Date.now() and the SLA targets are read when the data ARRIVES, so a saved
  // Settings change shows up in the very next report.
  getReport(range: DateRange): Observable<AnalyticsReport> {
    return this.rows$().pipe(map((rows) => buildReport(rows, range, Date.now(), this.settings.slaTargets())));
  }

  // Live tickets plus the archive. Phase 14: the SERVER aggregates and returns
  // small summaries. A browser must never download every ticket just to draw charts.
  private rows$(): Observable<AnalyticsRow[]> {
    const archive$ = defer(() => of(MOCK_ARCHIVE.map((t) => ({ ...t })))).pipe(delay(this.latency));
    return combineLatest([this.tickets.getAllTickets(), this.tickets.getCategories(), archive$]).pipe(
      map(([live, categories, archive]) => toAnalyticsRows([...live, ...archive], categories)),
    );
  }
}