import { Injectable, inject } from '@angular/core';
import { combineLatest, defer, delay, map, Observable, of } from 'rxjs';
import { UserStore } from './user-store';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { MOCK_USERS } from '../mock-data/mock-users';
import { HrDashboard, HrQuery, HrTicketDetail } from '../models/hr.model';
import { SupportAgent, SupportRow } from '../models/support.model';
import { Page } from '../models/ticket-query.model';
import { applyHrQuery, buildHrDashboard, buildHrTicketDetail, toHrRows } from '../shared/utils/hr-query';
import { CommentService } from './comment.service';
import { TicketService } from './ticket.service';
import { SettingsStore } from './settings-store';

@Injectable({ providedIn: 'root' })
export class HrService {
  private readonly tickets = inject(TicketService);
  private readonly comments = inject(CommentService);
  private readonly latency = inject(MOCK_LATENCY_MS);
  private readonly users = inject(UserStore);
  private readonly settings = inject(SettingsStore);

  private readonly directory = new Map(MOCK_USERS.map((u) => [u.id, u.fullName]));

  getDashboard(): Observable<HrDashboard> {
    return combineLatest([this.tickets.getAllTickets(), this.tickets.getCategories()]).pipe(
      map(([tickets, categories]) => buildHrDashboard(toHrRows(tickets, categories, this.directory, Date.now(), this.settings.slaTargets()), categories)),
    );
  }

  queryRequests(query: HrQuery): Observable<Page<SupportRow>> {
    return this.rows$().pipe(map((rows) => applyHrQuery(rows, query)));
  }

  getAgents(ticketId?: string): Observable<SupportAgent[]> {
    if (ticketId) return this.tickets.getAssignableStaff(ticketId, 'hr');
    return defer(() => of(this.users.agentsFor('hr'))).pipe(delay(this.latency));
  }

  // Five requests in parallel, joined into one view model. HR staff see internal notes.
  getDetail(ticketId: string): Observable<HrTicketDetail> {
    return combineLatest([
      this.tickets.getTicketForHr(ticketId),
      this.tickets.getCategories(),
      this.comments.getComments(ticketId, { includeInternal: true }),
      this.tickets.getHistory(ticketId),
      this.getAgents(ticketId),
    ]).pipe(
      map(([ticket, categories, comments, history, agents]) =>
        buildHrTicketDetail(ticket, categories, comments, history, agents, this.directory, Date.now(), this.settings.slaTargets()),
      ),
    );
  }

  // Date.now() is read when the data ARRIVES, so SLA states are fresh.
  private rows$(): Observable<SupportRow[]> {
    return combineLatest([this.tickets.getAllTickets(), this.tickets.getCategories()]).pipe(
      map(([tickets, categories]) => toHrRows(tickets, categories, this.directory, Date.now(), this.settings.slaTargets())),
    );
  }
}