import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, catchError, finalize, of, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { CATEGORY_ICONS, CategoryInput, CategoryRow, Team, TEAM_LABELS } from '../../../models/admin.model';
import { LoadState } from '../../../models/load-state.model';
import { isCategoryActive } from '../../../models/ticket.model';
import { Department } from '../../../models/user.model';
import { CategoryService } from '../../../services/category.service';
import { DepartmentService } from '../../../services/department.service';
import { ConfirmButton } from '../../../shared/components/confirm-button/confirm-button';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { canDeactivateCategory, canRequireApproval } from '../../../shared/utils/config-rules';
import { withLoadState } from '../../../shared/utils/load-state';
import { notBlank } from '../../../shared/validators/auth.validators';
import { uniqueName } from '../../../shared/validators/unique.validators';

const LOADING: LoadState<CategoryRow[]> = { status: 'loading' };

type FieldName = 'name' | 'icon' | 'team' | 'department';

@Component({
  selector: 'app-categories',
  imports: [ReactiveFormsModule, PageHeader, Loader, ConfirmButton],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class Categories {
  private readonly auth = inject(AuthService);
  private readonly categories = inject(CategoryService);
  private readonly departmentService = inject(DepartmentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  readonly me = this.auth.currentUser;
  readonly icons = CATEGORY_ICONS;
  readonly teamLabels = TEAM_LABELS;
  readonly teams: Team[] = ['it', 'hr'];
  readonly isActive = isCategoryActive;

  readonly activeDepartments = toSignal(
    this.departmentService.getDepartments().pipe(catchError(() => of([] as Department[]))),
    { initialValue: [] as Department[] },
  );

  // ---- The list (field order matters, see Departments) ----
  readonly lastRows = signal<CategoryRow[] | null>(null);
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  readonly state = toSignal(
    this.refresh$.pipe(
      switchMap(() =>
        this.categories.getRows().pipe(
          tap((rows) => this.lastRows.set(rows)),
          withLoadState(),
        ),
      ),
    ),
    { initialValue: LOADING },
  );

  // How many ACTIVE categories each team has: the "last one standing" rule needs it.
  private readonly activeByTeam = computed(() => {
    const counts: Record<Team, number> = { it: 0, hr: 0 };
    for (const row of this.lastRows() ?? []) {
      if (isCategoryActive(row)) counts[row.team]++;
    }
    return counts;
  });

  // ---- The form ----
  readonly editingId = signal<number | null>(null); // null means "adding"
  readonly formOpen = signal(false);
  readonly formTitle = computed(() => (this.editingId() === null ? 'Add category' : 'Edit category'));
  readonly teamLockedBy = signal(0); // how many tickets lock the team (0 = not locked)
  private readonly keepDepartment = signal<string | null>(null); // an inactive department a category already uses

  // The select lists active departments, plus the one this category already has.
  readonly departmentOptions = computed(() => {
    const names = this.activeDepartments().map((d) => d.name);
    const keep = this.keepDepartment();
    return keep ? [...new Set([...names, keep])] : names;
  });

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required, notBlank, Validators.minLength(2), Validators.maxLength(40),
        uniqueName(() => this.takenNames()),
      ],
    }),
    icon: new FormControl('bi-tag', { nonNullable: true, validators: [Validators.required] }),
    team: new FormControl<Team>('it', { nonNullable: true }),
    department: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    requiresApproval: new FormControl(false, { nonNullable: true }),
  });

  readonly saving = signal(false);
  readonly formError = signal('');
  readonly notice = signal('');
  readonly actionError = signal('');
  readonly busyId = signal<number | null>(null);

  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  constructor() {
    // Approval only exists for the HR team, so the toggle follows the team select.
    this.form.controls.team.valueChanges.pipe(takeUntilDestroyed()).subscribe((team) => this.syncApproval(team));
  }

  // ---- Form actions ----
  openAdd(): void {
    this.editingId.set(null);
    this.teamLockedBy.set(0);
    this.keepDepartment.set(null);
    this.fill({ name: '', icon: 'bi-tag', team: 'it', department: '', requiresApproval: false });
    this.showForm();
  }

  openEdit(row: CategoryRow): void {
    this.editingId.set(row.id);
    this.teamLockedBy.set(row.ticketCount);
    this.keepDepartment.set(row.department);
    this.fill({
      name: row.name, icon: row.icon, team: row.team, department: row.department, requiresApproval: !!row.requiresApproval,
    });
    // A category with tickets cannot move to another team, so that select is switched off.
    // A disabled control is left out of `value`, but getRawValue() still has it.
    if (row.ticketCount > 0) this.form.controls.team.disable({ emitEvent: false });
    this.showForm();
  }

  closeForm(): void {
    this.formOpen.set(false);
  }
  hasChanges(): boolean {
    return this.formOpen() && this.form.dirty;
  }
  isInvalid(name: FieldName): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  nameError(): string {
    return this.form.controls.name.hasError('uniqueName')
      ? 'A category with this name already exists.'
      : 'Enter a name of 2 to 40 characters.';
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const actor = this.me();
    if (!actor) return;

    const raw = this.form.getRawValue();
    const input: CategoryInput = {
      name: raw.name, icon: raw.icon, team: raw.team, department: raw.department, requiresApproval: raw.requiresApproval,
    };
    const id = this.editingId();
    const request$ =
      id === null ? this.categories.createCategory(input, actor) : this.categories.updateCategory(id, input, actor);

    this.formError.set('');
    this.saving.set(true);
    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (saved) => {
          this.notice.set(`${saved.name} was ${id === null ? 'added' : 'updated'}.`);
          this.closeForm();
          this.refresh$.next();
        },
        error: (error: Error) => this.formError.set(error.message),
      });
  }

  // ---- List actions ----
  blockReason(row: CategoryRow): string | null {
    if (!isCategoryActive(row)) return null;
    const verdict = canDeactivateCategory(this.activeByTeam()[row.team]);
    return verdict.allowed ? null : verdict.reason;
  }

  setActive(row: CategoryRow, active: boolean): void {
    const actor = this.me();
    if (!actor) return;

    this.actionError.set('');
    this.notice.set('');
    this.busyId.set(row.id);
    this.categories
      .setActive(row.id, active, actor)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyId.set(null)),
      )
      .subscribe({
        next: () => {
          this.notice.set(`${row.name} was ${active ? 'activated' : 'deactivated'}.`);
          this.refresh$.next();
        },
        error: (error: Error) => this.actionError.set(error.message),
      });
  }

  retry(): void {
    this.refresh$.next();
  }

  // ---- Internals ----
  private takenNames(): string[] {
    const editing = this.editingId();
    return (this.lastRows() ?? []).filter((row) => row.id !== editing).map((row) => row.name);
  }

  // Turn the approval checkbox on or off to match the team.
  private syncApproval(team: Team): void {
    const approval = this.form.controls.requiresApproval;
    if (canRequireApproval(team)) {
      approval.enable();
    } else {
      approval.setValue(false);
      approval.disable();
    }
  }

  private fill(values: CategoryInput): void {
    // { emitEvent: false } stops the team control from firing syncApproval() mid-reset.
    this.form.enable({ emitEvent: false });
    this.form.reset(values, { emitEvent: false });
    this.syncApproval(values.team);
  }

  private showForm(): void {
    this.formError.set('');
    this.formOpen.set(true);
    afterNextRender(() => this.nameInput()?.nativeElement.focus(), { injector: this.injector });
  }
}