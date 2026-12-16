import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map, Observable, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DEFAULT_TICKET_QUERY, TicketPage, TicketQuery, TicketSortField } from '../../../models/ticket-query.model';
import {
  TICKET_PRIORITIES, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS, TICKET_STATUSES, TicketPriority, TicketStatus,
} from '../../../models/ticket.model';
import { TicketService } from '../../../services/ticket.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Pagination } from '../../../shared/components/pagination/pagination';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { createPagedList } from '../../../shared/utils/list-state';



@Component({
  selector: 'app-my-tickets',
  imports: [ReactiveFormsModule, DatePipe, RouterLink, PageHeader, StatusBadge, PriorityBadge, Pagination, Loader],
  templateUrl: './my-tickets.html',
  styleUrl: './my-tickets.scss',
})
export class MyTickets {
  private readonly auth = inject(AuthService);
  private readonly tickets = inject(TicketService);
  private readonly router = inject(Router);

  // Filled from /employee/tickets?created=TKT-1047 because app.config.ts has
  // withComponentInputBinding(). No ActivatedRoute code is needed.
  created = input<string>();

  readonly statusOptions: { value: TicketStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'All statuses' },
    ...TICKET_STATUSES.map((value) => ({ value, label: TICKET_STATUS_LABELS[value] })), // spread
  ];
  readonly priorityOptions: { value: TicketPriority | 'all'; label: string }[] = [
    { value: 'all', label: 'All priorities' },
    ...TICKET_PRIORITIES.map((value) => ({ value, label: TICKET_PRIORITY_LABELS[value] })),
  ];

  readonly columns: { field: TicketSortField; label: string }[] = [
    { field: 'id', label: 'ID' },
    { field: 'title', label: 'Subject' },
    { field: 'category', label: 'Category' },
    { field: 'priority', label: 'Priority' },
    { field: 'status', label: 'Status' },
    { field: 'createdAt', label: 'Created' },
    { field: 'assignedAgent', label: 'Assigned to' },
  ];

  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl<TicketStatus | 'all'>('all', { nonNullable: true }),
    priority: new FormControl<TicketPriority | 'all'>('all', { nonNullable: true }),
  });

  // ---- The query pipeline ----
  readonly query = signal<TicketQuery>(DEFAULT_TICKET_QUERY); // template-friendly view
  private readonly list = createPagedList(this.query, (query) => this.fetch(query));

  // The last page that loaded successfully. It stays on screen (dimmed)
  // while the next one loads, so typing in search does not flicker.
  readonly lastPage = this.list.lastPage;

  // Every new query CANCELS the previous request (switchMap), so a slow old
  // response can never overwrite a newer one.
  readonly state = this.list.state;

  readonly hasFilters = computed(() => {
    const q = this.query();
    return q.search !== '' || q.status !== 'all' || q.priority !== 'all';
  });

  constructor() {
    const { search, status, priority } = this.filters.controls;

    // Wait until the user pauses for 300 ms, read the control's CURRENT value
    // (so a quick "Clear" cannot be undone by a stale emission), and skip
    // repeats such as typing a trailing space.
    search.valueChanges
      .pipe(
        debounceTime(300),
        map(() => search.value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((text) => this.patch({ search: text, page: 1 }));

    status.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.patch({ status: value, page: 1 }));
    priority.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.patch({ priority: value, page: 1 }));
  }

  // ---- Actions ----
  setPage(page: number): void {
    this.patch({ page });
  }

  setPageSize(pageSize: number): void {
    this.patch({ pageSize, page: 1 });
  }

  sortBy(field: TicketSortField): void {
    const q = this.query();
    if (q.sortField === field) {
      this.patch({ sortDirection: q.sortDirection === 'asc' ? 'desc' : 'asc', page: 1 });
    } else {
      this.patch({ sortField: field, sortDirection: field === 'createdAt' ? 'desc' : 'asc', page: 1 });
    }
  }

  clearFilters(): void {
    this.patch({ search: '', status: 'all', priority: 'all', page: 1 });
    // emitEvent: false stops the controls from firing valueChanges again.
    this.filters.reset({ search: '', status: 'all', priority: 'all' }, { emitEvent: false });
  }

  retry(): void {
    this.list.refresh(); // a new object makes switchMap start again
  }

  onNewTicket(): void {
    void this.router.navigateByUrl('/employee/create-ticket');
  }

  // ---- Helpers for the template ----
  ariaSort(field: TicketSortField): 'ascending' | 'descending' | 'none' {
    const q = this.query();
    if (q.sortField !== field) return 'none';
    return q.sortDirection === 'asc' ? 'ascending' : 'descending';
  }

  sortIcon(field: TicketSortField): string {
    const sort = this.ariaSort(field);
    if (sort === 'ascending') return 'bi-caret-up-fill';
    if (sort === 'descending') return 'bi-caret-down-fill';
    return 'bi-chevron-expand';
  }

  // ---- Internals ----
  // Applies a partial change. Partial<T> means "any subset of T's fields".
  // If nothing actually changes, no new request is made.
  private patch(change: Partial<TicketQuery>): void {
    const current = this.query();
    const unchanged = (Object.keys(change) as (keyof TicketQuery)[]).every((key) => current[key] === change[key]);
    if (!unchanged) {
      this.query.set({ ...current, ...change });
    }
  }

  private fetch(query: TicketQuery): Observable<TicketPage> {
    const user = this.auth.currentUser();
    return user
      ? this.tickets.queryTickets(user.id, query)
      : throwError(() => new Error('You need to sign in to view your tickets.'));
  }
}