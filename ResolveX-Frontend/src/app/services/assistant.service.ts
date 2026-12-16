import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { catchError, defer, map, Observable, of, scan, startWith, Subject, switchMap, takeUntil } from 'rxjs';
import { AssistantApi } from '../core/services/assistant-api';
import { AssistantReply, ChatMessage, MAX_MESSAGE_LENGTH } from '../models/assistant.model';
import { ChatEvent, chatReducer, INITIAL_CHAT } from '../shared/utils/chat-reducer';

const ERROR_REPLY: AssistantReply = {
  text:
    'Sorry, I could not get an answer just now. Please try again in a moment. ' +
    'If it is urgent, raise a ticket and the right team will help.',
  action: { label: 'Create a ticket', route: '/employee/create-ticket' },
};

@Injectable({ providedIn: 'root' }) // one shared instance: the chat survives leaving the page
export class AssistantService {
  private readonly api = inject(AssistantApi);

  // FIELD ORDER: the subjects must exist before the pipelines below use them.
  private readonly events$ = new Subject<ChatEvent>();
  private readonly questions$ = new Subject<string>();
  private readonly cancel$ = new Subject<void>();
  private readonly busy = signal(false);
  private nextId = 1;
  private ownerId: number | null = null;

  // STORE: scan folds every event into the list. startWith gives the first value at once,
  // which is why toSignal can promise a value immediately (requireSync).
  readonly messages = toSignal(this.events$.pipe(scan(chatReducer, INITIAL_CHAT), startWith(INITIAL_CHAT)), {
    requireSync: true,
  });
  readonly thinking = this.busy.asReadonly(); // components can read it but not change it

  constructor() {
    // EFFECT: each question asks the API. switchMap keeps only the LATEST request,
    // and takeUntil(cancel$) lets stop() and clear() abandon the one in flight.
    this.questions$
      .pipe(
        switchMap((question) =>
          // defer: even if ask() throws instead of returning an Observable, the error is caught below.
          defer(() => this.api.ask(question)).pipe(
            map((reply): ChatEvent => ({ type: 'reply', message: this.assistantMessage(reply) })),
            catchError((): Observable<ChatEvent> => of({ type: 'reply', message: this.assistantMessage(ERROR_REPLY, true) })),
            takeUntil(this.cancel$),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.busy.set(false);
        this.events$.next(event);
      });
  }

  // The chat belongs to ONE person. When someone else opens it, start fresh,
  // so a shared computer never shows the previous user's conversation.
  openFor(userId: number): void {
    if (this.ownerId === userId) return;
    this.ownerId = userId;
    this.clear();
  }

  send(text: string): void {
    const clean = text.trim();
    if (!clean || clean.length > MAX_MESSAGE_LENGTH || this.busy()) return;

    this.busy.set(true);
    this.events$.next({ type: 'user-sent', message: this.make('user', clean) });
    this.questions$.next(clean);
  }

  // Abandons the pending reply and says so, so the conversation still reads sensibly.
  stop(): void {
    if (!this.busy()) return;
    this.cancel$.next();
    this.busy.set(false);
    this.events$.next({
      type: 'reply',
      message: this.assistantMessage({ text: 'I stopped that reply. Ask again whenever you are ready.' }),
    });
  }

  clear(): void {
    this.cancel$.next();
    this.busy.set(false);
    this.events$.next({ type: 'cleared' });
  }

  private assistantMessage(reply: AssistantReply, error = false): ChatMessage {
    return { ...this.make('assistant', reply.text), suggestions: reply.suggestions, action: reply.action, error: error || undefined };
  }

  private make(role: ChatMessage['role'], text: string): ChatMessage {
    return { id: this.nextId++, role, text, at: new Date().toISOString() };
  }
}