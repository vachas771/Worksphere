import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, combineLatest, finalize, Observable, switchMap, tap, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LoadState } from '../../../models/load-state.model';
import { SupportTicketDetail } from '../../../models/support.model';
import { TICKET_STATUS_LABELS, TicketStatus } from '../../../models/ticket.model';
import { CommentService } from '../../../services/comment.service';
import { SupportService } from '../../../services/support.service';
import { TicketService } from '../../../services/ticket.service';
import { CommentForm } from '../../../shared/components/comment-form/comment-form';
import { CommentList } from '../../../shared/components/comment-list/comment-list';
import { HistoryTimeline } from '../../../shared/components/history-timeline/history-timeline';
import { Loader } from '../../../shared/components/loader/loader';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { SlaBadge } from '../../../shared/components/sla-badge/sla-badge';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { FileSizePipe } from '../../../shared/pipes/file-size-pipe';
import { TimeAgoPipe } from '../../../shared/pipes/time-ago-pipe';
import { withLoadState } from '../../../shared/utils/load-state';
import { allowedNextStatuses, canAssign, canChangeStatus, MIN_NOTE_LENGTH, noteRequiredFor } from '../../../shared/utils/staff-rules';
import { canComment } from '../../../shared/utils/ticket-rules';
import { notBlank } from '../../../shared/validators/auth.validators';

const LOADING: LoadState<SupportTicketDetail> = { status: 'loading' };

type CommentMode = 'public' | 'internal';

@Component({
  selector: 'app-ticket-management',
  imports: [
    DatePipe, ReactiveFormsModule, RouterLink, StatusBadge, PriorityBadge, SlaBadge, Loader,
    CommentList, CommentForm, HistoryTimeline, FileSizePipe, TimeAgoPipe,
  ],
  templateUrl: './ticket-management.html',
  styleUrl: './ticket-management.scss',
})
export class TicketManagement {
  private readonly auth = inject(AuthService);
  private readonly support = inject(SupportService);
  private readonly tickets = inject(TicketService);
  private readonly comments = inject(CommentService);
  private readonly destroyRef = inject(DestroyRef);

  // From /support/tickets/TKT-1042 through withComponentInputBinding().
  id = input.required<string>();

  readonly user = this.auth.currentUser;
  readonly statusLabels = TICKET_STATUS_LABELS;
  readonly minNote = MIN_NOTE_LENGTH;
  readonly commentForm = viewChild(CommentForm);

  // ---- Loading pipeline (same shape as Phase 7) ----
  readonly lastDetail = signal<SupportTicketDetail | null>(null);
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  readonly state = toSignal(
    combineLatest([toObservable(this.id), this.refresh$]).pipe(switchMap(([id]) => this.load(id))),
    { initialValue: LOADING },
  );

