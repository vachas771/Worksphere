import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';
import { EmployeeLayout } from '../../layouts/employee-layout/employee-layout';

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    component: EmployeeLayout,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        title: 'Dashboard | ResolveX',
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'create-ticket',
        title: 'Create ticket | ResolveX',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./create-ticket/create-ticket').then((m) => m.CreateTicket),
      },
      {
        path: 'tickets',
        title: 'My tickets | ResolveX',
        loadComponent: () => import('./my-tickets/my-tickets').then((m) => m.MyTickets),
      },
      {
        path: 'tickets/:id',
        title: 'Ticket details | ResolveX',
        loadComponent: () => import('./ticket-details/ticket-details').then((m) => m.TicketDetails),
      },
      {
        path: 'knowledge-base',
        title: 'Knowledge Base | ResolveX',
        loadComponent: () => import('./knowledge-base/knowledge-base').then((m) => m.KnowledgeBase),
      },
      {
        path: 'assistant',
        title: 'AI Assistant | ResolveX',
        loadComponent: () => import('../chatbot/resolvex-assistant/resolvex-assistant').then((m) => m.ResolvexAssistant),
      },
      {
        path: 'profile',
        title: 'Profile | ResolveX',
        loadComponent: () => import('../profile/profile').then((m) => m.Profile),
      },
    ],
  },
];