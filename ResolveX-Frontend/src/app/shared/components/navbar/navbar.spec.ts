import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { mockApiProviders } from '../../../testing/test-utils';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let fixture: ComponentFixture<Navbar>;
  let el: HTMLElement;
  let notifications: NotificationService;

  const bellButton = () => el.querySelector('button[aria-controls="notification-menu"]') as HTMLButtonElement;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    notifications = TestBed.inject(NotificationService);
    fixture = TestBed.createComponent(Navbar);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('shows the unread count on the bell', () => {
    expect(el.querySelector('.rx-nav__badge')?.textContent?.trim()).toBe(String(notifications.unreadCount()));
  });

  it('opens the notification list when the bell is clicked', () => {
    bellButton().click();
    fixture.detectChanges();
    expect(el.querySelector('#notification-menu')).not.toBeNull();
    expect(el.querySelectorAll('.rx-note').length).toBe(notifications.notifications().length);
  });

  it('marks a notification as read when it is clicked', () => {
    const before = notifications.unreadCount();
    bellButton().click();
    fixture.detectChanges();

    (el.querySelector('.rx-note.is-unread') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(notifications.unreadCount()).toBe(before - 1);
  });

  it('closes the menu when the user clicks elsewhere', () => {
    bellButton().click();
    fixture.detectChanges();

    document.body.click();
    fixture.detectChanges();
    expect(el.querySelector('#notification-menu')).toBeNull();
  });

  it('closes the menu on Escape', () => {
    bellButton().click();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(el.querySelector('#notification-menu')).toBeNull();
  });

  it('emits menuToggle from the hamburger and mirrors sidebarOpen in aria-expanded', () => {
    let toggles = 0;
    fixture.componentInstance.menuToggle.subscribe(() => toggles++);
    const burger = el.querySelector('.rx-nav__menu-btn') as HTMLButtonElement;

    burger.click();
    expect(toggles).toBe(1);

    fixture.componentRef.setInput('sidebarOpen', true);
    fixture.detectChanges();
    expect(burger.getAttribute('aria-expanded')).toBe('true');
  });

  it('shows the initials of the signed-in user', async () => {
    const auth = TestBed.inject(AuthService);
    await firstValueFrom(auth.login({ email: 'employee@resolvex.dev', password: 'x', rememberMe: false }));
    fixture.detectChanges();
    expect(el.querySelector('.rx-avatar')?.textContent?.trim()).toBe('AS');
  });
});