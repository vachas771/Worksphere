import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize, map, Observable, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { HrQuery, HrScope } from '../../../models/hr.model';
import { SupportRow, SupportSortField } from '../../../models/support.model';
import { Page, SortDirection } from '../../../models/ticket-query.model';
import {
  TICKET_PRIORITIES, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS, TicketCategory, TicketPriority, TicketStatus,
} from '../../../models/ticket.model';
import { HrService } from '../../../services/hr.service';
import { TicketService } from '../../../services/ticket.service';
import { defaultHrSort } from '../../utils/hr-query';
import { createPagedList } from '../../utils/list-state';
import { ApprovalBadge } from '../approval-badge/approval-badge';
import { Loader } from '../loader/loader';
import { Pagination } from '../pagination/pagination';
import { PriorityBadge } from '../priority-badge/priority-badge';
import { SlaBadge } from '../sla-badge/sla-badge';
import { StatusBadge } from '../status-badge/status-badge';

// The filters the user controls. `sort: null` means "use the scope's default".
interface Criteria {
  search: string;
  status: TicketStatus | 'all';
  priority: TicketPriority | 'all';
  categoryId: number | 'all';
  sort: { field: SupportSortField; direction: SortDirection } | null;
  page: number;
  pageSize: number;
}

const INITIAL: Criteria = { search: '', status: 'all', priority: 'all', categoryId: 'all', sort: null, page: 1, pageSize: 5 };

// Statuses that can actually appear in each scope.
const SCOPE_STATUSES: Record<HrScope, TicketStatus[]> = {
  new: ['created', 'pending-assignment'],
  approvals: ['created', 'pending-assignment', 'assigned', 'on-hold'],
  active: ['assigned', 'in-progress', 'on-hold', 'reopened'],
  completed: ['resolved', 'closed'],
};

const EMPTY_TITLES: Record<HrScope, string> = {
  new: 'No new requests. Nice work!',
  approvals: 'Nothing is waiting for approval.',
  active: 'No requests are in progress.',
  completed: 'No requests have been completed yet.',
};

@Component({
  selector: 'app-hr-request-list',
  imports: [ReactiveFormsModule, DatePipe, RouterLink, StatusBadge, PriorityBadge, SlaBadge, ApprovalBadge, Pagination, Loader],
  templateUrl: './hr-request-list.html',
  styleUrl: './hr-request-list.scss',
})
export class HrRequestList {
  private readonly auth = inject(AuthService);
  private readonly hr = inject(HrService);
  private readonly tickets = inject(TicketService);
  private readonly destroyRef = inject(DestroyRef);

  scope = input.required<HrScope>();

  readonly statusOptions = computed(() => [
    { value: 'all' as TicketStatus | 'all', label: 'All statuses' },
    ...SCOPE_STATUSES[this.scope()].map((value) => ({ value, label: TICKET_STATUS_LABELS[value] })),
  ]);
  readonly priorityOptions: { value: TicketPriority | 'all'; label: string }[] = [
    { value: 'all', label: 'All priorities' },
    ...TICKET_PRIORITIES.map((value) => ({ value, label: TICKET_PRIORITY_LABELS[value] })),
  ];

  // The category filter lists only the HR-team categories.
  readonly categories = toSignal(
    this.tickets.getCategories().pipe(map((list) => list.filter((c) => c.team === 'hr'))),
    { initialValue: [] as TicketCategory[] },
  );

  readonly columns = computed(() => {
    const base: { field: SupportSortField; label: string }[] = [
      { field: 'id', label: 'ID' },
      { field: 'title', label: 'Subject' },
      { field: 'requester', label: 'Requester' },
      { field: 'priority', label: 'Priority' },
      { field: 'status', label: 'Status' },
      { field: 'sla', label: 'SLA' },
    ];
    const scope = this.scope();
    if (scope !== 'new') base.push({ field: 'assignedAgent', label: 'Assigned to' }); // "new" is all unassigned
    if (scope === 'completed') base.push({ field: 'updatedAt', label: 'Closed' });
    return base;
  });

