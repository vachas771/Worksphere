import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { TicketDetails } from './ticket-details';

describe('TicketDetails', () => {
  let fixture: ComponentFixture<TicketDetails>;
  let el: HTMLElement;

  // The id input must be set BEFORE the first detectChanges().
  const create = (id = 'TKT-1042') => {
    fixture = TestBed.createComponent(TicketDetails);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
  };

  const settle = async () => {
    await sleep();
    fixture.detectChanges();
  };

  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');
  const buttonWithText = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes(label));

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TicketDetails],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'employee@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first', () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();
  });

  it('shows the ticket once loaded', async () => {
    create();
    await settle();
    expect(el.querySelector('h1')?.textContent).toContain('Laptop running slowly');
    expect(text()).toContain('TKT-1042');
    expect(el.querySelector('.rx-badge--assigned')).not.toBeNull();
    expect(text()).toContain('Priya Nair');
  });

  it('shows public comments only and the history entries', async () => {
    create();
    await settle();
    expect(el.querySelectorAll('.rx-comment').length).toBe(2); // the internal note is hidden
    expect(el.querySelectorAll('.rx-timeline__item').length).toBe(2);
    expect(text()).not.toContain('SMART');
  });

  it('explains a ticket that does not exist for this user', async () => {
    create('TKT-1044'); // belongs to another user
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Ticket not found');
  });

  it('adds a comment, refreshes the list and clears the box', async () => {
    create();
    await settle();

    const box = el.querySelector('#comment') as HTMLTextAreaElement;
    box.value = 'Thanks, I will keep it plugged in.';
    box.dispatchEvent(new Event('input'));
    (el.querySelector('app-comment-form form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    await settle();
    await settle();
    expect(el.querySelectorAll('.rx-comment').length).toBe(3);
    expect(text()).toContain('Thanks, I will keep it plugged in.');
    expect((el.querySelector('#comment') as HTMLTextAreaElement).value).toBe('');
  });

  it('closes comments on a closed ticket and explains why it cannot be reopened', async () => {
    create('TKT-1012'); // closed 12 days ago
    await settle();
    expect(el.querySelector('app-comment-form')).toBeNull();
    expect(text()).toContain('comments are disabled');
    expect(text()).toContain('reopen window has passed');
    expect(buttonWithText('Reopen ticket')).toBeUndefined();
  });

  it('reopens an eligible ticket', async () => {
    create('TKT-1031');
    await settle();

    buttonWithText('Reopen ticket')!.click();
    fixture.detectChanges();

    const reason = el.querySelector('#reopen-reason') as HTMLTextAreaElement;
    reason.value = 'The password prompt came back today.';
    reason.dispatchEvent(new Event('input'));
    (el.querySelector('#reopen-form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    await settle();
    await settle();
    expect(el.querySelector('.rx-badge--reopened')).not.toBeNull();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Ticket reopened');
  });

  it('does not reopen without a reason', async () => {
    create('TKT-1031');
    await settle();
    buttonWithText('Reopen ticket')!.click();
    fixture.detectChanges();

    (el.querySelector('#reopen-form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(el.querySelector('.rx-badge--resolved')).not.toBeNull(); // unchanged
    expect(text()).toContain('Please explain');
  });

  it('collects feedback and then shows the saved rating', async () => {
    create('TKT-1031');
    await settle();
    expect(el.querySelector('app-feedback-form')).not.toBeNull();

    (el.querySelectorAll('app-feedback-form input[type="radio"]')[3] as HTMLInputElement).click(); // 4 stars
    (el.querySelector('app-feedback-form form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    await settle();
    await settle();
    expect(el.querySelector('app-feedback-form')).toBeNull();
    expect(text()).toContain('Your feedback');
    expect(el.querySelector('[aria-label="Your rating: 4 out of 5"]')).not.toBeNull();
  });

  it('stops its clock when the page is destroyed (ngOnDestroy)', async () => {
    const clear = spyOn(window, 'clearInterval').and.callThrough();
    create();
    await settle();
    fixture.destroy();
    expect(clear).toHaveBeenCalled();
  });
});