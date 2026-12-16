import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, Observable, of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DEFAULT_USER_QUERY, UserInput, UserQuery, UserSortField, UserStatusFilter } from '../../../models/admin.model';
import { SortDirection } from '../../../models/ticket-query.model';
import { Department, isUserActive, User, USER_ROLE_LABELS, USER_ROLES, UserRole } from '../../../models/user.model';
import { DepartmentService } from '../../../services/department.service';
import { UserService } from '../../../services/user.service';
import { ConfirmButton } from '../../../shared/components/confirm-button/confirm-button';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Pagination } from '../../../shared/components/pagination/pagination';
import { initialsOf } from '../../../shared/utils/initials';
import { createPagedList } from '../../../shared/utils/list-state';
import { notBlank, strictEmail } from '../../../shared/validators/auth.validators';

type FieldName = 'fullName' | 'email' | 'role' | 'departmentId';

@Component({
  selector: 'app-manage-users',
  imports: [ReactiveFormsModule, PageHeader, Pagination, Loader, ConfirmButton],
  templateUrl: './manage-users.html',
  styleUrl: './manage-users.scss',
})
export class ManageUsers {
  private readonly auth = inject(AuthService);
  private readonly users = inject(UserService);
  private readonly departmentService = inject(DepartmentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  readonly me = this.auth.currentUser;
  readonly roles = USER_ROLES;
  readonly roleLabels = USER_ROLE_LABELS;
  readonly initials = initialsOf;
  readonly isActive = isUserActive;

  readonly roleOptions: { value: UserRole | 'all'; label: string }[] = [
    { value: 'all', label: 'All roles' },
    ...USER_ROLES.map((value) => ({ value, label: USER_ROLE_LABELS[value] })),
  ];
  readonly statusOptions: { value: UserStatusFilter; label: string }[] = [
    { value: 'all', label: 'All statuses' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Deactivated' },
  ];
  readonly columns: { field: UserSortField; label: string }[] = [
    { field: 'fullName', label: 'User' },
    { field: 'role', label: 'Role' },
    { field: 'department', label: 'Department' },
    { field: 'status', label: 'Status' },
  ];

  readonly departments = toSignal(
    this.departmentService.getDepartments().pipe(catchError(() => of([] as Department[]))),
    { initialValue: [] as Department[] },
  );

  // ---- Filters and the list pipeline ----
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    role: new FormControl<UserRole | 'all'>('all', { nonNullable: true }),
    status: new FormControl<UserStatusFilter>('all', { nonNullable: true }),
  });

  // FIELD ORDER: createPagedList subscribes right away, so `users` must exist above it.
  readonly criteria = signal<UserQuery>(DEFAULT_USER_QUERY);
  private readonly list = createPagedList(this.criteria, (query) => this.users.queryUsers(query));
  readonly state = this.list.state;
  readonly lastPage = this.list.lastPage;

  readonly hasFilters = computed(() => {
    const c = this.criteria();
    return c.search !== '' || c.role !== 'all' || c.status !== 'all';
  });

