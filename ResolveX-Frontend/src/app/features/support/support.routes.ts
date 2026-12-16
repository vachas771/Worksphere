import { Routes } from '@angular/router';
import { SupportLayout } from '../../layouts/support-layout/support-layout';

export const SUPPORT_ROUTES: Routes = [
  {
    path: '',
    component: SupportLayout,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // REAL pages (Phase 8), each lazy loaded as its own chunk
      {
        path: 'dashboard',
        title: 'Support dashboard | ResolveX',
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'queue',
        title: 'Ticket queue | ResolveX',
        loadComponent: () => import('./ticket-queue/ticket-queue').then((m) => m.TicketQueue),
      },
      {
        path: 'assigned',
        title: 'Assigned tickets | ResolveX',
        loadComponent: () => import('./assigned-tickets/assigned-tickets').then((m) => m.AssignedTickets),
      },
      {
        path: 'history',
        title: 'Resolution history | ResolveX',
        loadComponent: () => import('./resolution-history/resolution-history').then((m) => m.ResolutionHistory),
      },
      {
        path: 'tickets/:id', // :id is bound into the `id` input of TicketManagement
        title: 'Manage ticket | ResolveX',
        loadComponent: () => import('./ticket-management/ticket-management').then((m) => m.TicketManagement),
      },

      {
        path: 'profile',
        title: 'Profile | ResolveX',
        loadComponent: () => import('../profile/profile').then((m) => m.Profile),
      },
    ],
  },
];