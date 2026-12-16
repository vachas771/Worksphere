import { last, of, scan } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { ChatMessage, MAX_STORED_MESSAGES } from '../../models/assistant.model';
import { chatReducer, INITIAL_CHAT } from './chat-reducer';

const message = (id: number, role: 'user' | 'assistant' = 'user'): ChatMessage => ({
  id, role, text: `message ${id}`, at: new Date().toISOString(),
});

describe('chatReducer', () => {
  it('appends user and assistant messages in order', () => {
    let state = chatReducer(INITIAL_CHAT, { type: 'user-sent', message: message(1) });
    state = chatReducer(state, { type: 'reply', message: message(2, 'assistant') });
    expect(state.map((m) => m.id)).toEqual([1, 2]);
  });

  it('does not change the previous state', () => {
    const before = chatReducer(INITIAL_CHAT, { type: 'user-sent', message: message(1) });
    chatReducer(before, { type: 'reply', message: message(2, 'assistant') });
    expect(before.length).toBe(1);
  });

  it('keeps only the newest messages once the limit is passed', () => {
    let state: readonly ChatMessage[] = INITIAL_CHAT;
    for (let id = 1; id <= MAX_STORED_MESSAGES + 5; id++) {
      state = chatReducer(state, { type: 'user-sent', message: message(id) });
    }
    expect(state.length).toBe(MAX_STORED_MESSAGES);
    expect(state[0].id).toBe(6);
  });

  it('empties the conversation when cleared', () => {
    const state = chatReducer([message(1)], { type: 'cleared' });
    expect(state).toEqual([]);
  });

  it('works as the accumulator of RxJS scan', async () => {
    const final = await firstValueFrom(
      of(
        { type: 'user-sent', message: message(1) } as const,
        { type: 'reply', message: message(2, 'assistant') } as const,
        { type: 'user-sent', message: message(3) } as const,
      ).pipe(scan(chatReducer, INITIAL_CHAT), last()),
    );
    expect(final.map((m) => m.id)).toEqual([1, 2, 3]);
  });
});