import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { SupportScope } from '../../../models/support.model';
import { SupportService } from '../../../services/support.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { SupportTicketList } from './support-ticket-list';

describe('SupportTicketList', () => {
  let fixture: ComponentFixture<SupportTicketList>;
  let component: SupportTicketList;
  let el: HTMLElement;

  // `scope` is set BEFORE the first detectChanges. Spies on services must be
  // installed before create(), because loading starts right away.
  const create = (scope: SupportScope) => {
    fixture = TestBed.createComponent(SupportTicketList);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('scope', scope);
    fixture.detectChanges();
  };

  // 1) flush effects (the signal -> stream bridge), 2) let the mock "network"
  // answer, 3) render, 4) repeat once for any follow-up work.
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
      imports: [SupportTicketList],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'support@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first, then the first page of the queue', async () => {
    create('queue');
    expect(el.querySelector('app-loader')).not.toBeNull();

    await settle();
    expect(rows().length).toBe(5);
    expect(rows()[0].textContent).toContain('TKT-1041'); // closest deadline
    expect(text()).toContain('Showing 1–5 of 6');
  });

  it('shows the agent\'s own tickets in the assigned scope, with an Assigned to column', async () => {
    create('assigned');
    await settle();
    expect(rows()[0].textContent).toContain('TKT-1003'); // most overdue
    expect(text()).toContain('Assigned to');
    expect(buttonWithText('Assign to me')).toBeUndefined(); // only the queue has this action
  });

  it('shows finished tickets and a Resolved column in the history scope', async () => {
    create('history');
    await settle();
    expect(rows().length).toBe(4);
    expect(rows()[0].textContent).toContain('TKT-1032');
    expect(text()).toContain('Resolved');
  });

  it('filters by priority straight away', async () => {
    create('queue');
    await settle();
    component.filters.controls.priority.setValue('critical');
    await settle();
    expect(rows().length).toBe(2);
  });

  it('waits for the user to stop typing before searching', async () => {
    create('queue');
    await settle();

    component.filters.controls.search.setValue('kavya');
    await sleep(100);
    expect(component.query().search).toBe(''); // still inside the 300 ms window

    await sleep(300);
    await settle();
    expect(component.query().search).toBe('kavya');
    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('TKT-1043');
  });

  it('sorts by a column and announces it with aria-sort', async () => {
    create('queue');
    await settle();
    const header = buttonWithText('Priority')!;

    header.click();
    await settle();
    expect(header.closest('th')?.getAttribute('aria-sort')).toBe('descending');
    expect(rows()[0].textContent).toContain('TKT-1043'); // critical first

    header.click();
    await settle();
    expect(header.closest('th')?.getAttribute('aria-sort')).toBe('ascending');
  });

  it('assigns a queue ticket to the signed-in agent and removes it from the queue', async () => {
    create('queue');
    await settle();

    buttonWithText('Assign to me')!.click();
    await settle();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('TKT-1041 is now assigned to you.');
    expect(text()).toContain('Showing 1–5 of 5');
    expect(rows()[0].textContent).toContain('TKT-1039');
  });

  it('explains an empty result and clears the filters', async () => {
    create('history');
    await settle();
    component.filters.controls.priority.setValue('critical');
    await settle();
    expect(rows().length).toBe(0);
    expect(text()).toContain('No tickets match your filters');

    component.clearFilters();
    await settle();
    expect(rows().length).toBe(4);
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(SupportService), 'queryTickets').and.returnValue(throwError(() => new Error('Server down')));
    create('queue');
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});