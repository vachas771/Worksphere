import { Component, DestroyRef, HostListener, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import {
  DEFAULT_SLA_TARGETS, SLA_MAX_HOURS, SLA_MIN_HOURS, SLA_PRIORITY_ORDER, SlaTargets,
} from '../../../models/settings.model';
import { TICKET_PRIORITY_LABELS, TicketPriority } from '../../../models/ticket.model';
import { SettingsService } from '../../../services/settings.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { formatHours } from '../../../shared/utils/sla';
import { slaOrder, wholeNumber } from '../../../shared/validators/settings.validators';

@Component({
  selector: 'app-settings',
  imports: [ReactiveFormsModule, PageHeader, PriorityBadge, Loader],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {
  private readonly auth = inject(AuthService);
  private readonly settings = inject(SettingsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly labels = TICKET_PRIORITY_LABELS;
  readonly minHours = SLA_MIN_HOURS;
  readonly maxHours = SLA_MAX_HOURS;

  // FormGroup > FormArray > FormGroup > FormControl. The array always has four rows,
  // one per priority. The validator on the ARRAY compares the rows with each other.
  readonly form = new FormGroup({
    sla: new FormArray(
      SLA_PRIORITY_ORDER.map(
        (priority) =>
          new FormGroup({
            priority: new FormControl<TicketPriority>(priority, { nonNullable: true }),
            hours: new FormControl<number | null>(null, {
              validators: [Validators.required, Validators.min(SLA_MIN_HOURS), Validators.max(SLA_MAX_HOURS), wholeNumber],
            }),
          }),
      ),
      { validators: [slaOrder] },
    ),
  });

  get slaRows() {
    return this.form.controls.sla;
  }

  // ---- State ----
  readonly saved = signal<SlaTargets | null>(null); // what the server currently has
  readonly loaded = signal(false);
  readonly loadError = signal('');
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly notice = signal('');

  // valueChanges is a stream, toSignal makes it a signal, and `computed` reads it,
  // so hasChanges() recalculates whenever any field changes.
  private readonly changes = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  readonly hasChanges = computed(() => {
    this.changes(); // re-run on every edit
    const saved = this.saved();
    return saved !== null && SLA_PRIORITY_ORDER.some((priority, i) => this.slaRows.at(i).controls.hours.value !== saved[priority]);
  });

  constructor() {
    this.load();
  }

  // Closing the tab or refreshing with unsaved edits asks the browser to confirm.
  // (Leaving through the app's own menu needs a route guard, which is Phase 13.)
  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasChanges()) event.preventDefault();
  }

  load(): void {
    this.loadError.set('');
    this.settings
      .getSlaTargets()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (targets) => {
          this.saved.set(targets);
          this.apply(targets);
          this.loaded.set(true);
        },
        error: (error: Error) => this.loadError.set(error.message),
      });
  }

  // ---- Template helpers ----
  hoursInvalid(index: number): boolean {
    const control = this.slaRows.at(index).controls.hours;
    return control.invalid && (control.touched || control.dirty);
  }

  // The array-level error ("Critical must have a shorter target than High").
  orderError(): string {
    const problem = this.slaRows.getError('slaOrder') as { higher: TicketPriority; lower: TicketPriority } | null;
    if (!problem || !(this.slaRows.dirty || this.slaRows.touched)) return '';
    return `${TICKET_PRIORITY_LABELS[problem.higher]} must have a shorter target than ${TICKET_PRIORITY_LABELS[problem.lower]}.`;
  }

  savedText(priority: TicketPriority): string {
    const saved = this.saved();
    return saved ? formatHours(saved[priority]) : '';
  }

  // ---- Actions ----
  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const actor = this.auth.currentUser();
    if (!actor) return;

    const targets = {} as SlaTargets;
    for (const group of this.slaRows.controls) {
      targets[group.controls.priority.value] = group.controls.hours.value as number; // `required` guarantees a value
    }

    this.saveError.set('');
    this.notice.set('');
    this.saving.set(true);
    this.settings
      .saveSlaTargets(targets, actor)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (saved) => {
          this.saved.set(saved);
          this.apply(saved);
          this.notice.set('SLA targets saved. Every dashboard now uses the new targets.');
        },
        error: (error: Error) => this.saveError.set(error.message),
      });
  }

  discard(): void {
    const saved = this.saved();
    if (saved) this.apply(saved);
  }

  // Only FILLS the form. Nothing changes until Save is pressed.
  restoreDefaults(): void {
    this.apply(DEFAULT_SLA_TARGETS);
    this.form.markAsDirty();
    this.notice.set('');
  }

  // ---- Internals ----
  private apply(targets: SlaTargets): void {
    this.slaRows.controls.forEach((group) => group.controls.hours.setValue(targets[group.controls.priority.value]));
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }
}