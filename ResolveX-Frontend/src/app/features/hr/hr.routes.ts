import { Routes } from '@angular/router';
import { HrLayout } from '../../layouts/hr-layout/hr-layout';

export const HR_ROUTES: Routes = [
  {
    path: '',
    component: HrLayout,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // REAL pages (Phase 9), each lazy loaded as its own chunk
      {
        path: 'dashboard',
        title: 'HR dashboard | ResolveX',
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        // ?scope=approvals is bound into the `scope` input of HrRequests
        path: 'requests',
        title: 'Requests | ResolveX',
        loadComponent: () => import('./hr-requests/hr-requests').then((m) => m.HrRequests),
      },
      {
        // Unlike the IT page, this URL starts with /hr/requests, so the
        // "Requests" sidebar item stays highlighted while you manage one.
        path: 'requests/:id',
        title: 'Manage request | ResolveX',
        loadComponent: () => import('./request-management/request-management').then((m) => m.RequestManagement),
      },

      {
        path: 'profile',
        title: 'Profile | ResolveX',
        loadComponent: () => import('../profile/profile').then((m) => m.Profile),
      },
    ],
  },
];