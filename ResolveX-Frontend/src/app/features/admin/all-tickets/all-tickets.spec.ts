import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { AdminService } from '../../../services/admin.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { AllTickets } from './all-tickets';

describe('AllTickets', () => {
  let fixture: ComponentFixture<AllTickets>;
  let component: AllTickets;
  let el: HTMLElement;

  const create = () => {
    fixture = TestBed.createComponent(AllTickets);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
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
  const header = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('th button')).find((b) => b.textContent?.includes(label))!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AllTickets],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();
  });

  it('shows the loader first, then the most recently updated tickets from both teams', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();

    await settle();
    expect(rows().length).toBe(5);
    expect(rows()[0].textContent).toContain('TKT-1046');
    expect(text()).toContain('Showing 1–5 of 31');
  });

  it('filters by team', async () => {
    create();
    await settle();
    component.filters.controls.team.setValue('hr');
    await settle();
    expect(text()).toContain('of 12');
  });

  it('combines filters', async () => {
    create();
    await settle();
    component.filters.controls.team.setValue('hr');
    component.filters.controls.priority.setValue('critical');
    await settle();
    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('TKT-1025');
  });

  it('filters by status', async () => {
    create();
    await settle();
    component.filters.controls.status.setValue('closed');
    await settle();
    expect(rows().length).toBe(3);
    expect(rows()[0].textContent).toContain('TKT-1021');
  });

  it('waits for the user to stop typing before searching', async () => {
    create();
    await settle();

    component.filters.controls.search.setValue('kavya');
    await sleep(100);
    expect(component.criteria().search).toBe(''); // still inside the 300 ms window

    await sleep(300);
    await settle();
    expect(component.criteria().search).toBe('kavya');
    expect(text()).toContain('of 5');
  });

  it('sorts by priority and announces it with aria-sort', async () => {
    create();
    await settle();
    header('Priority').click();
    await settle();
    expect(header('Priority').closest('th')?.getAttribute('aria-sort')).toBe('descending');
    expect(rows()[0].textContent).toContain('TKT-1043');
  });

  it('expands and collapses a ticket\'s details, with a link to its workspace', async () => {
    create();
    await settle();
    const toggle = rows()[0].querySelector('button.btn-link') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.textContent).toContain('Hide details');
    expect(rows()[0].textContent).toContain('The external monitor flickers every few minutes.');
    expect(rows()[0].querySelector('a[href="/support/tickets/TKT-1046"]')).not.toBeNull();

    toggle.click();
    fixture.detectChanges();
    expect(rows()[0].textContent).not.toContain('The external monitor flickers');
  });

  it('explains an empty result and clears the filters', async () => {
    create();
    await settle();
    component.filters.controls.team.setValue('hr');
    component.filters.controls.status.setValue('closed');
    component.filters.controls.priority.setValue('critical');
    await settle();
    expect(rows().length).toBe(0);
    expect(text()).toContain('No tickets match your filters');

    component.clearFilters();
    await settle();
    expect(rows().length).toBe(5);
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(AdminService), 'queryTickets').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});