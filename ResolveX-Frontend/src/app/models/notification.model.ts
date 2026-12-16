export type NotificationType = 'ticket-update' | 'assignment' | 'comment' | 'system';

export interface AppNotification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string; // ISO date string: it survives JSON, which the API will send
  read: boolean;
}

export const NOTIFICATION_ICONS: Record<NotificationType, string> = {
  'ticket-update': 'bi-arrow-repeat',
  assignment: 'bi-person-plus',
  comment: 'bi-chat-left-text',
  system: 'bi-megaphone',
};