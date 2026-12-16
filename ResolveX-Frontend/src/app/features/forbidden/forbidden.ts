import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { USER_ROLE_LABELS } from '../../models/user.model';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  template: `
    <main class="container py-5 text-center" style="max-width: 34rem">
      <p class="display-1 fw-bold text-primary mb-0">403</p>
      <h1 class="h4">You do not have access to this page</h1>
      @if (roleLabel(); as label) {
        <p class="text-body-secondary">
          Your account ({{ label }}) is not allowed to open it. If you think this is a mistake,
          ask an administrator to check your role.
        </p>
      } @else {
        <p class="text-body-secondary">Sign in with an account that has access to this page.</p>
      }
      <a class="btn btn-primary" [routerLink]="homeLink()">
        {{ auth.isAuthenticated() ? 'Back to my dashboard' : 'Go to sign in' }}
      </a>
    </main>
  `,
})
export class Forbidden {
  readonly auth = inject(AuthService);

  readonly roleLabel = computed(() => {
    const role = this.auth.role();
    return role ? USER_ROLE_LABELS[role] : '';
  });

  readonly homeLink = computed(() => {
    const role = this.auth.role();
    return role ? this.auth.homeRouteFor(role) : '/login';
  });
}