  readonly detail = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.data : this.lastDetail();
  });

  // ---- Business rules as computed signals ----
  readonly assignRule = computed(() => {
    const d = this.detail();
    const user = this.user();
    return d && user ? canAssign(d.row.ticket, user) : null;
  });

  readonly statusRule = computed(() => {
    const d = this.detail();
    const user = this.user();
    return d && user ? canChangeStatus(d.row.ticket, user) : null;
  });

  readonly nextStatuses = computed(() => {
    const d = this.detail();
    return d ? allowedNextStatuses(d.row.ticket) : [];
  });

  readonly isMine = computed(() => {
    const d = this.detail();
    const user = this.user();
    return !!d && !!user && d.row.ticket.assignedAgent === user.fullName;
  });

  readonly commentsOpen = computed(() => {
    const d = this.detail();
    return d ? canComment(d.row.ticket) : false;
  });

  // ---- Comment mode: reply to the employee, or a private note ----
  readonly mode = signal<CommentMode>('public');
  readonly formLabels = computed(() =>
    this.mode() === 'internal'
      ? { label: 'Internal note', placeholder: 'Only IT staff can see this note…', submit: 'Save note' }
      : { label: 'Reply to employee', placeholder: 'Write a message the employee will see…', submit: 'Send reply' },
  );

  // ---- Forms ----
  readonly assignForm = new FormGroup({
    agent: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly statusForm = new FormGroup({
    status: new FormControl<TicketStatus | ''>('', { nonNullable: true, validators: [Validators.required] }),
    note: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(300)] }),
  });

  private readonly selectedStatus = toSignal(this.statusForm.controls.status.valueChanges, {
    initialValue: '' as TicketStatus | '',
  });
  readonly noteRequired = computed(() => {
    const status = this.selectedStatus();
    return status !== '' && noteRequiredFor(status);
  });

  // ---- UI state ----
  readonly notice = signal('');
  readonly commentBusy = signal(false);
  readonly commentError = signal('');
  readonly assignBusy = signal(false);
  readonly assignError = signal('');
  readonly statusBusy = signal(false);
  readonly statusError = signal('');

  constructor() {
    // CONDITIONAL VALIDATION: each time the status changes, the note field
    // gets a different set of validators.
    this.statusForm.controls.status.valueChanges.pipe(takeUntilDestroyed()).subscribe((status) => {
      const note = this.statusForm.controls.note;
      note.setValidators(
        status !== '' && noteRequiredFor(status)
          ? [Validators.required, notBlank, Validators.minLength(MIN_NOTE_LENGTH), Validators.maxLength(300)]
          : [Validators.maxLength(300)],
      );
      note.updateValueAndValidity(); // apply the new rules now
    });
  }

  get statusInvalid(): boolean {
    const control = this.statusForm.controls.status;
    return control.invalid && (control.touched || control.dirty);
  }

  get noteInvalid(): boolean {
    const control = this.statusForm.controls.note;
    return control.invalid && (control.touched || control.dirty);
  }

  get agentInvalid(): boolean {
    const control = this.assignForm.controls.agent;
    return control.invalid && (control.touched || control.dirty);
  }

  // ---- Actions ----
  retry(): void {
    this.refresh$.next();
  }

  assignToMe(): void {
    const user = this.user();
    if (user) this.assign(user.fullName);
  }

  onAssignSubmit(): void {
    if (this.assignForm.invalid) {
      this.assignForm.markAllAsTouched();
      return;
    }
    this.assign(this.assignForm.controls.agent.value);
  }

  onStatusSubmit(): void {
    const user = this.user();
    const detail = this.detail();
    if (!user || !detail) return;
    if (this.statusForm.invalid) {
      this.statusForm.markAllAsTouched();
      return;
    }

    const { status, note } = this.statusForm.getRawValue();
    if (status === '') return; // narrows the type for the code below

    this.statusError.set('');
    this.statusBusy.set(true);
    this.tickets
      .changeStatus(detail.row.ticket.id, status, user, note)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.statusBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.notice.set(`Status updated to ${TICKET_STATUS_LABELS[status]}.`);
          this.statusForm.reset();
          this.refresh$.next();
        },
        error: (error: Error) => this.statusError.set(error.message),
      });
  }

  onComment(message: string): void {
    const user = this.user();
    const detail = this.detail();
    if (!user || !detail) return;

    const internal = this.mode() === 'internal';
    this.commentError.set('');
    this.commentBusy.set(true);
    this.comments
      .addComment(detail.row.ticket.id, user, message, internal)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.commentBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.commentForm()?.reset(); // parent -> child call
          this.notice.set(internal ? 'Internal note saved.' : 'Reply sent to the employee.');
          this.refresh$.next();
        },
        error: (error: Error) => this.commentError.set(error.message),
      });
  }

  // ---- Internals ----
  private assign(agent: string): void {
    const user = this.user();
    const detail = this.detail();
    if (!user || !detail) return;

    this.assignError.set('');
    this.assignBusy.set(true);
    this.tickets
      .assignTicket(detail.row.ticket.id, agent, user)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.assignBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.notice.set(`Ticket assigned to ${agent}.`);
          this.assignForm.reset();
          this.refresh$.next();
        },
        error: (error: Error) => this.assignError.set(error.message),
      });
  }

  private load(id: string): Observable<LoadState<SupportTicketDetail>> {
    if (this.lastDetail()?.row.ticket.id !== id) {
      this.lastDetail.set(null); // a different ticket: do not show the old one while loading
    }

    const source$: Observable<SupportTicketDetail> = this.user()
      ? this.support.getDetail(id)
      : throwError(() => new Error('You need to sign in to view this ticket.'));

    return source$.pipe(
      tap((detail) => this.lastDetail.set(detail)),
      withLoadState(),
    );
  }
}