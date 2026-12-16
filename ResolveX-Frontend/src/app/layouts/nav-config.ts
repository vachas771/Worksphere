import { NavItem } from '../models/nav.model';

export const EMPLOYEE_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'bi-speedometer2', route: '/employee/dashboard' },
  { label: 'Create Ticket', icon: 'bi-plus-circle', route: '/employee/create-ticket' },
  { label: 'My Tickets', icon: 'bi-ticket-perforated', route: '/employee/tickets' },
  { label: 'Knowledge Base', icon: 'bi-book', route: '/employee/knowledge-base' },
  { label: 'AI Assistant', icon: 'bi-robot', route: '/employee/assistant' },
  { label: 'Profile', icon: 'bi-person-circle', route: '/employee/profile' },
];

export const SUPPORT_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'bi-speedometer2', route: '/support/dashboard' },
  { label: 'Ticket Queue', icon: 'bi-inbox', route: '/support/queue' },
  { label: 'Assigned Tickets', icon: 'bi-person-check', route: '/support/assigned' },
  { label: 'Resolution History', icon: 'bi-clock-history', route: '/support/history' },
  { label: 'Profile', icon: 'bi-person-circle', route: '/support/profile' },
];

export const HR_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'bi-speedometer2', route: '/hr/dashboard' },
  { label: 'Requests', icon: 'bi-card-checklist', route: '/hr/requests' },
  { label: 'Profile', icon: 'bi-person-circle', route: '/hr/profile' },
];

export const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'bi-speedometer2', route: '/admin/dashboard' },
  { label: 'Users', icon: 'bi-people', route: '/admin/users' },
  { label: 'Departments', icon: 'bi-diagram-3', route: '/admin/departments' },
  { label: 'Categories', icon: 'bi-tags', route: '/admin/categories' },
  { label: 'All Tickets', icon: 'bi-ticket-detailed', route: '/admin/tickets' },
  { label: 'Reports', icon: 'bi-bar-chart-line', route: '/admin/reports' },
  { label: 'Settings', icon: 'bi-gear', route: '/admin/settings' },
  { label: 'Profile', icon: 'bi-person-circle', route: '/admin/profile' },
];