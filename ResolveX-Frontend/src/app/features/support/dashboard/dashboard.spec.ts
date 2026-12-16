import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { SupportService } from '../../../services/support.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Dashboard } from './dashboard';

describe('Support Dashboard', () => {
  let fixture: ComponentFixture<Dashboard>;
  let el: HTMLElement;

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
      providers: [provideRouter([{ path: 'support/queue', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'support@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first and greets the agent by name', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();
    await settle();
    expect(el.querySelector('h1')?.textContent).toContain('Priya');
  });

  it('shows the six stat values', async () => {
    create();
    await settle();
    const values = Array.from(el.querySelectorAll('.rx-stat__value')).map((v) => v.textContent?.trim());
    expect(values).toEqual(['8', '6', '4', '3', '3', '3']); // assigned, pending, in progress, resolved, critical, SLA approaching
    expect(el.textContent).toContain('3 already overdue');
  });

  it('lists the five most urgent tickets, most overdue first', async () => {
    create();
    await settle();
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(5);
    expect(rows[0].textContent).toContain('TKT-1003');
    expect(rows[0].textContent).toContain('Overdue');
  });

  it('opens the queue from the header action', async () => {
    create();
    fixture.componentInstance.openQueue();
    await sleep();
    expect(TestBed.inject(Router).url).toBe('/support/queue');
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(SupportService), 'getDashboard').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});