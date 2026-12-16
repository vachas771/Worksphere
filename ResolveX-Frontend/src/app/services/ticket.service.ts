import { Injectable, inject } from '@angular/core';
import { combineLatest, defer, delay, map, Observable, of, switchMap, timer } from 'rxjs';
import { UserStore } from './user-store'; 
import { MOCK_HISTORY } from '../mock-data/mock-history';
import { MOCK_HR_HISTORY, MOCK_HR_TICKETS } from '../mock-data/mock-hr-tickets';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { MOCK_SUPPORT_HISTORY, MOCK_SUPPORT_TICKETS } from '../mock-data/mock-support-tickets';
import { CategoryStore } from './category-store';
import { MOCK_TICKETS } from '../mock-data/mock-tickets';
import { ApprovalDecision } from '../models/hr.model';
import { SupportAgent } from '../models/support.model';
import { FeedbackInput, TicketHistoryEntry } from '../models/ticket-activity.model';
import { TicketPage, TicketQuery } from '../models/ticket-query.model';
import { CreateTicketRequest, Ticket, TICKET_STATUS_LABELS, TicketCategory, TicketPriority, TicketStatus, isCategoryActive } from '../models/ticket.model';
import { User } from '../models/user.model';
import {
  allowedNextStatusesHr, APPROVAL_GATED_STATUSES, canAssignHr, canChangeStatusHr, canDecideApproval, isApprovalPending,
} from '../shared/utils/hr-rules';
import {
  allowedNextStatuses, AUTO_ASSIGN_STATUSES, canAssign, canChangeStatus, MIN_NOTE_LENGTH, noteRequiredFor,
} from '../shared/utils/staff-rules';
import { applyTicketQuery } from '../shared/utils/ticket-query';
import { canGiveFeedback, canReopen, RuleResult } from '../shared/utils/ticket-rules';
import { ApiClient } from '../core/api/api-client';
import { environment } from '../../environments/environment';

function ticketsUseHttp(): boolean {
  return environment.apiModes?.tickets === 'http'
    && (typeof window === 'undefined' || window.location.port !== '9876');
}

interface HttpCategory {
  id: number;
  name: string;
  departmentName: string;
  isActive: boolean;
}
interface HttpTicket {
  id: number;
  ticketNumber: string;
  title: string;
  description?: string;
  categoryId?: number;
  categoryName: string;
  departmentName: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Created' | 'PendingAssignment' | 'Assigned' | 'InProgress' | 'OnHold' | 'Resolved' | 'Closed' | 'Reopened';
  createdByUserId?: string;
  createdByName: string;
  assignedToName?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  assetTag?: string | null;
}
interface HttpPagedTickets {
  items: HttpTicket[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
interface HttpHistory {
  id: number;
  action: 'Created' | 'StatusChanged' | 'Assigned' | 'PriorityChanged' | 'CommentAdded' | 'AttachmentAdded' | 'Reopened' | 'Closed' | 'FeedbackSubmitted';
  oldValue?: string | null;
  newValue?: string | null;
  notes?: string | null;
  changedByName: string;
  createdAt: string;
}
interface HttpAssignableStaff {
  id: string;
  fullName: string;
}

function httpStatus(value: HttpTicket['status']): TicketStatus {
  const values: Record<HttpTicket['status'], TicketStatus> = {
    Created: 'created', PendingAssignment: 'pending-assignment', Assigned: 'assigned',
    InProgress: 'in-progress', OnHold: 'on-hold', Resolved: 'resolved', Closed: 'closed', Reopened: 'reopened',
  };
  return values[value] ?? 'created';
}
function httpPriority(value: HttpTicket['priority']): TicketPriority {
  return value.toLowerCase() as TicketPriority;
}
function mapHttpTicket(value: HttpTicket): Ticket {
  return {
    id: String(value.id), title: value.title, description: value.description ?? '',
    categoryId: value.categoryId ?? 0, department: value.departmentName,
    priority: httpPriority(value.priority), status: httpStatus(value.status),
    requesterId: 0, requesterName: value.createdByName,
    assignedAgent: value.assignedToName ?? null, createdAt: value.createdAt,
    updatedAt: value.updatedAt ?? value.createdAt, relatedAsset: value.assetTag ?? undefined,
  };
}
  



@Injectable({ providedIn: 'root' })
export class TicketService {
  private readonly latency = inject(MOCK_LATENCY_MS);
  private readonly users = inject(UserStore);
  private readonly categoryStore = inject(CategoryStore);
  private readonly api = inject(ApiClient);

  // The in-memory "database": copies, so the mock files never change.
  private readonly store: Ticket[] = [...MOCK_TICKETS, ...MOCK_SUPPORT_TICKETS, ...MOCK_HR_TICKETS].map((t) => ({ ...t }));
  private readonly historyStore: TicketHistoryEntry[] = [...MOCK_HISTORY, ...MOCK_SUPPORT_HISTORY, ...MOCK_HR_HISTORY].map(
    (h) => ({ ...h }),
  );

  // ===================== Employee side (Phases 5 to 7) =====================

  getTicketsForUser(userId: number): Observable<Ticket[]> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpPagedTickets>('/tickets/my', { page: 1, pageSize: 100 }).pipe(
        map((page) => page.items.map(mapHttpTicket)),
      );
    }
    return defer(() => of(this.store.filter((t) => t.requesterId === userId).map((t) => ({ ...t })))).pipe(
      delay(this.latency),
    );
  }

