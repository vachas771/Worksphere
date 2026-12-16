import { AsyncPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, map } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DepartmentService } from '../../../services/department.service';
import { AuthShell } from '../../../shared/components/auth-shell/auth-shell';
import { ApiError } from '../../../core/api/api-error';
import { applyFieldErrors } from '../../../shared/utils/form-errors';
import {
  notBlank, PASSWORD_RULES, passwordScore, passwordsMatch, strictEmail, strongPassword,
} from '../../../shared/validators/auth.validators';

type FieldName = 'fullName' | 'email' | 'departmentId' | 'password' | 'confirmPassword';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, AsyncPipe, AuthShell],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // An Observable used directly in the template with the `async` pipe,
  // which subscribes and unsubscribes for us.
  readonly departments$ = inject(DepartmentService).getDepartments();

  // FormBuilder is shorthand for new FormGroup / new FormControl.
  // The second argument holds validators for the whole group.
  readonly form = this.fb.group(
    {
      fullName: ['', [Validators.required, notBlank, Validators.minLength(2), Validators.maxLength(60)]],
      email: ['', [Validators.required, strictEmail]],
      departmentId: this.fb.control<number | null>(null, Validators.required),
      password: ['', [Validators.required, strongPassword]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch('password', 'confirmPassword') },
  );

  readonly showPassword = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');

  // RxJS to Signal: every time the password changes, `map` turns the text
  // into a score (0-5), and toSignal exposes it as a signal for the template.
  readonly score = toSignal(this.form.controls.password.valueChanges.pipe(map(passwordScore)), {
    initialValue: 0,
  });

  readonly strength = computed(() => {
    const score = this.score();
    const percent = (score / PASSWORD_RULES.length) * 100;
    if (score === 0) return { percent: 0, label: 'Not entered', cssClass: 'bg-danger' };
    if (score <= 2) return { percent, label: 'Weak', cssClass: 'bg-danger' };
    if (score <= 4) return { percent, label: 'Fair', cssClass: 'bg-warning' };
    return { percent, label: 'Strong', cssClass: 'bg-success' };
  });

  isInvalid(name: FieldName): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  // The confirm field is also wrong when the GROUP reports a mismatch.
  isConfirmInvalid(): boolean {
    const control = this.form.controls.confirmPassword;
    return (control.invalid || this.form.hasError('passwordMismatch')) && (control.touched || control.dirty);
  }

  passwordHint(): string {
    const missing = this.form.controls.password.getError('strongPassword')?.missing as string[] | undefined;
    return missing ? `Password needs ${missing.join(', ')}.` : '';
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // Destructuring. Note: we do NOT send confirmPassword to the server.
    const { fullName, email, password, departmentId } = this.form.getRawValue();

    this.errorMessage.set('');
    this.submitting.set(true);

    this.auth
      .register({ fullName, email, password, departmentId: departmentId as number })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: () => void this.router.navigate(['/login'], { queryParams: { registered: true } }),
        error: (error: Error) => {
          this.errorMessage.set(error.message);
          // A server-side validation failure also marks the matching fields.
          if (error instanceof ApiError) applyFieldErrors(this.form, error.fieldErrors);
        }
      });
  }
}