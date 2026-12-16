import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // signOut() navigates here BEFORE clearing the session. Letting this visit through is harmless:
  // the worst a crafted link can do is show the sign-in page to someone already signed in.
  if (route.queryParamMap.get('signedOut') === 'true') return true;

  const role = auth.role();
  return role === null ? true : router.createUrlTree([auth.homeRouteFor(role)]);
};