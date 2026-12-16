import { AppNotification } from '../models/notification.model';

const minutesAgo = (minutes: number): string => new Date(Date.now() - minutes * 60 * 1000).toISOString();

// Newest first.
export const MOCK_NOTIFICATIONS: AppNotification[] = [
  { id: 1, type: 'assignment', title: 'Ticket assigned', message: 'TKT-1042 "Laptop running slowly" was assigned to Priya Nair.', createdAt: minutesAgo(12), read: false },
  { id: 2, type: 'comment', title: 'New comment', message: 'IT Support replied on TKT-1038 (VPN not connecting).', createdAt: minutesAgo(95), read: false },
  { id: 3, type: 'ticket-update', title: 'Ticket resolved', message: 'TKT-1031 "Outlook login issue" was marked as resolved.', createdAt: minutesAgo(26 * 60), read: false },
  { id: 4, type: 'system', title: 'Scheduled maintenance', message: 'VPN will be unavailable on Sunday from 2:00 to 4:00 AM.', createdAt: minutesAgo(50 * 60), read: true },
  { id: 5, type: 'ticket-update', title: 'Status changed', message: 'TKT-1027 moved to In Progress.', createdAt: minutesAgo(80 * 60), read: true },
];