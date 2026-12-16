import { ApiError } from '../../core/api/api-error';
import { AssistantReply, ChatAction } from '../../models/assistant.model';
import { safeReturnUrl } from '../../core/guards/access';

const MAX_TEXT = 4000;
const MAX_SUGGESTIONS = 4;
const MAX_SUGGESTION = 200;
const MAX_LABEL = 60;

// The assistant's reply comes from OUTSIDE our code (Copilot Studio, through our API), so it is untrusted.
// We keep only what we know how to show safely: plain text, short suggestions, and an INTERNAL link.
export function sanitizeReply(body: unknown): AssistantReply {
  if (typeof body !== 'object' || body === null) throw unexpected();
  const raw = body as Record<string, unknown>;

  const rawText = raw['text'];
  const text = typeof rawText === 'string' ? rawText.trim() : '';
  if (!text) throw unexpected();

  const rawSuggestions = raw['suggestions'];
  const suggestions = Array.isArray(rawSuggestions)
    ? rawSuggestions
        .filter((s): s is string => typeof s === 'string' && s.trim() !== '')
        .map((s) => s.trim().slice(0, MAX_SUGGESTION))
        .slice(0, MAX_SUGGESTIONS)
    : [];

  return {
    text: text.slice(0, MAX_TEXT),
    suggestions: suggestions.length > 0 ? suggestions : undefined,
    action: readAction(raw['action']),
  };
}

function readAction(value: unknown): ChatAction | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const action = value as Record<string, unknown>;
  const label = action['label'];
  const route = action['route'];
  if (typeof label !== 'string' || label.trim() === '' || typeof route !== 'string') return undefined;

  const safe = safeReturnUrl(route); // the same open-redirect defence as the login page
  return safe ? { label: label.trim().slice(0, MAX_LABEL), route: safe } : undefined;
}

const unexpected = () => new ApiError('unknown', 200, 'The assistant sent an unexpected answer.');