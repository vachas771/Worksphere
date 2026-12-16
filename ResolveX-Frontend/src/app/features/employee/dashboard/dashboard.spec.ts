import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { TicketService } from '../../../services/ticket.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let fixture: ComponentFixture<Dashboard>;
  let el: HTMLElement;

  // The component starts loading in its constructor, so tests that spy on a
  // service must do so BEFORE calling create().
  const create = () => {
    fixture = TestBed.createComponent(Dashboard);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };

  const settle = async () => {
    await sleep();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideRouter([{ path: 'employee/create-ticket', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'employee@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first', () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();
  });

  it('greets the user by first name', async () => {
    create();
    await settle();
    expect(el.querySelector('h1')?.textContent).toContain('Aarav');
  });

  it('shows the four stat values once loaded', async () => {
    create();
    await settle();
    const values = Array.from(el.querySelectorAll('.rx-stat__value')).map((v) => v.textContent?.trim());
    expect(values).toEqual(['10', '4', '3', '3']);
  });

  it('lists the five most recent tickets, newest first', async () => {
    create();
    await settle();
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(5);
    expect(rows[0].textContent).toContain('TKT-1046');
  });

  it('marks a notification as read when it is clicked', async () => {
    create();
    await settle();
    const store = TestBed.inject(NotificationService);
    const before = store.unreadCount();

    (el.querySelector('.rx-feed__item.is-unread') as HTMLButtonElement).click();
    expect(store.unreadCount()).toBe(before - 1);
  });

  it('navigates to the create-ticket page from the header action', async () => {
    create();
    fixture.componentInstance.onNewTicket();
    await sleep();
    expect(TestBed.inject(Router).url).toBe('/employee/create-ticket');
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(TicketService), 'getTicketsForUser').and.returnValue(
      throwError(() => new Error('Server down')),
    );
    create();
    await settle();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});