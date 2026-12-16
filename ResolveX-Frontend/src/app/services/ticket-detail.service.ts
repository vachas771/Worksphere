import { Injectable, inject } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';
import { TicketComment, TicketDetail, TicketHistoryEntry } from '../models/ticket-activity.model';
import { Ticket, TicketCategory } from '../models/ticket.model';
import { CommentService } from './comment.service';
import { TicketService } from './ticket.service';

// PURE: joins four separate answers into the one object the page needs.
export function buildTicketDetail(
  ticket: Ticket,
  categories: TicketCategory[],
  comments: TicketComment[],
  history: TicketHistoryEntry[],
): TicketDetail {
  const category = categories.find((c) => c.id === ticket.categoryId);
  return {
    ticket,
    categoryName: category?.name ?? 'Other',
    categoryIcon: category?.icon ?? 'bi-tag',
    comments,
    history,
  };
}

@Injectable({ providedIn: 'root' })
export class TicketDetailService {
  private readonly tickets = inject(TicketService);
  private readonly comments = inject(CommentService);

  // Four requests run in PARALLEL. If the ticket lookup fails, combineLatest
  // errors straight away and the other results are discarded.
  getDetail(ticketId: string, userId: number): Observable<TicketDetail> {
    return combineLatest([
      this.tickets.getTicketById(ticketId, userId),
      this.tickets.getCategories(),
      this.comments.getComments(ticketId),
      this.tickets.getHistory(ticketId),
    ]).pipe(map(([ticket, categories, comments, history]) => buildTicketDetail(ticket, categories, comments, history)));
  }
}