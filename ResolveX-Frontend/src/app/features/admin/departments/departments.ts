import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild, viewChildren } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, finalize, Observable, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DepartmentInput, DepartmentRow, MAX_NOTIFICATION_EMAILS } from '../../../models/admin.model';
import { LoadState } from '../../../models/load-state.model';
import { isDepartmentActive } from '../../../models/user.model';
import { DepartmentService } from '../../../services/department.service';
import { ConfirmButton } from '../../../shared/components/confirm-button/confirm-button';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { canDeactivateDepartment } from '../../../shared/utils/config-rules';
import { withLoadState } from '../../../shared/utils/load-state';
import { notBlank, strictEmail } from '../../../shared/validators/auth.validators';
import { maxItems } from '../../../shared/validators/file.validators';
import { noDuplicates, uniqueName } from '../../../shared/validators/unique.validators';

const LOADING: LoadState<DepartmentRow[]> = { status: 'loading' };

@Component({
  selector: 'app-departments',
  imports: [ReactiveFormsModule, PageHeader, Loader, ConfirmButton],
  templateUrl: './departments.html',
  styleUrl: './departments.scss',
})
export class Departments {
  private readonly auth = inject(AuthService);
  private readonly departments = inject(DepartmentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  readonly me = this.auth.currentUser;
  readonly maxEmails = MAX_NOTIFICATION_EMAILS;
  readonly isActive = isDepartmentActive;

  // ---- The list ----
  // FIELD ORDER: toSignal subscribes right away, and the name validator below reads
  // `lastRows`, so these must exist before `state` and `form`.
  readonly lastRows = signal<DepartmentRow[] | null>(null); // stays visible (dimmed) while reloading
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  readonly state = toSignal(
    this.refresh$.pipe(
      switchMap(() =>
        this.departments.getDepartmentRows().pipe(
          tap((rows) => this.lastRows.set(rows)),
          withLoadState(),
        ),
      ),
    ),
    { initialValue: LOADING },
  );

  // ---- The form ----
  readonly editingId = signal<number | null>(null); // null means "adding"
  readonly formOpen = signal(false);
  readonly formTitle = computed(() => (this.editingId() === null ? 'Add department' : 'Edit department'));

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required, notBlank, Validators.minLength(2), Validators.maxLength(40),
        uniqueName(() => this.takenNames()), // a FUNCTION, so it always sees the current list
      ],
    }),
    // A FormArray grows and shrinks. Each item is its own FormControl with its own validators.
    emails: new FormArray<FormControl<string>>([], { validators: [maxItems(MAX_NOTIFICATION_EMAILS), noDuplicates] }),
  });

  readonly saving = signal(false);
  readonly formError = signal('');
  readonly notice = signal('');
  readonly actionError = signal('');
  readonly busyId = signal<number | null>(null);

  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  private readonly addEmailButton = viewChild<ElementRef<HTMLButtonElement>>('addEmailBtn');
  private readonly emailInputs = viewChildren<ElementRef<HTMLInputElement>>('emailInput');

  // ---- Form actions ----
  openAdd(): void {
    this.editingId.set(null); // BEFORE the reset, so the unique-name check ignores nothing
    this.fill('', []);
    this.showForm();
  }

  openEdit(row: DepartmentRow): void {
    this.editingId.set(row.id); // the department's own name must not count as "taken"
    this.fill(row.name, row.notificationEmails ?? []);
    this.showForm();
  }

  closeForm(): void {
    this.formOpen.set(false);
  }

  addEmail(): void {
    const emails = this.form.controls.emails;
    if (emails.length >= MAX_NOTIFICATION_EMAILS) return;
    emails.push(this.newEmail(''));
    emails.markAsDirty();
    // The new input exists only after Angular renders, hence afterNextRender.
    afterNextRender(() => this.emailInputs().at(-1)?.nativeElement.focus(), { injector: this.injector });
  }

  removeEmail(index: number): void {
    this.form.controls.emails.removeAt(index);
    this.form.controls.emails.markAsDirty();
    // The removed row's button is gone, so keyboard focus would be lost. Put it somewhere sensible.
    afterNextRender(() => this.addEmailButton()?.nativeElement.focus(), { injector: this.injector });
  }

  get nameInvalid(): boolean {
    const control = this.form.controls.name;
    return control.invalid && (control.touched || control.dirty);
  }

  nameError(): string {
    return this.form.controls.name.hasError('uniqueName')
      ? 'A department with this name already exists.'
      : 'Enter a name of 2 to 40 characters.';
  }

  emailInvalid(index: number): boolean {
    const control = this.form.controls.emails.at(index);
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
    const input: DepartmentInput = { name: raw.name, notificationEmails: raw.emails };
    const id = this.editingId();
    const request$ =
      id === null ? this.departments.createDepartment(input, actor) : this.departments.updateDepartment(id, input, actor);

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
  // A reason instead of a button: the rule is the same one the service enforces.
  blockReason(row: DepartmentRow): string | null {
    const verdict = canDeactivateDepartment(row.userCount, row.categoryCount);
    return verdict.allowed ? null : verdict.reason;
  }

  setActive(row: DepartmentRow, active: boolean): void {
    const actor = this.me();
    if (!actor) return;

    this.actionError.set('');
    this.notice.set('');
    this.busyId.set(row.id);
    this.departments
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

  private newEmail(value: string): FormControl<string> {
    return new FormControl(value, { nonNullable: true, validators: [Validators.required, strictEmail] });
  }

  private fill(name: string, emails: string[]): void {
    this.form.controls.emails.clear();
    emails.forEach((email) => this.form.controls.emails.push(this.newEmail(email)));
    this.form.controls.name.reset(name);
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  private showForm(): void {
    this.formError.set('');
    this.formOpen.set(true);
    afterNextRender(() => this.nameInput()?.nativeElement.focus(), { injector: this.injector }); // focus moves into the form
  }
}