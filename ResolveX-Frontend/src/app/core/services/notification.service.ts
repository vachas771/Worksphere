import { Injectable, computed, signal } from '@angular/core';
import { MOCK_NOTIFICATIONS } from '../../mock-data/mock-notifications';
import { AppNotification } from '../../models/notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  // STORE: private and writable. Only this service can change it.
  private readonly items = signal<AppNotification[]>(this.fetchNotifications());

  // Components get a read-only view.
  readonly notifications = this.items.asReadonly();

  // SELECTOR: recalculates automatically when `items` changes.
  readonly unreadCount = computed(() => this.items().filter((n) => !n.read).length);

  // ACTIONS: each one builds NEW objects with spread instead of editing the old ones.
  markAsRead(id: number): void {
    this.items.update((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  markAllAsRead(): void {
    this.items.update((list) => list.map((n) => ({ ...n, read: true })));
  }

  // The ONLY place that knows the data is fake. In Phase 14 this becomes an
  // HttpClient call through the same API-contract pattern we used for AuthApi.
  private fetchNotifications(): AppNotification[] {
    return MOCK_NOTIFICATIONS.map((n) => ({ ...n })); // copy, so we never mutate the mock
  }
}