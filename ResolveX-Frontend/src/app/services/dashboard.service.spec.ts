import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_TICKET_CATEGORIES } from '../mock-data/mock-ticket-categories';
import { MOCK_TICKETS } from '../mock-data/mock-tickets';
import { mockApiProviders } from '../testing/test-utils';
import { buildEmployeeDashboard, DashboardService } from './dashboard.service';

describe('buildEmployeeDashboard (pure function)', () => {
  const mine = MOCK_TICKETS.filter((t) => t.requesterId === 1);

  it('groups statuses into the four stat numbers', () => {
    const { stats } = buildEmployeeDashboard(mine, MOCK_TICKET_CATEGORIES);
    expect(stats).toEqual({ total: 10, open: 4, inProgress: 3, resolved: 3 });
  });

  it('counts every status and the counts add up to the total', () => {
    const { statusCounts } = buildEmployeeDashboard(mine, MOCK_TICKET_CATEGORIES);
    expect(statusCounts.length).toBe(8);
    expect(statusCounts.reduce((sum, s) => sum + s.count, 0)).toBe(10);
    expect(statusCounts.find((s) => s.status === 'closed')?.count).toBe(2);
    expect(statusCounts.find((s) => s.status === 'closed')?.percent).toBe(20);
  });

  it('returns the five most recently updated tickets, newest first', () => {
    const { recent } = buildEmployeeDashboard(mine, MOCK_TICKET_CATEGORIES);
    expect(recent.map((r) => r.ticket.id)).toEqual(['TKT-1046', 'TKT-1042', 'TKT-1038', 'TKT-1045', 'TKT-1031']);
  });

  it('joins the category name onto each row', () => {
    const { recent } = buildEmployeeDashboard(mine, MOCK_TICKET_CATEGORIES);
    expect(recent[0].categoryName).toBe('Hardware');
  });

  it('falls back to "Other" for an unknown category', () => {
    const { recent } = buildEmployeeDashboard(mine, []);
    expect(recent[0].categoryName).toBe('Other');
  });

  it('handles a user with no tickets', () => {
    const result = buildEmployeeDashboard([], MOCK_TICKET_CATEGORIES);
    expect(result.stats.total).toBe(0);
    expect(result.recent).toEqual([]);
    expect(result.statusCounts.every((s) => s.percent === 0)).toBe(true);
  });

  it('does not reorder the array it was given', () => {
    const copy = [...mine];
    buildEmployeeDashboard(mine, MOCK_TICKET_CATEGORIES);
    expect(mine).toEqual(copy);
  });
});

describe('DashboardService', () => {
  it('combines tickets and categories into one view model', async () => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    const dashboard = await firstValueFrom(TestBed.inject(DashboardService).getEmployeeDashboard(1));
    expect(dashboard.stats.total).toBe(10);
    expect(dashboard.recent[0].categoryName).toBe('Hardware');
  });
});