  getCategories(): Observable<TicketCategory[]> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpCategory[]>('/categories').pipe(
        map((categories) => categories.map((category) => ({
          id: category.id,
          name: category.name,
          icon: 'bi-tag',
          team: /human|hr/i.test(category.departmentName) ? 'hr' : 'it',
          department: category.departmentName,
          requiresApproval: false,
          active: category.isActive,
        }))),
      );
    }
    // defer(): read the store when someone SUBSCRIBES, so edits made on the admin pages show up.
    return defer(() => of(this.categoryStore.all())).pipe(delay(this.latency));
  }

  queryTickets(userId: number, query: TicketQuery): Observable<TicketPage> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpPagedTickets>('/tickets/my', {
        status: query.status === 'all' ? null : this.toHttpStatus(query.status),
        priority: query.priority === 'all' ? null : this.toHttpPriority(query.priority),
        search: query.search || null,
        sortBy: query.sortField === 'createdAt' ? 'createdAt' : query.sortField,
        sortDirection: query.sortDirection,
        page: query.page,
        pageSize: query.pageSize,
      }).pipe(map((page) => ({
        items: page.items.map((item) => ({ ticket: mapHttpTicket(item), categoryName: item.categoryName })),
        total: page.totalCount,
        page: page.page,
        pageSize: page.pageSize,
        totalPages: page.totalPages,
      })));
    }
    return combineLatest([this.getTicketsForUser(userId), this.getCategories()]).pipe(
      map(([tickets, categories]) => applyTicketQuery(tickets, categories, query)),
    );
  }

  // `delay` postpones values but NOT errors, so anything that can fail uses
  // timer + map: throwing inside map becomes a proper error after the wait.
  getTicketById(id: string, userId: number): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpTicket>(`/tickets/${encodeURIComponent(id)}`).pipe(map(mapHttpTicket));
    }
    return timer(this.latency).pipe(
      map(() => {
        const ticket = this.store.find((t) => t.id === id && t.requesterId === userId);
        if (!ticket) {
          throw new Error('Ticket not found. It may not exist, or it may belong to someone else.');
        }
        return { ...ticket };
      }),
    );
  }

  getHistory(ticketId: string): Observable<TicketHistoryEntry[]> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpHistory[]>(`/tickets/${encodeURIComponent(ticketId)}/history`).pipe(
        map((history) => history.map((entry) => ({
          id: entry.id,
          ticketId,
          action: this.toHistoryAction(entry.action),
          actor: entry.changedByName,
          at: entry.createdAt,
          fromStatus: entry.oldValue ? this.fromStatusName(entry.oldValue) : undefined,
          toStatus: entry.newValue ? this.fromStatusName(entry.newValue) : undefined,
          note: entry.notes ?? entry.newValue ?? undefined,
        }))),
      );
    }
    return defer(() => of(this.historyStore.filter((h) => h.ticketId === ticketId).map((h) => ({ ...h })))).pipe(
      delay(this.latency),
    );
  }

  createTicket(request: CreateTicketRequest, requesterId: number, requesterName = 'Requester'): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.api.post<HttpTicket>('/tickets', {
        title: request.title,
        description: request.description,
        categoryId: request.categoryId,
        priority: this.toHttpPriority(request.priority),
      }).pipe(map(mapHttpTicket));
    }
    return timer(this.latency).pipe(
      map(() => {
        const category = this.categoryStore.findById(request.categoryId);
        if (!category || !isCategoryActive(category)) throw new Error('Please choose an active category.');
        const now = new Date().toISOString();
        const needsApproval = category.requiresApproval;
        const ticket: Ticket = {
          id: this.nextId(),
          title: request.title,
          description: request.description,
          categoryId: request.categoryId,
          department: request.department,
          priority: request.priority,
          status: 'created',
          requesterId,
          requesterName,
          assignedAgent: null,
          createdAt: now,
          updatedAt: now,
          relatedAsset: request.relatedAsset || undefined,
          attachments: request.files.map((file) => ({ name: file.name, size: file.size })),
          approval: needsApproval ? { state: 'pending' } : undefined, // categories like ID cards start "awaiting approval"
        };
        this.store.unshift(ticket);
        this.addHistory({ ticketId: ticket.id, action: 'created', actor: requesterName, at: now, toStatus: 'created' });
        return { ...ticket };
      }),
    );
  }

  reopenTicket(ticketId: string, user: User, reason: string): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.api.post<HttpTicket>(`/tickets/${encodeURIComponent(ticketId)}/reopen`, { reason }).pipe(map(mapHttpTicket));
    }
    return timer(this.latency).pipe(
      map(() => {
        const ticket = this.findOwned(ticketId, user.id);
        const verdict = canReopen(ticket, user.id);
        if (!verdict.allowed) throw new Error(verdict.reason);

        const note = reason.trim();
        if (!note) throw new Error('Please explain why you are reopening this ticket.');

        const from = ticket.status;
        const now = new Date().toISOString();
        ticket.status = 'reopened';
        ticket.updatedAt = now;
        ticket.feedback = undefined; // allow a fresh rating after the next resolution
        this.addHistory({ ticketId, action: 'reopened', actor: user.fullName, at: now, fromStatus: from, toStatus: 'reopened', note });
        return { ...ticket };
      }),
    );
  }

  submitFeedback(ticketId: string, user: User, input: FeedbackInput): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.api.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/feedback`, {
        rating: input.rating,
        comments: input.comment,
      }).pipe(switchMap(() => this.getTicketById(ticketId, user.id)));
    }
    return timer(this.latency).pipe(
      map(() => {
        const ticket = this.findOwned(ticketId, user.id);
        const verdict = canGiveFeedback(ticket, user.id);
        if (!verdict.allowed) throw new Error(verdict.reason);
        if (input.rating < 1 || input.rating > 5) throw new Error('Rating must be between 1 and 5.');

        const at = new Date().toISOString();
        ticket.feedback = { rating: input.rating, comment: input.comment.trim(), submittedAt: at };
        this.addHistory({ ticketId, action: 'feedback', actor: user.fullName, at, note: `Rated ${input.rating} out of 5` });
        return { ...ticket };
      }),
    );
  }

  // ===================== Shared staff reads =====================

  getAllTickets(): Observable<Ticket[]> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpPagedTickets>('/tickets', { page: 1, pageSize: 100 }).pipe(
        map((page) => page.items.map(mapHttpTicket)),
      );
    }
    return defer(() => of(this.store.map((t) => ({ ...t })))).pipe(delay(this.latency));
  }

  // ===================== IT Support (Phase 8) =====================
  // Phase 14 turns these into HTTP calls. The permission rules run again on
  // the server, because anything checked only in the browser can be bypassed.

  getTicketForStaff(id: string): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpTicket>(`/tickets/${encodeURIComponent(id)}`).pipe(map(mapHttpTicket));
    }
    return timer(this.latency).pipe(map(() => ({ ...this.findForSupport(id) })));
  }

  getAssignableStaff(ticketId: string, team: 'support' | 'hr'): Observable<SupportAgent[]> {
    if (ticketsUseHttp()) {
      return this.api
        .get<HttpAssignableStaff[]>(`/tickets/${encodeURIComponent(ticketId)}/assignable-staff`)
        .pipe(map((agents) => agents.map((agent) => ({ id: agent.id, fullName: agent.fullName }))));
    }
    return defer(() => of(this.users.agentsFor(team))).pipe(delay(this.latency));
  }

  assignTicket(ticketId: string, agentName: string, actor: User): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.assignOverHttp(ticketId, agentName, 'support');
    }
    return timer(this.latency).pipe(
      map(() => {
        const ticket = this.findForSupport(ticketId);
        return this.applyAssignment(ticket, agentName, actor, canAssign(ticket, actor), this.users.agentsFor('support'));
      }),
    );
  }

  changeStatus(ticketId: string, to: TicketStatus, actor: User, note: string): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.api.put<HttpTicket>(`/tickets/${encodeURIComponent(ticketId)}/status`, {
        status: this.toHttpStatus(to),
        notes: to === 'on-hold' ? note : null,
        resolutionNotes: to === 'resolved' ? note : null,
      }).pipe(map(mapHttpTicket));
    }
    return timer(this.latency).pipe(
      map(() => {
        const ticket = this.findForSupport(ticketId);
        return this.applyStatusChange(ticket, to, actor, note, canChangeStatus(ticket, actor), allowedNextStatuses(ticket));
      }),
    );
  }
    // How many tickets (any status) were raised in a category. Phase 14: the server counts.
  countInCategory(categoryId: number): number {
    return this.store.filter((t) => t.categoryId === categoryId).length;
  }

  // ===================== HR and Administration (Phase 9) =====================

  getTicketForHr(id: string): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.api.get<HttpTicket>(`/tickets/${encodeURIComponent(id)}`).pipe(map(mapHttpTicket));
    }
    return timer(this.latency).pipe(map(() => ({ ...this.findForHr(id) })));
  }

  assignHrTicket(ticketId: string, agentName: string, actor: User): Observable<Ticket> {
    if (ticketsUseHttp()) {
      return this.assignOverHttp(ticketId, agentName, 'hr');
    }
    return timer(this.latency).pipe(
      map(() => {
        const ticket = this.findForHr(ticketId);
        return this.applyAssignment(ticket, agentName, actor, canAssignHr(ticket, actor), this.users.agentsFor('hr'));
      }),
    );
  }

  changeHrStatus(ticketId: string, to: TicketStatus, actor: User, note: string): Observable<Ticket> {
    return timer(this.latency).pipe(
      map(() => {
        const ticket = this.findForHr(ticketId);
        const verdict = canChangeStatusHr(ticket, actor);
        // A clearer message than "cannot move from X to Y" for the approval gate.
        if (verdict.allowed && isApprovalPending(ticket) && APPROVAL_GATED_STATUSES.includes(to)) {
          throw new Error('This request needs approval first. Approve it before starting work.');
        }
        return this.applyStatusChange(ticket, to, actor, note, verdict, allowedNextStatusesHr(ticket));
      }),
    );
  }

  // Approve (any note) or reject (a reason of 10+ characters, which closes the request).
  decideApproval(ticketId: string, decision: ApprovalDecision, actor: User, note: string): Observable<Ticket> {
    return timer(this.latency).pipe(
      map(() => {
        const ticket = this.findForHr(ticketId);
        const verdict = canDecideApproval(ticket, actor);
        if (!verdict.allowed) throw new Error(verdict.reason);

        const text = note.trim();
        if (decision === 'rejected' && text.length < MIN_NOTE_LENGTH) {
          throw new Error(`Please give a reason of at least ${MIN_NOTE_LENGTH} characters.`);
        }

        const from = ticket.status;
        const now = new Date().toISOString();
        ticket.approval = { state: decision, decidedBy: actor.fullName, decidedAt: now, note: text || undefined };
        ticket.updatedAt = now;
        if (decision === 'rejected') ticket.status = 'closed';

        this.addHistory({
          ticketId, action: decision, actor: actor.fullName, at: now,
          fromStatus: from, toStatus: ticket.status, note: text || undefined,
        });
        return { ...ticket };
      }),
    );
  }

  // ===================== Internals =====================

  private toHttpStatus(status: TicketStatus): HttpTicket['status'] {
    const values: Record<TicketStatus, HttpTicket['status']> = {
      created: 'Created', 'pending-assignment': 'PendingAssignment', assigned: 'Assigned',
      'in-progress': 'InProgress', 'on-hold': 'OnHold', resolved: 'Resolved', closed: 'Closed', reopened: 'Reopened',
    };
    return values[status];
  }
  private toHttpPriority(priority: TicketPriority): HttpTicket['priority'] {
    const values: Record<TicketPriority, HttpTicket['priority']> = {
      low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical',
    };
    return values[priority];
  }
  private toHistoryAction(action: HttpHistory['action']): TicketHistoryEntry['action'] {
    const values: Partial<Record<HttpHistory['action'], TicketHistoryEntry['action']>> = {
      Created: 'created', Assigned: 'assigned', StatusChanged: 'status-changed',
      Reopened: 'reopened', FeedbackSubmitted: 'feedback',
    };
    return values[action] ?? 'status-changed';
  }
  private fromStatusName(value: string): TicketStatus {
    const normalized = value.replace(/[\s_-]/g, '').toLowerCase();
    const values: Record<string, TicketStatus> = {
      created: 'created', pendingassignment: 'pending-assignment', assigned: 'assigned',
      inprogress: 'in-progress', onhold: 'on-hold', resolved: 'resolved', closed: 'closed', reopened: 'reopened',
    };
    return values[normalized] ?? 'created';
  }

  private assignOverHttp(ticketId: string, agentName: string, team: 'support' | 'hr'): Observable<Ticket> {
    return this.getAssignableStaff(ticketId, team).pipe(
      switchMap((agents) => {
        const agent = agents.find((item) => item.fullName === agentName);
        if (!agent) throw new Error('Please choose a valid support agent.');
        return this.api.post<HttpTicket>(`/tickets/${encodeURIComponent(ticketId)}/assign`, {
          assigneeUserId: String(agent.id),
        });
      }),
      map(mapHttpTicket),
    );
  }

  // Shared by IT and HR: only the permission verdict and the agent list differ.
  private applyAssignment(ticket: Ticket, agentName: string, actor: User, verdict: RuleResult, agents: SupportAgent[]): Ticket {
    if (!verdict.allowed) throw new Error(verdict.reason);
    if (!agents.some((a) => a.fullName === agentName)) throw new Error('Please choose a valid support agent.');

    const previous = ticket.assignedAgent;
    if (previous === agentName) throw new Error(`This ticket is already assigned to ${agentName}.`);

    const from = ticket.status;
    const to: TicketStatus = AUTO_ASSIGN_STATUSES.includes(from) ? 'assigned' : from;
    const now = new Date().toISOString();
    ticket.assignedAgent = agentName;
    ticket.status = to;
    ticket.updatedAt = now;
    this.addHistory({
      ticketId: ticket.id, action: 'assigned', actor: actor.fullName, at: now, fromStatus: from, toStatus: to,
      note: previous ? `Reassigned from ${previous} to ${agentName}.` : `Assigned to ${agentName}.`,
    });
    return { ...ticket };
  }

  private applyStatusChange(
    ticket: Ticket, to: TicketStatus, actor: User, note: string, verdict: RuleResult, allowedNext: TicketStatus[],
  ): Ticket {
    if (!verdict.allowed) throw new Error(verdict.reason);

    const from = ticket.status;
    if (!allowedNext.includes(to)) {
      throw new Error(`A ticket cannot move from ${TICKET_STATUS_LABELS[from]} to ${TICKET_STATUS_LABELS[to]}.`);
    }

    const text = note.trim();
    if (noteRequiredFor(to) && text.length < MIN_NOTE_LENGTH) {
      throw new Error(`Please add a note of at least ${MIN_NOTE_LENGTH} characters.`);
    }

    const now = new Date().toISOString();
    ticket.status = to;
    ticket.updatedAt = now;
    this.addHistory({ ticketId: ticket.id, action: 'status-changed', actor: actor.fullName, at: now, fromStatus: from, toStatus: to, note: text || undefined });
    return { ...ticket };
  }

  private findOwned(id: string, userId: number): Ticket {
    const ticket = this.store.find((t) => t.id === id && t.requesterId === userId);
    if (!ticket) throw new Error('Ticket not found.');
    return ticket;
  }

  private findForSupport(id: string): Ticket {
    const itCategories = this.categoryStore.idsOf('it');
    const ticket = this.store.find((t) => t.id === id && itCategories.has(t.categoryId));
    if (!ticket) throw new Error('Ticket not found in the IT queue.');
    return ticket;
  }

  private findForHr(id: string): Ticket {
    const hrCategories = this.categoryStore.idsOf('hr');
    const ticket = this.store.find((t) => t.id === id && hrCategories.has(t.categoryId));
    if (!ticket) throw new Error('Ticket not found in the HR queue.');
    return ticket;
  }

  private addHistory(entry: Omit<TicketHistoryEntry, 'id'>): void {
    const id = Math.max(0, ...this.historyStore.map((h) => h.id)) + 1;
    this.historyStore.push({ id, ...entry });
  }

  private nextId(): string {
    const highest = Math.max(...this.store.map((t) => Number(t.id.replace('TKT-', ''))));
    return `TKT-${highest + 1}`;
  }
}