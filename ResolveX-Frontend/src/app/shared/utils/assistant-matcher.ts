import { AssistantReply, AssistantTopic } from '../../models/assistant.model';

export interface TopicMatch {
  topic: AssistantTopic;
  score: number; // how many different keywords were found
}

// "My Wi-Fi isn't working!" -> ['my', 'wifi', 'isn', 't', 'working']
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/wi[\s-]?fi/g, 'wifi') // so "wi-fi", "Wi Fi" and "wifi" are one word
    .replace(/\ba\/c\b/g, 'ac')
    .split(/[^a-z0-9]+/) // split on anything that is not a letter or digit
    .filter(Boolean); // drop the empty pieces
}

// Short keywords must match a WHOLE word ("id" must not match "idea"). Longer ones
// match a word's beginning, so "install" also finds "installation" and "installing".
export function keywordMatches(token: string, keyword: string): boolean {
  return token === keyword || (keyword.length >= 4 && token.startsWith(keyword));
}

// The topic with the most keyword hits, or null when nothing matched.
// The comparison is strict (>), so on a tie the EARLIER topic wins.
export function matchTopic(question: string, topics: AssistantTopic[]): TopicMatch | null {
  const tokens = tokenize(question);
  let best: TopicMatch | null = null;

  for (const topic of topics) {
    const score = topic.keywords.filter((keyword) => tokens.some((token) => keywordMatches(token, keyword))).length;
    if (score > (best?.score ?? 0)) best = { topic, score };
  }
  return best;
}

export function findAnswer(question: string, topics: AssistantTopic[], fallback: AssistantReply): AssistantReply {
  const match = matchTopic(question, topics);
  return copyOf(match ? match.topic.reply : fallback);
}

// Callers get a COPY, so nothing they do can change the shared data.
function copyOf(reply: AssistantReply): AssistantReply {
  return {
    text: reply.text,
    suggestions: reply.suggestions ? [...reply.suggestions] : undefined,
    action: reply.action ? { ...reply.action } : undefined,
  };
}