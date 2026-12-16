import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_ARCHIVE } from '../mock-data/mock-archive';
import { MOCK_HR_TICKETS } from '../mock-data/mock-hr-tickets';
import { MOCK_SUPPORT_TICKETS } from '../mock-data/mock-support-tickets';
import { MOCK_TICKETS } from '../mock-data/mock-tickets';
import { MOCK_USERS } from '../mock-data/mock-users';
import { DateRange } from '../models/analytics.model';
import { presetRange } from '../shared/utils/analytics';
import { mockApiProviders } from '../testing/test-utils';
import { AnalyticsService } from './analytics.service';
import { SettingsService } from './settings.service';
import { TicketService } from './ticket.service';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  const ALL: DateRange = { from: null, to: null };
  const LIVE = MOCK_TICKETS.length + MOCK_SUPPORT_TICKETS.length + MOCK_HR_TICKETS.length; // 31

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(AnalyticsService);
  });

  it('has an archive of finished tickets with unique ids', () => {
    expect(new Set(MOCK_ARCHIVE.map((t) => t.id)).size).toBe(MOCK_ARCHIVE.length);
    expect(MOCK_ARCHIVE.every((t) => t.status === 'resolved' || t.status === 'closed')).toBe(true);
  });

  it('reports on the live tickets plus the archive', async () => {
    const report = await firstValueFrom(service.getReport(ALL));
    expect(report.kpis.total).toBe(LIVE + MOCK_ARCHIVE.length);
  });

  it('keeps every breakdown consistent with the total', async () => {
    const report = await firstValueFrom(service.getReport(ALL));
    const sum = (items: { count: number }[]) => items.reduce((s, i) => s + i.count, 0);
    expect(sum(report.byDepartment)).toBe(report.kpis.total);
    expect(sum(report.byPriority)).toBe(report.kpis.total);
    expect(sum(report.byStatus)).toBe(report.kpis.total);
    expect(report.kpis.completed + report.kpis.rejected + report.kpis.open).toBe(report.kpis.total);
  });

  it('spans about a year of months when asked for all time', async () => {
    expect((await firstValueFrom(service.getReport(ALL))).monthly.length).toBeGreaterThanOrEqual(12);
  });

  it('narrows to a recent period', async () => {
    const range = presetRange('7d', Date.now());
    const week = await firstValueFrom(service.getReport(range));
    expect(week.kpis.total).toBeGreaterThan(0);
    expect(week.kpis.total).toBeLessThan(LIVE + MOCK_ARCHIVE.length);
    expect(week.rows.every((r) => new Date(r.ticket.createdAt).getTime() >= range.from!)).toBe(true);
  });

  it('sees a ticket created through TicketService straight away', async () => {
    await firstValueFrom(
      TestBed.inject(TicketService).createTicket(
        { title: 'Docking station dead', description: 'The docking station has no power at all.', department: 'Information Technology', categoryId: 1, priority: 'low', relatedAsset: '', files: [] },
        1,
        'Aarav Sharma',
      ),
    );
    expect((await firstValueFrom(service.getReport(ALL))).kpis.total).toBe(LIVE + MOCK_ARCHIVE.length + 1);
  });

  it('uses the SLA targets saved in Settings', async () => {
    const before = await firstValueFrom(service.getReport(ALL));
    expect(before.kpis.slaMetPercent).toBeLessThan(100);
    expect(before.resolution.byPriority.map((p) => p.targetHours)).toEqual([4, 8, 24, 72]);

    await firstValueFrom(TestBed.inject(SettingsService).saveSlaTargets({ critical: 700, high: 710, medium: 715, low: 720 }, MOCK_USERS[3]));

    const after = await firstValueFrom(service.getReport(ALL));
    expect(after.kpis.slaMetPercent).toBe(100);
    expect(after.resolution.byPriority.map((p) => p.targetHours)).toEqual([700, 710, 715, 720]);
  });
});