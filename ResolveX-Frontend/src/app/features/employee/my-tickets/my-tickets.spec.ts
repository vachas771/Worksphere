import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { TicketService } from '../../../services/ticket.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { MyTickets } from './my-tickets';

describe('MyTickets', () => {
  let fixture: ComponentFixture<MyTickets>;
  let component: MyTickets;
  let el: HTMLElement;

  // The component starts loading as soon as it is created, so tests that
  // spy on a service must do so BEFORE calling create().
  const create = () => {
    fixture = TestBed.createComponent(MyTickets);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };

  const settle = async () => {
    fixture.detectChanges(); // flush the effect that starts the request
    await sleep();
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
  };

  const rows = () => el.querySelectorAll('tbody tr');
  const button = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes(label))!;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MyTickets],
      providers: [provideRouter([{ path: 'employee/create-ticket', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'employee@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader on the first load', () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();
  });

  it('shows the first page, newest first', async () => {
    create();
    await settle();
    expect(rows().length).toBe(5);
    expect(rows()[0].textContent).toContain('TKT-1046');
    expect(el.textContent).toContain('Unassigned');
  });

  it('moves to the next page', async () => {
    create();
    await settle();
    Array.from(el.querySelectorAll<HTMLButtonElement>('button.page-link')).find((b) => b.textContent?.trim() === '2')!.click();
    await settle();
    expect(rows()[0].textContent).toContain('TKT-1027');
  });

  it('changes the page size', async () => {
    create();
    await settle();
    component.setPageSize(10);
    await settle();
    expect(rows().length).toBe(10);
  });

  it('filters by status immediately', async () => {
    create();
    await settle();
    component.filters.controls.status.setValue('closed');
    await settle();
    expect(rows().length).toBe(2);
  });

  it('waits for the user to stop typing before searching', async () => {
    create();
    await settle();

    component.filters.controls.search.setValue('vpn');
    await sleep(100);
    expect(component.query().search).toBe(''); // still inside the 300 ms window

    await sleep(300);
    await settle();
    expect(component.query().search).toBe('vpn');
    expect(rows().length).toBe(2);
  });

  it('sorts by a column and announces it with aria-sort', async () => {
    create();
    await settle();
    const header = button('Subject');
    header.click();
    await settle();

    expect(rows()[0].textContent).toContain('TKT-1012'); // "Access to shared finance drive"
    expect(header.closest('th')?.getAttribute('aria-sort')).toBe('ascending');

    header.click();
    await settle();
    expect(header.closest('th')?.getAttribute('aria-sort')).toBe('descending');
  });

  it('explains an empty result and lets the user clear the filters', async () => {
    create();
    await settle();
    component.filters.controls.priority.setValue('critical');
    await settle();
    expect(rows().length).toBe(0);
    expect(el.textContent).toContain('No tickets match your filters');

    component.clearFilters();
    await settle();
    expect(rows().length).toBe(5);
    expect(component.filters.controls.priority.value).toBe('all');
  });

  it('shows the success banner for a freshly created ticket', async () => {
    create();
    await settle();
    fixture.componentRef.setInput('created', 'TKT-1047');
    fixture.detectChanges();
    expect(el.querySelector('.alert-success')?.textContent).toContain('TKT-1047');
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(TicketService), 'queryTickets').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});