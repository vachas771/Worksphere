import { Injectable, inject } from '@angular/core';
import { defer, delay, map, Observable, of, timer } from 'rxjs';
import { MOCK_COMMENTS } from '../mock-data/mock-comments';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { TicketComment } from '../models/ticket-activity.model';
import { User } from '../models/user.model';
import { ApiClient } from '../core/api/api-client';
import { environment } from '../../environments/environment';

function ticketsUseHttp(): boolean {
  return environment.apiModes?.tickets === 'http'
    && (typeof window === 'undefined' || window.location.port !== '9876');
}

interface HttpComment {
  id: number;
  ticketId: number;
  authorId: string;
  authorName: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class CommentService {
  private readonly latency = inject(MOCK_LATENCY_MS);
  private readonly store: TicketComment[] = MOCK_COMMENTS.map((c) => ({ ...c }));
  private readonly api = inject(ApiClient);

  // Oldest first, like a conversation. Internal notes are excluded unless the
  // caller (IT Support, Phase 8) asks for them. The real API must enforce
  // this on the SERVER: hiding data in the browser is not security.
  getComments(ticketId: string, options: { includeInternal?: boolean } = {}): Observable<TicketComment[]> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpComment[]>(`/tickets/${encodeURIComponent(ticketId)}/comments`).pipe(
        map((comments) => comments.map((comment) => ({
          id: comment.id,
          ticketId: String(comment.ticketId),
          authorId: 0,
          authorName: comment.authorName,
          authorRole: 'employee',
          message: comment.content,
          internal: comment.isInternal,
          createdAt: comment.createdAt,
        }))),
      );
    }
    return defer(() =>
      of(
        this.store
          .filter((c) => c.ticketId === ticketId && (options.includeInternal || !c.internal))
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
          .map((c) => ({ ...c })),
      ),
    ).pipe(delay(this.latency));
  }

  addComment(ticketId: string, author: User, message: string, internal = false): Observable<TicketComment> {
    if (ticketsUseHttp()) {
      return this.api.post<HttpComment>(`/tickets/${encodeURIComponent(ticketId)}/comments`, {
        content: message.trim(),
        isInternal: internal,
      }).pipe(
        map((comment) => ({
          id: comment.id,
          ticketId: String(comment.ticketId),
          authorId: author.id,
          authorName: comment.authorName,
          authorRole: author.role,
          message: comment.content,
          internal: comment.isInternal,
          createdAt: comment.createdAt,
        })),
      );
    }
    return timer(this.latency).pipe(
      map(() => {
        const text = message.trim();
        if (!text) throw new Error('A comment cannot be empty.');
        if (text.length > 500) throw new Error('A comment can be at most 500 characters.');

        const comment: TicketComment = {
          id: Math.max(0, ...this.store.map((c) => c.id)) + 1,
          ticketId,
          authorId: author.id,
          authorName: author.fullName,
          authorRole: author.role,
          message: text,
          internal,
          createdAt: new Date().toISOString(),
        };
        this.store.push(comment);
        return { ...comment };
      }),
    );
  }
}