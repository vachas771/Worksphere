import { TestBed } from '@angular/core/testing';
import { MOCK_NOTIFICATIONS } from '../../mock-data/mock-notifications';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
  });

  it('lists notifications newest first', () => {
    const times = service.notifications().map((n) => new Date(n.createdAt).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it('counts unread notifications', () => {
    expect(service.unreadCount()).toBe(MOCK_NOTIFICATIONS.filter((n) => !n.read).length);
  });

  it('marks one notification as read without touching the mock source', () => {
    const before = service.unreadCount();
    service.markAsRead(1);
    expect(service.unreadCount()).toBe(before - 1);
    expect(MOCK_NOTIFICATIONS.find((n) => n.id === 1)!.read).toBe(false);
  });

  it('marks everything as read', () => {
    service.markAllAsRead();
    expect(service.unreadCount()).toBe(0);
  });
});