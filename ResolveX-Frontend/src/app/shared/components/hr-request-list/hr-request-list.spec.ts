import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { HrScope } from '../../../models/hr.model';
import { HrService } from '../../../services/hr.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { HrRequestList } from './hr-request-list';

describe('HrRequestList', () => {
  let fixture: ComponentFixture<HrRequestList>;
  let component: HrRequestList;
  let el: HTMLElement;

  // `scope` is set BEFORE the first detectChanges. Spies on services must be
  // installed before create(), because loading starts right away.
  const create = (scope: HrScope) => {
    fixture = TestBed.createComponent(HrRequestList);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('scope', scope);
    fixture.detectChanges();
  };

  const settle = async () => {
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
  };

  const rows = () => el.querySelectorAll('tbody tr');
  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');
  const buttonWithText = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes(label));

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HrRequestList],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'hr@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first, then the New view with the closest deadline on top', async () => {
    create('new');
    expect(el.querySelector('app-loader')).not.toBeNull();

    await settle();
    expect(rows().length).toBe(3);
    expect(rows()[0].textContent).toContain('TKT-1028');
    expect(text()).toContain('Showing 1–3 of 3');
  });

  it('shows the approval state next to the status', async () => {
    create('approvals');
    await settle();
    expect(rows().length).toBe(3);
    expect(text()).toContain('Awaiting approval');
  });

  it('shows an Assigned to column in the active view, but no Assign button', async () => {
    create('active');
    await settle();
    expect(rows()[0].textContent).toContain('TKT-1019');
    expect(text()).toContain('Assigned to');
    expect(buttonWithText('Assign to me')).toBeUndefined();
  });

  it('shows rejected requests in the completed view', async () => {
    create('completed');
    await settle();
    expect(rows().length).toBe(4);
    expect(rows()[0].textContent).toContain('TKT-1020');
    expect(text()).toContain('Rejected');
  });

  it('lists only the HR categories in the type filter', async () => {
    create('new');
    await settle();
    const options = Array.from(el.querySelectorAll('#hr-category option')).map((o) => o.textContent?.trim());
    expect(options).toEqual(['All types', 'Employee ID Card', 'Office Maintenance', 'Furniture', 'Electricity and AC']);
  });

  it('filters by category straight away', async () => {
    create('active');
    await settle();
    component.filters.controls.categoryId.setValue(9);
    await settle();
    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('TKT-1024');
  });

  it('waits for the user to stop typing before searching', async () => {
    create('new');
    await settle();

    component.filters.controls.search.setValue('kavya');
    await sleep(100);
    expect(component.query().search).toBe(''); // still inside the 300 ms window

    await sleep(300);
    await settle();
    expect(component.query().search).toBe('kavya');
    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('TKT-1029');
  });

  it('sorts by a column and announces it with aria-sort', async () => {
    create('new');
    await settle();
    const header = buttonWithText('Priority')!;

    header.click();
    await settle();
    expect(header.closest('th')?.getAttribute('aria-sort')).toBe('descending');
    expect(rows()[0].textContent).toContain('TKT-1028'); // the only high-priority one
  });

  it('assigns a request to the signed-in agent and removes it from the New view', async () => {
    create('new');
    await settle();

    buttonWithText('Assign to me')!.click();
    await settle();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('TKT-1028 is now assigned to you.');
    expect(text()).toContain('Showing 1–2 of 2');
    expect(rows()[0].textContent).toContain('TKT-1029');
  });

  it('explains an empty result and clears the filters', async () => {
    create('completed');
    await settle();
    component.filters.controls.priority.setValue('critical');
    await settle();
    expect(rows().length).toBe(0);
    expect(text()).toContain('No requests match your filters');

    component.clearFilters();
    await settle();
    expect(rows().length).toBe(4);
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(HrService), 'queryRequests').and.returnValue(throwError(() => new Error('Server down')));
    create('new');
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});