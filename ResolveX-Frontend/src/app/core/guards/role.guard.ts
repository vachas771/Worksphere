import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { UserRole } from '../../models/user.model';
import { AuthService } from '../services/auth.service';
import { loginRedirect } from './auth.guard';

// A guard FACTORY (a function that returns a guard). The inner function is a CLOSURE,
// so it still remembers `roles` after roleGuard() has returned.
//
//   canMatch: [roleGuard('admin')]
//
// CanMatch runs while the router is MATCHING routes, before a lazy chunk downloads,
// so a user without the role never even receives that area's code.
export function roleGuard(...roles: UserRole[]): CanMatchFn {
  return (_route, segments) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const role = auth.role();
    if (role === null) {
      // The router passes the URL segments it is trying to match. We rebuild the path from them.
      return loginRedirect(router, '/' + segments.map((segment) => segment.path).join('/'));
    }
    return roles.includes(role) ? true : router.createUrlTree(['/forbidden']);
  };
}