  // ---- Add / edit form ----
  readonly form = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, Validators.minLength(2), Validators.maxLength(60)],
    }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, strictEmail] }),
    role: new FormControl<UserRole>('employee', { nonNullable: true, validators: [Validators.required] }),
    departmentId: new FormControl<number | null>(null, { validators: [Validators.required] }),
  });

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null); // null means "adding"
  readonly formTitle = computed(() => (this.editingId() === null ? 'Add user' : 'Edit user'));
  readonly saving = signal(false);
  readonly formError = signal('');
  readonly notice = signal('');
  readonly actionError = signal('');
  readonly busyId = signal<number | null>(null);

  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  constructor() {
    const { search, role, status } = this.filters.controls;

    // Wait for a 300 ms pause, read the control's CURRENT value, skip repeats.
    search.valueChanges
      .pipe(
        debounceTime(300),
        map(() => search.value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((text) => this.patch({ search: text, page: 1 }));

    role.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.patch({ role: value, page: 1 }));
    status.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.patch({ status: value, page: 1 }));
  }

  // ---- Form actions ----
  openAdd(): void {
    this.editingId.set(null);
    this.form.reset({ fullName: '', email: '', role: 'employee', departmentId: null });
    this.form.controls.role.enable();
    this.showForm();
  }

  openEdit(user: User): void {
    this.editingId.set(user.id);
    this.form.reset({ fullName: user.fullName, email: user.email, role: user.role, departmentId: user.departmentId });
    // Nobody may change their own role, so that control is switched off.
    // A disabled control is left out of `value`, but getRawValue() still has it.
    if (user.id === this.me()?.id) {
      this.form.controls.role.disable();
    } else {
      this.form.controls.role.enable();
    }
    this.showForm();
  }

  closeForm(): void {
    this.formOpen.set(false);
  }
  
  isInvalid(name: FieldName): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }
  hasChanges(): boolean {
    return this.formOpen() && this.form.dirty;
  }
  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const actor = this.me();
    if (!actor) return;

    const raw = this.form.getRawValue();
    const input: UserInput = {
      fullName: raw.fullName,
      email: raw.email,
      role: raw.role,
      departmentId: raw.departmentId as number, // the required validator guarantees a value
    };
    const id = this.editingId();
    const request$: Observable<User> =
      id === null ? this.users.createUser(input, actor) : this.users.updateUser(id, input, actor);

    this.formError.set('');
    this.saving.set(true);
    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (saved) => {
          this.notice.set(`${saved.fullName} was ${id === null ? 'added' : 'updated'}.`);
          this.closeForm();
          this.list.refresh();
        },
        error: (error: Error) => this.formError.set(error.message),
      });
  }

  setActive(user: User, active: boolean): void {
    const actor = this.me();
    if (!actor) return;

    this.actionError.set('');
    this.notice.set('');
    this.busyId.set(user.id);
    this.users
      .setActive(user.id, active, actor)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyId.set(null)),
      )
      .subscribe({
        next: () => {
          this.notice.set(`${user.fullName} was ${active ? 'activated' : 'deactivated'}.`);
          this.list.refresh();
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
  }

  // ---- List actions ----
  setPage(page: number): void {
    this.patch({ page });
  }

  setPageSize(pageSize: number): void {
    this.patch({ pageSize, page: 1 });
  }

  sortBy(field: UserSortField): void {
    const q = this.criteria();
    const direction: SortDirection =
      q.sortField === field ? (q.sortDirection === 'asc' ? 'desc' : 'asc') : field === 'role' ? 'desc' : 'asc';
    this.patch({ sortField: field, sortDirection: direction, page: 1 });
  }

  clearFilters(): void {
    this.patch({ search: '', role: 'all', status: 'all', page: 1 });
    this.filters.reset({ search: '', role: 'all', status: 'all' }, { emitEvent: false });
  }

  retry(): void {
    this.list.refresh();
  }

  ariaSort(field: UserSortField): 'ascending' | 'descending' | 'none' {
    const q = this.criteria();
    if (q.sortField !== field) return 'none';
    return q.sortDirection === 'asc' ? 'ascending' : 'descending';
  }

  sortIcon(field: UserSortField): string {
    const sort = this.ariaSort(field);
    if (sort === 'ascending') return 'bi-caret-up-fill';
    if (sort === 'descending') return 'bi-caret-down-fill';
    return 'bi-chevron-expand';
  }

  // ---- Internals ----
  // Partial<T> = "any subset of T's fields". If nothing really changes, no new request is made.
  private patch(change: Partial<UserQuery>): void {
    const current = this.criteria();
    const unchanged = (Object.keys(change) as (keyof UserQuery)[]).every((key) => current[key] === change[key]);
    if (!unchanged) {
      this.criteria.set({ ...current, ...change });
    }
  }

  private showForm(): void {
    this.formError.set('');
    this.formOpen.set(true);
    afterNextRender(() => this.nameInput()?.nativeElement.focus(), { injector: this.injector }); // focus moves into the form
  }
}