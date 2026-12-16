import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { AuthShell } from '../../../shared/components/auth-shell/auth-shell';
import { strictEmail } from '../../../shared/validators/auth.validators';
import { postLoginUrl } from '../../../core/guards/access';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, AuthShell],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  // Explicit FormGroup/FormControl style. `nonNullable: true` makes reset()
  // return to '' instead of null, which keeps the types simple.
  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, strictEmail] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    rememberMe: new FormControl(false, { nonNullable: true }),
  });

  readonly showPassword = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly justRegistered = signal(false);
  readonly sessionExpired = signal(false);
  readonly signedOut = signal(false);
  readonly showDemoAccounts = environment.apiModes.auth === 'mock';
  private returnUrl: string | null = null; // validated later, by postLoginUrl()

  readonly demoAccounts = [
    { label: 'Employee', email: 'employee@resolvex.dev' },
    { label: 'IT Support', email: 'support@resolvex.dev' },
    { label: 'HR', email: 'hr@resolvex.dev' },
    { label: 'Admin', email: 'admin@resolvex.dev' },
  ];

  // Lifecycle hook: runs once after the component's inputs are set.
  // We read /login?registered=true, set by the Register page.
  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.justRegistered.set(params.get('registered') === 'true');
    this.sessionExpired.set(params.get('expired') === 'true');
    this.returnUrl = params.get('returnUrl');
    this.signedOut.set(params.get('signedOut') === 'true');
  }

  // Show an error only after the user has interacted with the field.
  isInvalid(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  fillDemo(email: string): void {
    this.form.patchValue({ email }); // patchValue updates only the keys given
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // reveals every error at once
      return;
    }

    this.errorMessage.set('');
    this.submitting.set(true);

    this.auth
      .login(this.form.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef), // unsubscribe if the user leaves the page
        finalize(() => this.submitting.set(false)), // runs on success, error or cancel
      )
      .subscribe({
        next: (user) => void this.router.navigateByUrl(postLoginUrl(this.returnUrl, user.role)),
        error: (error: Error) => this.errorMessage.set(error.message),
      });
  }
}