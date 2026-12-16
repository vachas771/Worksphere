import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <main class="container py-5 text-center" style="max-width: 32rem">
      <p class="display-1 fw-bold text-primary mb-0">404</p>
      <h1 class="h4">Page not found</h1>
      <p class="text-body-secondary">The page you are looking for does not exist or was moved.</p>
      <a class="btn btn-primary" [routerLink]="homeLink()">
        {{ auth.isAuthenticated() ? 'Back to my dashboard' : 'Go to sign in' }}
      </a>
    </main>
  `,
})
export class NotFound {
  readonly auth = inject(AuthService);

  readonly homeLink = computed(() => {
    const role = this.auth.role();
    return role ? this.auth.homeRouteFor(role) : '/login';
  });
}