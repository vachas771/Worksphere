import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AssistantApi } from '../../../core/services/assistant-api';
import { AuthService } from '../../../core/services/auth.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { ResolvexAssistant } from './resolvex-assistant';

describe('ResolvexAssistant', () => {
  let fixture: ComponentFixture<ResolvexAssistant>;
  let el: HTMLElement;

  const create = () => {
    fixture = TestBed.createComponent(ResolvexAssistant);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };

  const settle = async () => {
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
  };

  const bubbles = () => el.querySelectorAll('app-chat-bubble');
  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');
  const field = () => el.querySelector('#chat-input') as HTMLTextAreaElement;
  const sendButton = () => el.querySelector('button[type="submit"]') as HTMLButtonElement;
  const byLabel = (label: string) => el.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement | null;

  const type = (value: string) => {
    field().value = value;
    field().dispatchEvent(new Event('input'));
  };
  const submitForm = () => {
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const pressEnter = (shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key: 'Enter', shiftKey, bubbles: true, cancelable: true });
    field().dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ResolvexAssistant],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'employee@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('welcomes the user with the four example questions', () => {
    create();
    expect(el.querySelectorAll('.rx-chat__welcome .rx-chip').length).toBe(4);
    expect(text()).toContain('How can I help you today?');
    expect(byLabel('Clear conversation')!.disabled).toBe(true); // nothing to clear yet
  });

  it('sends a suggestion, shows the typing indicator, then the answer', async () => {
    create();
    (el.querySelector('.rx-chat__welcome .rx-chip') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('.rx-chat__welcome')).toBeNull();
    expect(bubbles().length).toBe(1);
    expect(bubbles()[0].textContent).toContain('How can I connect to the company VPN?');
    expect(el.querySelector('.rx-typing[role="status"]')?.textContent).toContain('is typing');
    expect(sendButton().disabled).toBe(true);

    await settle();
    expect(bubbles().length).toBe(2);
    expect(bubbles()[1].textContent).toContain('To connect to the company VPN');
    expect(el.querySelector('.rx-typing')).toBeNull();
    expect(sendButton().disabled).toBe(false);
  });

  it('sends the typed question with Enter and clears the box', () => {
    create();
    type('My printer is not working');
    const event = pressEnter();

    expect(event.defaultPrevented).toBe(true); // no stray line break
    expect(bubbles().length).toBe(1);
    expect(field().value).toBe('');
  });

  it('adds a new line with Shift + Enter instead of sending', () => {
    create();
    type('First line');
    const event = pressEnter(true);

    expect(event.defaultPrevented).toBe(false);
    expect(bubbles().length).toBe(0);
    expect(field().value).toBe('First line');
  });

  it('asks for a question when the box is empty', () => {
    create();
    submitForm();
    expect(text()).toContain('Type a question first.');
    expect(bubbles().length).toBe(0);
  });

  it('refuses a question over the limit and explains', () => {
    create();
    type('x'.repeat(501));
    submitForm();
    expect(text()).toContain('Questions can be at most 500 characters.');
    expect(bubbles().length).toBe(0);
  });

  it('offers follow-up questions under the LATEST answer only', async () => {
    create();
    type('How can I connect to the company VPN?');
    submitForm();
    await settle();
    type('My printer is not working');
    submitForm();
    await settle();

    expect(bubbles().length).toBe(4);
    expect(bubbles()[1].querySelector('.rx-chip')).toBeNull();
    expect(bubbles()[3].querySelectorAll('.rx-chip').length).toBe(2);
  });

  it('sends a follow-up suggestion when it is clicked', async () => {
    create();
    type('vpn');
    submitForm();
    await settle();

    (bubbles()[1].querySelector('.rx-chip') as HTMLButtonElement).click();
    await settle();
    expect(bubbles().length).toBe(4);
    expect(bubbles()[2].textContent).toContain('Wi-Fi');
  });

  it('announces each reply once in a polite live region', async () => {
    create();
    type('vpn');
    submitForm();
    await settle();
    const live = el.querySelector('.visually-hidden[aria-live="polite"]') as HTMLElement;
    expect(live.textContent).toContain('ResolveX Assistant: To connect to the company VPN');
  });

  it('stops a pending reply', async () => {
    create();
    type('vpn');
    submitForm();
    expect(el.querySelector('.rx-typing')).not.toBeNull();

    (el.querySelector('.rx-typing__stop') as HTMLButtonElement).click();
    await settle();
    expect(el.querySelector('.rx-typing')).toBeNull();
    expect(bubbles()[1].textContent).toContain('I stopped that reply');
  });

  it('shows an apology with a ticket link when the assistant fails', async () => {
    spyOn(TestBed.inject(AssistantApi), 'ask').and.returnValue(throwError(() => new Error('down')));
    create();
    type('vpn');
    submitForm();
    await settle();

    expect(el.querySelector('.rx-bubble--error')).not.toBeNull();
    expect(text()).toContain('could not get an answer');
    expect(el.querySelector('a[href="/employee/create-ticket"]')).not.toBeNull();
  });

  it('asks before clearing the conversation, then returns to the welcome screen', async () => {
    create();
    type('vpn');
    submitForm();
    await settle();

    byLabel('Clear conversation')!.click();
    fixture.detectChanges();
    expect(text()).toContain('Clear this chat?');
    expect(bubbles().length).toBe(2); // nothing happened yet

    (el.querySelector('button[aria-label^="Confirm"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(bubbles().length).toBe(0);
    expect(el.querySelector('.rx-chat__welcome')).not.toBeNull();
  });

  it('keeps the conversation when the user leaves and comes back', async () => {
    create();
    type('vpn');
    submitForm();
    await settle();
    fixture.destroy();

    create();
    expect(bubbles().length).toBe(2);
  });

  it('starts a fresh chat when a different user signs in', async () => {
    create();
    type('vpn');
    submitForm();
    await settle();
    fixture.destroy();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'support@resolvex.dev', password: 'x', rememberMe: false }),
    );
    create();
    expect(bubbles().length).toBe(0);
    expect(el.querySelector('.rx-chat__welcome')).not.toBeNull();
  });
});