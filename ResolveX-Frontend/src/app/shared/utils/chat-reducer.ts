import { ChatMessage, MAX_STORED_MESSAGES } from '../../models/assistant.model';

// An "action" in NgRx words: a plain description of WHAT HAPPENED.
// A discriminated union: the `type` field tells TypeScript which other fields exist.
export type ChatEvent =
  | { type: 'user-sent'; message: ChatMessage }
  | { type: 'reply'; message: ChatMessage }
  | { type: 'cleared' };

export const INITIAL_CHAT: readonly ChatMessage[] = [];

// A REDUCER: (old state, event) -> new state. Pure: it never changes the old list.
export function chatReducer(state: readonly ChatMessage[], event: ChatEvent): readonly ChatMessage[] {
  switch (event.type) {
    case 'user-sent':
    case 'reply':
      return [...state, event.message].slice(-MAX_STORED_MESSAGES); // keep the newest 100
    case 'cleared':
      return INITIAL_CHAT;
  }
}