import { Route, Routes } from '@angular/router';
import { AppArea, AREA_ROLES } from './core/guards/access';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';

// Every area gets the same two layers of protection (see "defense in depth" in the notes):
//   canMatch    : runs BEFORE the lazy chunk downloads, and checks the role
//   canActivate : runs again on activation, and checks the user is signed in
const protect = (area: AppArea): Pick<Route, 'canMatch' | 'canActivate'> => ({
  canMatch: [roleGuard(...AREA_ROLES[area])],
  canActivate: [authGuard],
});

export const routes: Routes = [
  // ----- Public pages (a signed-in user is sent to their dashboard) -----
  {
    path: 'login',
    title: 'Sign in | ResolveX',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'Create account | ResolveX',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: 'forgot-password',
    title: 'Reset password | ResolveX',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    title: 'Choose a new password | ResolveX',
    loadComponent: () => import('./features/auth/reset-password/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'forbidden',
    title: 'Access denied | ResolveX',
    loadComponent: () => import('./features/forbidden/forbidden').then((m) => m.Forbidden),
  },

  // ----- Role areas, each lazy-loaded AND protected -----
  { path: 'employee', ...protect('employee'), loadChildren: () => import('./features/employee/employee.routes').then((m) => m.EMPLOYEE_ROUTES) },
  { path: 'support', ...protect('support'), loadChildren: () => import('./features/support/support.routes').then((m) => m.SUPPORT_ROUTES) },
  { path: 'hr', ...protect('hr'), loadChildren: () => import('./features/hr/hr.routes').then((m) => m.HR_ROUTES) },
  { path: 'admin', ...protect('admin'), loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES) },

  // ----- Developer page from Phase 2: administrators only -----
  {
    path: 'ui-kit',
    canMatch: [roleGuard('admin')],
    loadComponent: () => import('./features/ui-kit/ui-kit').then((m) => m.UiKit),
  },

  // ----- Fallbacks (order matters: the wildcard stays last) -----
  { path: '', redirectTo: 'login', pathMatch: 'full' }, // a signed-in user is then bounced on to their dashboard by guestGuard
  {
    path: '**',
    title: 'Page not found | ResolveX',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];