import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { CreateTicketRequest, TicketCategory, TicketPriority,isCategoryActive } from '../../../models/ticket.model';
import { TicketService } from '../../../services/ticket.service';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { FileDropDirective } from '../../../shared/directives/file-drop.directive';
import { FileSizePipe } from '../../../shared/pipes/file-size-pipe';
import { notBlank } from '../../../shared/validators/auth.validators';
import { ATTACHMENT_RULES, fileValidator, maxItems } from '../../../shared/validators/file.validators';

type FieldName = 'title' | 'description' | 'department' | 'categoryId' | 'relatedAsset';

const FIELD_LABELS: Record<FieldName, string> = {
  title: 'Title',
  description: 'Description',
  department: 'Department',
  categoryId: 'Category',
  relatedAsset: 'Related asset',
};

@Component({
  selector: 'app-create-ticket',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, FileDropDirective, FileSizePipe],
  templateUrl: './create-ticket.html',
  styleUrl: './create-ticket.scss',
})
export class CreateTicket {
  private readonly tickets = inject(TicketService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly rules = ATTACHMENT_RULES;
  readonly accept = ATTACHMENT_RULES.allowedExtensions.map((ext) => `.${ext}`).join(',');
  readonly allowedLabel = ATTACHMENT_RULES.allowedExtensions.map((ext) => ext.toUpperCase()).join(', ');

  readonly priorities: { value: TicketPriority; label: string; hint: string }[] = [
    { value: 'low', label: 'Low', hint: 'Minor issue with no deadline. Handled when capacity allows.' },
    { value: 'medium', label: 'Medium', hint: 'Affects your work, but you can carry on.' },
    { value: 'high', label: 'High', hint: 'Seriously slows your work or affects a few colleagues.' },
    { value: 'critical', label: 'Critical', hint: 'You are blocked, or many people are affected.' },
  ];

  // FormGroup > FormControl, plus a FormArray for the attachments.
  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, Validators.minLength(5), Validators.maxLength(100)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, Validators.minLength(20), Validators.maxLength(1000)],
    }),
    department: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    // Starts DISABLED: the list is meaningless until a department is chosen.
    categoryId: new FormControl<number | null>({ value: null, disabled: true }, { validators: [Validators.required] }),
    priority: new FormControl<TicketPriority>('medium', { nonNullable: true, validators: [Validators.required] }),
    relatedAsset: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(40)] }),
    // Each item is one File. The validator on the ARRAY limits how many.
    attachments: new FormArray<FormControl<File | null>>([], { validators: [maxItems(ATTACHMENT_RULES.maxFiles)] }),
  });

  // ---- Dependent dropdown: Department -> Category ----
  private readonly categories = toSignal(
    this.tickets.getCategories().pipe(catchError(() => of([] as TicketCategory[]))),
    { initialValue: [] as TicketCategory[] },
  );
  private readonly selectedDepartment = toSignal(this.form.controls.department.valueChanges, { initialValue: '' });
  private submitted = false;
    // Only ACTIVE categories can be chosen for a new ticket. Old tickets keep theirs.
  private readonly activeCategories = computed(() => this.categories().filter(isCategoryActive));

  // new Set() removes duplicates; [...set] turns it back into an array.
  readonly departments = computed(() => [...new Set(this.activeCategories().map((c) => c.department))]);
  readonly availableCategories = computed(() =>
    this.activeCategories().filter((c) => c.department === this.selectedDepartment()),
  );

  // ---- Priority hint ----
  private readonly selectedPriority = toSignal(this.form.controls.priority.valueChanges, {
    initialValue: 'medium' as TicketPriority,
  });
  readonly priorityHint = computed(() => this.priorities.find((p) => p.value === this.selectedPriority())?.hint ?? '');

  readonly submitting = signal(false);
  readonly submitAttempted = signal(false);
  readonly errorMessage = signal('');
 

  hasChanges(): boolean {
    return !this.submitted && (this.form.dirty || this.attachments.length > 0);
  }

  constructor() {
    const { department, categoryId } = this.form.controls;
    // Whenever the department changes: forget the old category, then enable the list.
    department.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      categoryId.reset(null);
      if (value) {
        categoryId.enable();
      } else {
        categoryId.disable();
      }
    });
  }

  get attachments(): FormArray<FormControl<File | null>> {
    return this.form.controls.attachments;
  }

  isInvalid(name: FieldName): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  fieldError(name: FieldName): string {
    const control = this.form.controls[name];
    const label = FIELD_LABELS[name];
    if (control.hasError('required') || control.hasError('notBlank')) return `${label} is required.`;
    if (control.hasError('minlength')) return `${label} must be at least ${control.getError('minlength').requiredLength} characters.`;
    if (control.hasError('maxlength')) return `${label} must be at most ${control.getError('maxlength').requiredLength} characters.`;
    return '';
  }

  // ---- Attachments (the FormArray) ----
  addFiles(files: File[]): void {
    for (const file of files) {
      // Each file becomes its own control, with its own validator.
      this.attachments.push(new FormControl<File | null>(file, { validators: [fileValidator(ATTACHMENT_RULES)] }));
    }
    this.attachments.markAsTouched();
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.addFiles(Array.from(input.files ?? [])); // copy BEFORE clearing: the FileList empties with the value
    input.value = ''; // lets the user pick the same file again later
  }

  removeFile(index: number): void {
    this.attachments.removeAt(index);
  }

  onSubmit(): void {
    this.submitAttempted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const user = this.auth.currentUser();
    if (!user) {
      this.errorMessage.set('Your session has expired. Please sign in again.');
      return;
    }

    // getRawValue() includes DISABLED controls; value would leave them out.
    const raw = this.form.getRawValue();
    const request: CreateTicketRequest = {
      title: raw.title.trim(),
      description: raw.description.trim(),
      department: raw.department,
      categoryId: raw.categoryId as number, // the required validator guarantees a value
      priority: raw.priority,
      relatedAsset: raw.relatedAsset.trim(),
      files: raw.attachments.filter((file): file is File => file !== null), // type guard
    };

    this.errorMessage.set('');
    this.submitting.set(true);
    this.tickets
      .createTicket(request, user.id, user.fullName)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (ticket) => {
          this.submitted = true;
          void this.router.navigate(['/employee/tickets'], { queryParams: { created: ticket.id } });
        },
        error: (error: Error) => this.errorMessage.set(error.message),
      });
       // true once the ticket was created, so leaving is not "losing" anything

      
  }
}