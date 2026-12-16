import { Injectable, inject } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';
import { AdminDashboard, AdminRow, AdminTicketQuery } from '../models/admin.model';
import { Page } from '../models/ticket-query.model';
import { applyAdminQuery, buildAdminDashboard, toAdminRows } from '../shared/utils/admin-query';
import { TicketService } from './ticket.service';
import { UserStore } from './user-store';
import { SettingsStore } from './settings-store';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly tickets = inject(TicketService);
  private readonly users = inject(UserStore);
  private readonly settings = inject(SettingsStore);

  getDashboard(): Observable<AdminDashboard> {
    return this.rows$().pipe(map((rows) => buildAdminDashboard(rows, this.users.all())));
  }

  queryTickets(query: AdminTicketQuery): Observable<Page<AdminRow>> {
    return this.rows$().pipe(map((rows) => applyAdminQuery(rows, query)));
  }

  // Date.now() and the directory are read when the data ARRIVES, so SLA states
  // are fresh and newly added users are known.
  private rows$(): Observable<AdminRow[]> {
    return combineLatest([this.tickets.getAllTickets(), this.tickets.getCategories()]).pipe(
      map(([tickets, categories]) => {
        const directory = new Map(this.users.all().map((u) => [u.id, u.fullName]));
        return toAdminRows(tickets, categories, directory, Date.now(), this.settings.slaTargets());
      }),
    );
  }
}