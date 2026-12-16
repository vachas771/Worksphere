import { Injectable, inject } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';
import { DashboardStats, EmployeeDashboard, RecentTicketRow, StatusCount } from '../models/dashboard.model';
import { STATUS_GROUPS, Ticket, TICKET_STATUSES, TicketCategory } from '../models/ticket.model';
import { TicketService } from './ticket.service';

// A PURE function: same input gives the same output, with no Angular and no
// side effects. That makes it trivial to test, so the mapping lives here.
export function buildEmployeeDashboard(tickets: Ticket[], categories: TicketCategory[]): EmployeeDashboard {
  const total = tickets.length;
  const categoryNames = new Map(categories.map((c) => [c.id, c.name])); // ES6 Map: id -> name

  const countIn = (statuses: readonly string[]): number =>
    tickets.filter((t) => statuses.includes(t.status)).length;

  const stats: DashboardStats = {
    total,
    open: countIn(STATUS_GROUPS.open),
    inProgress: countIn(STATUS_GROUPS.inProgress),
    resolved: countIn(STATUS_GROUPS.resolved),
  };

  const statusCounts: StatusCount[] = TICKET_STATUSES.map((status) => {
    const count = tickets.filter((t) => t.status === status).length;
    return { status, count, percent: total === 0 ? 0 : Math.round((count / total) * 100) };
  });

  const recent: RecentTicketRow[] = [...tickets] // copy first: sort() changes the array it is called on
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5)
    .map((ticket) => ({ ticket, categoryName: categoryNames.get(ticket.categoryId) ?? 'Other' }));

  return { stats, statusCounts, recent };
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  // Dependency injection: this service depends on another service.
  private readonly tickets = inject(TicketService);

  getEmployeeDashboard(userId: number): Observable<EmployeeDashboard> {
    // combineLatest subscribes to BOTH sources at once, waits until each has
    // emitted at least once, then emits [latestA, latestB]. The two requests
    // run in parallel, so total time is the slower one, not the sum.
    return combineLatest([this.tickets.getTicketsForUser(userId), this.tickets.getCategories()]).pipe(
      // Array destructuring in the parameter list (ES6).
      map(([tickets, categories]) => buildEmployeeDashboard(tickets, categories)),
    );
  }
}