import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { RequestManagement } from './request-management';

describe('RequestManagement', () => {
  let fixture: ComponentFixture<RequestManagement>;
  let el: HTMLElement;

  // The id input must be set BEFORE the first detectChanges().
  const create = (id = 'TKT-1024') => {
    fixture = TestBed.createComponent(RequestManagement);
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
      imports: [RequestManagement],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'hr@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the request, the requester, the SLA and the approval state', async () => {
    create();
    await settle();
    expect(el.querySelector('h1')?.textContent).toContain('Standing desk for ergonomic assessment');
    expect(text()).toContain('Requested by Vikram Rao');
    expect(el.querySelector('app-sla-badge')).not.toBeNull();
    expect(el.querySelectorAll('app-approval-badge').length).toBeGreaterThan(0);
    expect(text()).toContain('Awaiting approval');
  });

  it('offers only On Hold while approval is pending', async () => {
    create();
    await settle();
    const options = Array.from(el.querySelectorAll('#status-select option')).map((o) => o.textContent?.trim());
    expect(options).toEqual(['Select a status', 'On Hold']);
    expect(text()).toContain('unlock after this request is approved');
  });

  it('approves without a note and then unlocks In Progress', async () => {
    create();
    await settle();

    buttonWithText('Approve')!.click();
    await settle();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Request approved.');
    expect(el.querySelector('#approval-form')).toBeNull(); // the decision is made
    expect(text()).toContain('Approved by Rohan Mehta');
    const options = Array.from(el.querySelectorAll('#status-select option')).map((o) => o.textContent?.trim());
    expect(options).toEqual(['Select a status', 'In Progress', 'On Hold']);
  });

  it('will not reject without a reason (button-driven conditional validation)', async () => {
    create('TKT-1029');
    await settle();

    buttonWithText('Reject')!.click();
    fixture.detectChanges();
    expect(text()).toContain('at least 10 characters to reject');
    expect(el.querySelector('#approval-form')).not.toBeNull(); // nothing changed
  });

  it('does not demand a reason when approving, even after a failed reject attempt', async () => {
    create('TKT-1029');
    await settle();

    buttonWithText('Reject')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.approvalForm.controls.note.valid).toBe(false);

    buttonWithText('Approve')!.click();
    await settle();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Request approved.');
  });

  it('rejects with a reason, closes the request and disables comments', async () => {
    create('TKT-1029');
    await settle();

    type('#approval-note', 'The budget for this quarter is used up.');
    buttonWithText('Reject')!.click();
    await settle();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Request rejected.');
    expect(el.querySelector('.rx-badge--closed')).not.toBeNull();
    expect(text()).toContain('Rejected by Rohan Mehta');
    expect(text()).toContain('The budget for this quarter is used up.');
    expect(text()).toContain('comments are disabled');
  });

  it('lets the agent take an unassigned request without approval, and shows no approval card', async () => {
    create('TKT-1040'); // office AC: no approval needed
    await settle();
    expect(el.querySelector('#approval-form')).toBeNull();
    expect(text()).not.toContain('Decision note');

    buttonWithText('Assign to me')!.click();
    await settle();
    expect(el.querySelector('.rx-badge--assigned')).not.toBeNull();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Request assigned to Rohan Mehta.');
  });

  it('requires a note to hold a request (conditional validation)', async () => {
    create('TKT-1025'); // in progress, Rohan's
    await settle();

    type('#status-select', 'on-hold');
    fixture.detectChanges();
    expect(text()).toContain('(required)');

    (el.querySelector('#status-form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(text()).toContain('at least 10 characters');
    expect(el.querySelector('.rx-badge--in-progress')).not.toBeNull(); // unchanged
  });

  it('explains why a colleague\'s request is read-only', async () => {
    create('TKT-1026'); // assigned to Sunita Rao
    await settle();
    expect(text()).toContain('assigned to Sunita Rao. Only they or an administrator can reassign it.');
    expect(text()).toContain('Only Sunita Rao can change the status');
    expect(el.querySelector('#status-form')).toBeNull();
    expect(buttonWithText('Assign to me')).toBeUndefined();
  });

  it('saves an internal note', async () => {
    create('TKT-1025');
    await settle();
    buttonWithText('Internal note')!.click();
    fixture.detectChanges();
    expect(text()).toContain('Only HR and IT staff can see internal notes.');

    type('#comment', 'Technician booked for tomorrow morning.');
    (el.querySelector('app-comment-form form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await settle();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Internal note saved.');
    expect(el.querySelector('.badge.text-bg-warning')).not.toBeNull();
  });

  it('shows an error for a ticket outside the HR queue', async () => {
    create('TKT-1042'); // IT ticket
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Ticket not found in the HR queue.');
  });
});