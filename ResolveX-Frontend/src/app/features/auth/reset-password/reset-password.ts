import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { AuthShell } from '../../../shared/components/auth-shell/auth-shell';
import { passwordsMatch, strongPassword } from '../../../shared/validators/auth.validators';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, AuthShell],
  templateUrl: './reset-password.html',
})
export class ResetPassword {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly email = this.route.snapshot.queryParamMap.get('email') ?? '';
  private readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';
  readonly validLink = Boolean(this.email && this.token);

  readonly form = new FormGroup(
    {
      password: new FormControl('', { nonNullable: true, validators: [Validators.required, strongPassword] }),
      confirmPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    },
    { validators: passwordsMatch('password', 'confirmPassword') },
  );

  readonly submitting = signal(false);
  readonly completed = signal(false);
  readonly errorMessage = signal('');

  get passwordInvalid(): boolean {
    const control = this.form.controls.password;
    return control.invalid && (control.touched || control.dirty);
  }

  get confirmPasswordInvalid(): boolean {
    const control = this.form.controls.confirmPassword;
    return (control.invalid || this.form.hasError('passwordMismatch')) && (control.touched || control.dirty);
  }

  onSubmit(): void {
    if (!this.validLink || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.submitting.set(true);
    this.auth
      .resetPassword({
        email: this.email,
        token: this.token,
        newPassword: this.form.controls.password.value,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: () => this.completed.set(true),
        error: (error: unknown) =>
          this.errorMessage.set(error instanceof Error ? error.message : 'Could not reset the password. Please try again.'),
      });
  }
}
