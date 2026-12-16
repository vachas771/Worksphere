import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { TicketManagement } from './ticket-management';

describe('TicketManagement', () => {
  let fixture: ComponentFixture<TicketManagement>;
  let el: HTMLElement;

  // The id input must be set BEFORE the first detectChanges().
  const create = (id = 'TKT-1042') => {
    fixture = TestBed.createComponent(TicketManagement);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
  };

  const settle = async () => {
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
  };

  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');
  const buttonWithText = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes(label));

  const type = (selector: string, value: string) => {
    const field = el.querySelector(selector) as HTMLTextAreaElement | HTMLSelectElement;
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TicketManagement],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'support@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the ticket, the requester and the SLA, including internal notes', async () => {
    create();
    await settle();
    expect(el.querySelector('h1')?.textContent).toContain('Laptop running slowly');
    expect(text()).toContain('Requested by Aarav Sharma');
    expect(el.querySelector('app-sla-badge')).not.toBeNull();
    expect(el.querySelectorAll('.rx-comment').length).toBe(3);
    expect(text()).toContain('SMART'); // the employee never sees this one
    expect(el.querySelector('.badge.text-bg-warning')?.textContent).toContain('Internal note');
  });

  it('offers only the allowed next statuses', async () => {
    create(); // Assigned -> In Progress or On Hold
    await settle();
    const options = Array.from(el.querySelectorAll('#status-select option')).map((o) => o.textContent?.trim());
    expect(options).toEqual(['Select a status', 'In Progress', 'On Hold']);
  });

  it('updates the status and shows the new badge', async () => {
    create();
    await settle();
    type('#status-select', 'in-progress');
    (el.querySelector('#status-form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await settle();

    expect(el.querySelector('.rx-badge--in-progress')).not.toBeNull();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Status updated to In Progress.');
  });

  it('makes the note required for On Hold (conditional validation)', async () => {
    create();
    await settle();
    const form = el.querySelector('#status-form') as HTMLFormElement;

    type('#status-select', 'in-progress');
    fixture.detectChanges();
    expect(fixture.componentInstance.statusForm.controls.note.valid).toBe(true); // optional here

    type('#status-select', 'on-hold');
    fixture.detectChanges();
    expect(text()).toContain('(required)');
    expect(fixture.componentInstance.statusForm.controls.note.valid).toBe(false);

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(text()).toContain('at least 10 characters');
    expect(el.querySelector('.rx-badge--assigned')).not.toBeNull(); // nothing changed
  });

  it('lets the agent take an unassigned ticket', async () => {
    create('TKT-1046');
    await settle();
    expect(text()).toContain('Unassigned');

    buttonWithText('Assign to me')!.click();
    await settle();

    expect(el.querySelector('.rx-badge--assigned')).not.toBeNull();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Ticket assigned to Priya Nair.');
    expect(text()).toContain('Assigned to Priya Nair');
  });

  it('explains why a colleague\'s ticket is read-only', async () => {
    create('TKT-1036'); // assigned to Arjun Kapoor
    await settle();
    expect(text()).toContain('assigned to Arjun Kapoor. Only they or an administrator can reassign it.');
    expect(text()).toContain('Only Arjun Kapoor can change the status');
    expect(el.querySelector('#status-form')).toBeNull();
    expect(buttonWithText('Assign to me')).toBeUndefined();
  });

  it('saves an internal note that employees would not receive', async () => {
    create();
    await settle();
    buttonWithText('Internal note')!.click();
    fixture.detectChanges();
    expect(text()).toContain('Only IT staff can see internal notes.');

    type('#comment', 'Ordered a replacement SSD for next week.');
    (el.querySelector('app-comment-form form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await settle();

    expect(el.querySelectorAll('.badge.text-bg-warning').length).toBe(2);
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Internal note saved.');
  });

  it('sends a normal reply to the employee by default', async () => {
    create();
    await settle();
    expect(text()).toContain('Aarav Sharma will see this reply.');

    type('#comment', 'Please restart the laptop before 3 pm.');
    (el.querySelector('app-comment-form form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await settle();

    expect(el.querySelectorAll('.rx-comment').length).toBe(4);
    expect(el.querySelectorAll('.badge.text-bg-warning').length).toBe(1); // still just the old internal note
  });

  it('shows an error for a ticket outside the IT queue', async () => {
    create('TKT-1019'); // employee ID card (HR)
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Ticket not found in the IT queue.');
  });
});