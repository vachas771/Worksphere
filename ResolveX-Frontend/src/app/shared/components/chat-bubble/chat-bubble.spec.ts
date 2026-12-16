import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ChatMessage } from '../../../models/assistant.model';
import { ChatBubble } from './chat-bubble';

const make = (overrides: Partial<ChatMessage> = {}): ChatMessage => ({
  id: 1, role: 'assistant', text: 'Hello there', at: '2026-03-10T09:30:00.000Z', ...overrides,
});

describe('ChatBubble', () => {
  let fixture: ComponentFixture<ChatBubble>;
  let el: HTMLElement;

  const show = (message: ChatMessage, showSuggestions = false) => {
    fixture.componentRef.setInput('message', message);
    fixture.componentRef.setInput('showSuggestions', showSuggestions);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ChatBubble], providers: [provideRouter([])] }).compileComponents();
    fixture = TestBed.createComponent(ChatBubble);
    el = fixture.nativeElement as HTMLElement;
  });

  it('names the speaker, for screen readers too', () => {
    show(make());
    expect(el.querySelector('.rx-bubble__who')?.textContent).toBe('ResolveX Assistant');
    show(make({ role: 'user' }));
    expect(el.querySelector('.rx-bubble__who')?.textContent).toBe('You');
  });

  it('styles the user and the assistant differently', () => {
    show(make());
    expect(el.querySelector('.rx-bubble--user')).toBeNull();
    show(make({ role: 'user' }));
    expect(el.querySelector('.rx-bubble--user')).not.toBeNull();
  });

  it('gives the time a machine-readable value', () => {
    show(make());
    expect(el.querySelector('time')?.getAttribute('datetime')).toBe('2026-03-10T09:30:00.000Z');
  });

  it('shows HTML in a message as harmless text', () => {
    show(make({ text: '<img src=x onerror=alert(1)>' }));
    expect(el.querySelector('.rx-bubble__text img')).toBeNull();
    expect(el.querySelector('.rx-bubble__text')?.textContent).toContain('<img');
  });

  it('marks an error reply', () => {
    show(make({ error: true }));
    expect(el.querySelector('.rx-bubble--error')).not.toBeNull();
  });

  it('shows an action as an internal link', () => {
    show(make({ action: { label: 'Create a ticket', route: '/employee/create-ticket' } }));
    const link = el.querySelector('a.rx-bubble__action') as HTMLAnchorElement;
    expect(link.textContent).toContain('Create a ticket');
    expect(link.getAttribute('href')).toBe('/employee/create-ticket');
  });

  it('shows suggestions only when asked to, and emits the chosen one', () => {
    const message = make({ suggestions: ['First question', 'Second question'] });
    show(message, false);
    expect(el.querySelector('.rx-chip')).toBeNull();

    show(message, true);
    const chosen: string[] = [];
    fixture.componentInstance.suggestionPicked.subscribe((s) => chosen.push(s));
    (el.querySelectorAll('.rx-chip')[1] as HTMLButtonElement).click();
    expect(chosen).toEqual(['Second question']);
  });
});