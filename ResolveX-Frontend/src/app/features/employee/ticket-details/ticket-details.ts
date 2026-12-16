import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, combineLatest, finalize, Observable, switchMap, tap, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LoadState } from '../../../models/load-state.model';
import { FeedbackInput, TicketDetail } from '../../../models/ticket-activity.model';
import { CommentService } from '../../../services/comment.service';
import { TicketDetailService } from '../../../services/ticket-detail.service';
import { TicketService } from '../../../services/ticket.service';
import { CommentForm } from '../../../shared/components/comment-form/comment-form';
import { CommentList } from '../../../shared/components/comment-list/comment-list';
import { FeedbackForm } from '../../../shared/components/feedback-form/feedback-form';
import { HistoryTimeline } from '../../../shared/components/history-timeline/history-timeline';
import { Loader } from '../../../shared/components/loader/loader';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { StarRating } from '../../../shared/components/star-rating/star-rating';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { FileSizePipe } from '../../../shared/pipes/file-size-pipe';
import { TimeAgoPipe } from '../../../shared/pipes/time-ago-pipe';
import { withLoadState } from '../../../shared/utils/load-state';
import { canComment, canGiveFeedback, canReopen, isFinished, REOPEN_WINDOW_DAYS } from '../../../shared/utils/ticket-rules';
import { notBlank } from '../../../shared/validators/auth.validators';
import { ApprovalBadge } from '../../../shared/components/approval-badge/approval-badge';
const LOADING: LoadState<TicketDetail> = { status: 'loading' };

@Component({
  selector: 'app-ticket-details',
  imports: [
    DatePipe, ReactiveFormsModule, RouterLink, StatusBadge, PriorityBadge, ApprovalBadge, Loader, CommentList, CommentForm,
    HistoryTimeline, FeedbackForm, StarRating, TimeAgoPipe, FileSizePipe,
  ],
  templateUrl: './ticket-details.html',
  styleUrl: './ticket-details.scss',
})
export class TicketDetails implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly tickets = inject(TicketService);
  private readonly details = inject(TicketDetailService);
  private readonly comments = inject(CommentService);
  private readonly destroyRef = inject(DestroyRef);

  // From the URL /employee/tickets/TKT-1042: withComponentInputBinding()
  // copies the :id route parameter into this input.
  id = input.required<string>();

  readonly user = this.auth.currentUser;
  readonly reopenDays = REOPEN_WINDOW_DAYS;

  // A signal-based query: a reference to the child component in OUR template,
  // so the parent can call its reset() method after saving.
  readonly commentForm = viewChild(CommentForm);

  // ---- Loading pipeline ----
  // FIELD ORDER: toSignal subscribes immediately, so everything load() uses
  // must be defined above `state`.
  readonly lastDetail = signal<TicketDetail | null>(null);
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  // toObservable turns the `id` signal into a stream. combineLatest re-runs
  // the load when EITHER the id changes (navigating to another ticket) or a
  // refresh is requested. switchMap cancels the load still in flight.
  readonly state = toSignal(
    combineLatest([toObservable(this.id), this.refresh$]).pipe(switchMap(([id]) => this.load(id))),
    { initialValue: LOADING },
  );

  // While a reload runs, keep showing the last good data (dimmed).
  readonly detail = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.data : this.lastDetail();
  });

  // ---- Business rules, as computed signals ----
  // `now` changes every minute, so a reopen window that expires while the
  // page is open is noticed without a refresh.
  readonly now = signal(Date.now());

  readonly isFinished = computed(() => {
    const ticket = this.detail()?.ticket;
    return !!ticket && isFinished(ticket);
  });

  readonly reopen = computed(() => {
    const d = this.detail();
    const user = this.user();
    return d && user ? canReopen(d.ticket, user.id, this.now()) : null;
  });

  readonly feedbackRule = computed(() => {
    const d = this.detail();
    const user = this.user();
    return d && user ? canGiveFeedback(d.ticket, user.id) : null;
  });

  readonly commentsOpen = computed(() => {
    const d = this.detail();
    return d ? canComment(d.ticket) : false;
  });

  // ---- UI state ----
  readonly notice = signal('');
  readonly commentBusy = signal(false);
  readonly commentError = signal('');
  readonly reopenOpen = signal(false);
  readonly reopenBusy = signal(false);
  readonly reopenError = signal('');
  readonly feedbackBusy = signal(false);
  readonly feedbackError = signal('');

  readonly reopenForm = new FormGroup({
    reason: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, Validators.minLength(10), Validators.maxLength(300)],
    }),
  });

  private clock: number | undefined;

  // ---- Lifecycle hooks ----
  ngOnInit(): void {
    this.clock = window.setInterval(() => this.now.set(Date.now()), 60_000);
  }

  // Runs when the user leaves the page. Without this, the interval would keep
  // ticking for the whole session (a memory leak).
  ngOnDestroy(): void {
    window.clearInterval(this.clock);
  }

  // ---- Actions ----
  retry(): void {
    this.refresh$.next();
  }

  get reasonInvalid(): boolean {
    const control = this.reopenForm.controls.reason;
    return control.invalid && (control.touched || control.dirty);
  }

  onComment(message: string): void {
    const user = this.user();
    const detail = this.detail();
    if (!user || !detail) return;

    this.commentError.set('');
    this.commentBusy.set(true);
    this.comments
      .addComment(detail.ticket.id, user, message)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.commentBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.commentForm()?.reset(); // parent -> child call
          this.refresh$.next();
        },
        error: (error: Error) => this.commentError.set(error.message),
      });
  }

  toggleReopen(): void {
    this.reopenOpen.update((open) => !open);
    this.reopenError.set('');
  }

  submitReopen(): void {
    const user = this.user();
    const detail = this.detail();
    if (!user || !detail) return;
    if (this.reopenForm.invalid) {
      this.reopenForm.markAllAsTouched();
      return;
    }

    this.reopenError.set('');
    this.reopenBusy.set(true);
    this.tickets
      .reopenTicket(detail.ticket.id, user, this.reopenForm.controls.reason.value)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.reopenBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.reopenOpen.set(false);
          this.reopenForm.reset();
          this.notice.set('Ticket reopened. The support team will pick it up again.');
          this.refresh$.next();
        },
        error: (error: Error) => this.reopenError.set(error.message),
      });
  }

  onFeedback(input: FeedbackInput): void {
    const user = this.user();
    const detail = this.detail();
    if (!user || !detail) return;

    this.feedbackError.set('');
    this.feedbackBusy.set(true);
    this.tickets
      .submitFeedback(detail.ticket.id, user, input)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.feedbackBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.notice.set('Thank you for your feedback.');
          this.refresh$.next();
        },
        error: (error: Error) => this.feedbackError.set(error.message),
      });
  }

  // ---- Internals ----
  private load(id: string): Observable<LoadState<TicketDetail>> {
    // A different ticket: forget the old one, so it is not shown while loading.
    if (this.lastDetail()?.ticket.id !== id) {
      this.lastDetail.set(null);
    }

    const user = this.auth.currentUser();
    const source$: Observable<TicketDetail> = user
      ? this.details.getDetail(id, user.id)
      : throwError(() => new Error('You need to sign in to view this ticket.'));

    return source$.pipe(
      tap((detail) => this.lastDetail.set(detail)),
      withLoadState(),
    );
  }
}