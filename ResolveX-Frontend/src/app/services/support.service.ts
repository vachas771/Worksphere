import { Injectable, inject } from '@angular/core';
import { combineLatest, delay, map, Observable, of, defer } from 'rxjs';
import { UserStore } from './user-store';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { MOCK_USERS } from '../mock-data/mock-users';
import { SupportAgent, SupportDashboard, SupportQuery, SupportRow, SupportTicketDetail } from '../models/support.model';
import { Page } from '../models/ticket-query.model';
import { applySupportQuery, buildSupportDashboard, buildSupportTicketDetail, toSupportRows } from '../shared/utils/support-query';
import { CommentService } from './comment.service';
import { TicketService } from './ticket.service';
import { SettingsStore } from './settings-store';

@Injectable({ providedIn: 'root' })
export class SupportService {
  private readonly tickets = inject(TicketService);
  private readonly comments = inject(CommentService);
  private readonly latency = inject(MOCK_LATENCY_MS);
  private readonly users = inject(UserStore);
  private readonly settings = inject(SettingsStore);

  // id -> name, so lists can show who raised a ticket.
  private readonly directory = new Map(MOCK_USERS.map((u) => [u.id, u.fullName]));

  getDashboard(agentName: string): Observable<SupportDashboard> {
    return this.rows$().pipe(map((rows) => buildSupportDashboard(rows, agentName)));
  }

  queryTickets(agentName: string, query: SupportQuery): Observable<Page<SupportRow>> {
    return this.rows$().pipe(map((rows) => applySupportQuery(rows, query, agentName)));
  }

  getAgents(ticketId?: string): Observable<SupportAgent[]> {
    if (ticketId) return this.tickets.getAssignableStaff(ticketId, 'support');
    return defer(() => of(this.users.agentsFor('support'))).pipe(delay(this.latency));
  }

  // Five requests in parallel, joined into one view model. Support is the
  // only role that asks for internal notes.
  getDetail(ticketId: string): Observable<SupportTicketDetail> {
    return combineLatest([
      this.tickets.getTicketForStaff(ticketId),
      this.tickets.getCategories(),
      this.comments.getComments(ticketId, { includeInternal: true }),
      this.tickets.getHistory(ticketId),
      this.getAgents(ticketId),
    ]).pipe(
      map(([ticket, categories, comments, history, agents]) =>
        buildSupportTicketDetail(ticket, categories, comments, history, agents, this.directory, Date.now())),
    );
  }

  // `Date.now()` is read when the data ARRIVES, so SLA states are fresh.
  private rows$(): Observable<SupportRow[]> {
    return combineLatest([this.tickets.getAllTickets(), this.tickets.getCategories()]).pipe(
      map(([tickets, categories]) => toSupportRows(tickets, categories, this.directory, Date.now(), this.settings.slaTargets())),
    );
  }
}