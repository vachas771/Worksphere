import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { HrService } from '../../../services/hr.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Dashboard } from './dashboard';

describe('HR Dashboard', () => {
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
      providers: [provideRouter([{ path: 'hr/requests', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'hr@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first and greets the user by name', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();
    await settle();
    expect(el.querySelector('h1')?.textContent).toContain('Rohan');
  });

  it('shows the four stat values and links each card to its tab', async () => {
    create();
    await settle();
    const values = Array.from(el.querySelectorAll('.rx-stat__value')).map((v) => v.textContent?.trim());
    expect(values).toEqual(['3', '3', '5', '4']); // new, pending approvals, in progress, completed
    expect(el.textContent).toContain('1 rejected');

    const hrefs = Array.from(el.querySelectorAll<HTMLAnchorElement>('a.rx-stat-link')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/hr/requests?scope=new', '/hr/requests?scope=approvals', '/hr/requests?scope=active', '/hr/requests?scope=completed',
    ]);
  });

  it('lists pending approvals, closest deadline first', async () => {
    create();
    await settle();
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(3);
    expect(rows[0].textContent).toContain('TKT-1028');
    expect(rows[0].textContent).toContain('Awaiting approval');
  });

  it('breaks requests down by type', async () => {
    create();
    await settle();
    const items = el.querySelectorAll('.rx-types__item');
    expect(items.length).toBe(4);
    expect(items[0].textContent).toContain('Employee ID Card');
    expect(items[0].textContent).toContain('3 open · 4 total');
  });

  it('opens the approvals tab from the header action', async () => {
    create();
    fixture.componentInstance.openApprovals();
    await sleep();
    expect(TestBed.inject(Router).url).toBe('/hr/requests?scope=approvals');
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(HrService), 'getDashboard').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});