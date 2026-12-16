import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { AdminTeamFilter, AdminTicketQuery, DEFAULT_ADMIN_QUERY, TEAM_LABELS } from '../../../models/admin.model';
import { SupportSortField } from '../../../models/support.model';
import { SortDirection } from '../../../models/ticket-query.model';
import {
  TICKET_PRIORITIES, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS, TICKET_STATUSES, TicketPriority, TicketStatus,
} from '../../../models/ticket.model';
import { AdminService } from '../../../services/admin.service';
import { ApprovalBadge } from '../../../shared/components/approval-badge/approval-badge';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Pagination } from '../../../shared/components/pagination/pagination';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { SlaBadge } from '../../../shared/components/sla-badge/sla-badge';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { TimeAgoPipe } from '../../../shared/pipes/time-ago-pipe';
import { workspaceLink } from '../../../shared/utils/admin-query';
import { createPagedList } from '../../../shared/utils/list-state';

@Component({
  selector: 'app-all-tickets',
  imports: [
    ReactiveFormsModule, DatePipe, RouterLink, PageHeader, StatusBadge, PriorityBadge, SlaBadge, ApprovalBadge,
    Pagination, Loader, TimeAgoPipe,
  ],
  templateUrl: './all-tickets.html',
  styleUrl: './all-tickets.scss',
})
export class AllTickets {
  private readonly admin = inject(AdminService);

  readonly teamLabels = TEAM_LABELS;
  readonly workspaceLink = workspaceLink;

  readonly teamOptions: { value: AdminTeamFilter; label: string }[] = [
    { value: 'all', label: 'All teams' },
    { value: 'it', label: TEAM_LABELS.it },
    { value: 'hr', label: TEAM_LABELS.hr },
  ];
  readonly statusOptions: { value: TicketStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'All statuses' },
    ...TICKET_STATUSES.map((value) => ({ value, label: TICKET_STATUS_LABELS[value] })),
  ];
  readonly priorityOptions: { value: TicketPriority | 'all'; label: string }[] = [
    { value: 'all', label: 'All priorities' },
    ...TICKET_PRIORITIES.map((value) => ({ value, label: TICKET_PRIORITY_LABELS[value] })),
  ];
  readonly columns: { field: SupportSortField; label: string }[] = [
    { field: 'id', label: 'ID' },
    { field: 'title', label: 'Subject' },
    { field: 'requester', label: 'Requester' },
    { field: 'priority', label: 'Priority' },
    { field: 'status', label: 'Status' },
    { field: 'sla', label: 'SLA' },
    { field: 'assignedAgent', label: 'Assigned to' },
    { field: 'updatedAt', label: 'Updated' },
  ];

  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    team: new FormControl<AdminTeamFilter>('all', { nonNullable: true }),
    status: new FormControl<TicketStatus | 'all'>('all', { nonNullable: true }),
    priority: new FormControl<TicketPriority | 'all'>('all', { nonNullable: true }),
  });

  // FIELD ORDER: createPagedList subscribes right away, so `admin` must exist above it.
  readonly criteria = signal<AdminTicketQuery>(DEFAULT_ADMIN_QUERY);
  private readonly list = createPagedList(this.criteria, (query) => this.admin.queryTickets(query));
  readonly state = this.list.state;
  readonly lastPage = this.list.lastPage;

  readonly hasFilters = computed(() => {
    const c = this.criteria();
    return c.search !== '' || c.team !== 'all' || c.status !== 'all' || c.priority !== 'all';
  });

  // Which rows have their details open. A Set holds each id once; we never
  // edit it, we REPLACE it, so the signal notices the change.
  readonly expanded = signal<ReadonlySet<string>>(new Set());

  constructor() {
    const { search, team, status, priority } = this.filters.controls;

    search.valueChanges
      .pipe(
        debounceTime(300),
        map(() => search.value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((text) => this.patch({ search: text, page: 1 }));

    team.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.patch({ team: value, page: 1 }));
    status.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.patch({ status: value, page: 1 }));
    priority.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.patch({ priority: value, page: 1 }));
  }

  isOpen(id: string): boolean {
    return this.expanded().has(id);
  }

  toggle(id: string): void {
    this.expanded.update((current) => {
      const next = new Set(current); // copy, then change the copy
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  setPage(page: number): void {
    this.patch({ page });
  }

  setPageSize(pageSize: number): void {
    this.patch({ pageSize, page: 1 });
  }

  sortBy(field: SupportSortField): void {
    const q = this.criteria();
    const direction: SortDirection =
      q.sortField === field
        ? q.sortDirection === 'asc' ? 'desc' : 'asc'
        : field === 'priority' || field === 'updatedAt' ? 'desc' : 'asc'; // most severe or newest first
    this.patch({ sortField: field, sortDirection: direction, page: 1 });
  }

  clearFilters(): void {
    this.patch({ search: '', team: 'all', status: 'all', priority: 'all', page: 1 });
    this.filters.reset({ search: '', team: 'all', status: 'all', priority: 'all' }, { emitEvent: false });
  }

  retry(): void {
    this.list.refresh();
  }

  ariaSort(field: SupportSortField): 'ascending' | 'descending' | 'none' {
    const q = this.criteria();
    if (q.sortField !== field) return 'none';
    return q.sortDirection === 'asc' ? 'ascending' : 'descending';
  }

  sortIcon(field: SupportSortField): string {
    const sort = this.ariaSort(field);
    if (sort === 'ascending') return 'bi-caret-up-fill';
    if (sort === 'descending') return 'bi-caret-down-fill';
    return 'bi-chevron-expand';
  }

  // The same breakpoint is used by a column's header and its cells.
  hideClass(field: SupportSortField): string {
    switch (field) {
      case 'requester':
        return 'd-none d-lg-table-cell';
      case 'assignedAgent':
      case 'updatedAt':
        return 'd-none d-xl-table-cell';
      default:
        return '';
    }
  }

  private patch(change: Partial<AdminTicketQuery>): void {
    const current = this.criteria();
    const unchanged = (Object.keys(change) as (keyof AdminTicketQuery)[]).every((key) => current[key] === change[key]);
    if (!unchanged) {
      this.criteria.set({ ...current, ...change });
    }
  }
}