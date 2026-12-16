import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Builds the redirect to the sign-in page. A UrlTree is a router address object:
// RETURNING one tells the router "go there instead", with no navigate() side effects.
export function loginRedirect(router: Router, returnUrl: string): UrlTree {
  return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
}

// A functional guard: just a function. inject() works inside it because the router
// calls it in an "injection context".
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated() ? true : loginRedirect(router, state.url); // state.url keeps the query string
};