  readonly emptyTitle = computed(() => EMPTY_TITLES[this.scope()]);

  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl<TicketStatus | 'all'>('all', { nonNullable: true }),
    priority: new FormControl<TicketPriority | 'all'>('all', { nonNullable: true }),
    categoryId: new FormControl<number | 'all'>('all', { nonNullable: true }),
  });

  // ---- The query pipeline ----
  readonly criteria = signal<Criteria>(INITIAL);

  readonly query = computed<HrQuery>(() => {
    const scope = this.scope();
    const c = this.criteria();
    const fallback = defaultHrSort(scope);
    return {
      scope,
      search: c.search,
      status: c.status,
      priority: c.priority,
      categoryId: c.categoryId,
      sortField: c.sort?.field ?? fallback.field,
      sortDirection: c.sort?.direction ?? fallback.direction,
      page: c.page,
      pageSize: c.pageSize,
    };
  });

  private readonly list = createPagedList(this.query, (query) => this.fetch(query));
  readonly state = this.list.state;
  readonly lastPage = this.list.lastPage;

  readonly hasFilters = computed(() => {
    const c = this.criteria();
    return c.search !== '' || c.status !== 'all' || c.priority !== 'all' || c.categoryId !== 'all';
  });

  // ---- Quick action state ("Assign to me" in the New view) ----
  readonly busyId = signal<string | null>(null);
  readonly notice = signal('');
  readonly actionError = signal('');

  constructor() {
    const { search, status, priority, categoryId } = this.filters.controls;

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
    categoryId.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.patch({ categoryId: value, page: 1 }));
  }

  // ---- Actions ----
  setPage(page: number): void {
    this.patch({ page });
  }

  setPageSize(pageSize: number): void {
    this.patch({ pageSize, page: 1 });
  }

  sortBy(field: SupportSortField): void {
    const q = this.query();
    const direction: SortDirection =
      q.sortField === field
        ? q.sortDirection === 'asc' ? 'desc' : 'asc'
        : field === 'priority' || field === 'updatedAt' ? 'desc' : 'asc';
    this.patch({ sort: { field, direction }, page: 1 });
  }

  clearFilters(): void {
    this.criteria.update((c) => ({ ...c, search: '', status: 'all', priority: 'all', categoryId: 'all', page: 1 }));
    this.filters.reset({ search: '', status: 'all', priority: 'all', categoryId: 'all' }, { emitEvent: false });
  }

  retry(): void {
    this.list.refresh();
  }

  assignToMe(row: SupportRow): void {
    const user = this.auth.currentUser();
    if (!user) return;

    this.actionError.set('');
    this.notice.set('');
    this.busyId.set(row.ticket.id);
    this.tickets
      .assignHrTicket(row.ticket.id, user.fullName, user)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyId.set(null)),
      )
      .subscribe({
        next: () => {
          this.notice.set(`${row.ticket.id} is now assigned to you.`);
          this.list.refresh(); // the request leaves the New view
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
  }

  // ---- Template helpers ----
  ariaSort(field: SupportSortField): 'ascending' | 'descending' | 'none' {
    const q = this.query();
    if (q.sortField !== field) return 'none';
    return q.sortDirection === 'asc' ? 'ascending' : 'descending';
  }

  sortIcon(field: SupportSortField): string {
    const sort = this.ariaSort(field);
    if (sort === 'ascending') return 'bi-caret-up-fill';
    if (sort === 'descending') return 'bi-caret-down-fill';
    return 'bi-chevron-expand';
  }

  hideClass(field: SupportSortField): string {
    switch (field) {
      case 'requester':
        return 'd-none d-lg-table-cell';
      case 'assignedAgent':
        return 'd-none d-xl-table-cell';
      case 'updatedAt':
        return 'd-none d-md-table-cell';
      default:
        return '';
    }
  }

  // ---- Internals ----
  private patch(change: Partial<Criteria>): void {
    const current = this.criteria();
    const unchanged = (Object.keys(change) as (keyof Criteria)[]).every((key) => current[key] === change[key]);
    if (!unchanged) {
      this.criteria.set({ ...current, ...change });
    }
  }

  private fetch(query: HrQuery): Observable<Page<SupportRow>> {
    const user = this.auth.currentUser();
    return user
      ? this.hr.queryRequests(query)
      : throwError(() => new Error('You need to sign in to view requests.'));
  }
}