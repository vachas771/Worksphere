import { Ticket, TicketStatus } from './ticket.model';
import { UserRole } from './user.model';

export interface TicketComment {
  id: number;
  ticketId: string;
  authorId: number;
  authorName: string;
  authorRole: UserRole;
  message: string;
  internal: boolean; // support-only note: employees never receive these
  createdAt: string;
}

export type HistoryAction = 'created' | 'assigned' | 'status-changed' | 'reopened' | 'feedback' | 'approved' | 'rejected';

export interface TicketHistoryEntry {
  id: number;
  ticketId: string;
  action: HistoryAction;
  actor: string;
  at: string;
  fromStatus?: TicketStatus;
  toStatus?: TicketStatus;
  note?: string;
}

// What the "rate this resolution" form sends.
export interface FeedbackInput {
  rating: number;
  comment: string;
}

// The view model for the details page.
export interface TicketDetail {
  ticket: Ticket;
  categoryName: string;
  categoryIcon: string;
  comments: TicketComment[];
  history: TicketHistoryEntry[];
}