export type ChatRole = 'user' | 'assistant';

// A link under a reply. `route` is an INTERNAL app route, never an external URL.
export interface ChatAction {
  label: string;
  route: string;
}

export interface ChatMessage {
  id: number;
  role: ChatRole;
  text: string;
  at: string; // ISO date
  suggestions?: string[]; // follow-up questions
  action?: ChatAction;
  error?: boolean;
}

// What an assistant API returns. The service adds the id and the time.
// Pick<T, K> = "just these fields of T".
export type AssistantReply = Pick<ChatMessage, 'text' | 'suggestions' | 'action'>;

export interface AssistantTopic {
  id: string;
  keywords: string[]; // lowercase
  reply: AssistantReply;
}

export const MAX_MESSAGE_LENGTH = 500;
export const MAX_STORED_MESSAGES = 100;