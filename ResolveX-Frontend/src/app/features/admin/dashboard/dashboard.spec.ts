import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { AdminService } from '../../../services/admin.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Dashboard } from './dashboard';

describe('Admin Dashboard', () => {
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

  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideRouter([{ path: 'admin/users', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first and greets the admin by name', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();
    await settle();
    expect(el.querySelector('h1')?.textContent).toContain('Neha');
  });

  it('shows the six stat values with their hints', async () => {
    create();
    await settle();
    const values = Array.from(el.querySelectorAll('.rx-stat__value')).map((v) => v.textContent?.trim());
    expect(values).toEqual(['11', '31', '23', '4', '4', '3']);
    expect(text()).toContain('9 unassigned');
    expect(text()).toContain('5 more at risk');
  });

  it('lists the most urgent tickets from both teams, most overdue first', async () => {
    create();
    await settle();
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(5);
    expect(rows[0].textContent).toContain('TKT-1003');
    expect(rows[0].textContent).toContain('Overdue');
    expect(el.querySelector('a[href="/hr/requests/TKT-1026"]')).not.toBeNull(); // an HR ticket links to the HR workspace
    expect(el.querySelector('a[href="/support/tickets/TKT-1003"]')).not.toBeNull();
  });

  it('shows workload per team and users per role', async () => {
    create();
    await settle();
    expect(text()).toContain('IT Support');
    expect(text()).toContain('15 open of 19');
    expect(text()).toContain('8 open of 12');
    expect(text()).toContain('Super Admin');
  });

  it('opens the users page from the header action', async () => {
    create();
    fixture.componentInstance.openUsers();
    await sleep();
    expect(TestBed.inject(Router).url).toBe('/admin/users');
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(AdminService), 'getDashboard').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});