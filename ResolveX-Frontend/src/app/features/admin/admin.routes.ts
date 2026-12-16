import { Routes } from '@angular/router';
import { AdminLayout } from '../../layouts/admin-layout/admin-layout';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';


export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayout,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // REAL pages (Phase 10), each lazy loaded as its own chunk
      {
        path: 'dashboard',
        title: 'Admin dashboard | ResolveX',
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'users',
        title: 'Users | ResolveX',
        loadComponent: () => import('./manage-users/manage-users').then((m) => m.ManageUsers),
      },
      {
        path: 'departments',
        title: 'Departments | ResolveX',
        loadComponent: () => import('./departments/departments').then((m) => m.Departments),
      },
      {
        path: 'categories',
        title: 'Categories | ResolveX',
        loadComponent: () => import('./categories/categories').then((m) => m.Categories),
      },
      {
        path: 'tickets',
        title: 'All tickets | ResolveX',
        loadComponent: () => import('./all-tickets/all-tickets').then((m) => m.AllTickets),
      },
      {
        path: 'settings',
        title: 'Settings | ResolveX',
        canDeactivate: [unsavedChangesGuard], // asks before leaving with unsaved edits
        loadComponent: () => import('./settings/settings').then((m) => m.Settings),
      },

      // Phase 11 and later
      {
        path: 'reports',
        title: 'Reports | ResolveX',
        loadComponent: () => import('../analytics/reports/reports').then((m) => m.Reports),
      },
      {
        path: 'profile',
        title: 'Profile | ResolveX',
        loadComponent: () => import('../profile/profile').then((m) => m.Profile),
      },
    ],
  },
];