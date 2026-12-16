import { ASSISTANT_TOPICS, FALLBACK_REPLY, SUGGESTED_QUESTIONS } from '../../mock-data/mock-assistant-topics';
import { AssistantTopic } from '../../models/assistant.model';
import { findAnswer, keywordMatches, matchTopic, tokenize } from './assistant-matcher';

describe('assistant matcher', () => {
  const idOf = (question: string) => matchTopic(question, ASSISTANT_TOPICS)?.topic.id;

  describe('tokenize', () => {
    it('lowercases and splits on punctuation', () => {
      expect(tokenize('How do I reset my Outlook password?')).toEqual(['how', 'do', 'i', 'reset', 'my', 'outlook', 'password']);
    });

    it('treats every spelling of Wi-Fi as one word', () => {
      expect(tokenize('Wi-Fi wifi Wi Fi')).toEqual(['wifi', 'wifi', 'wifi']);
    });

    it('copes with empty and symbol-only text', () => {
      expect(tokenize('')).toEqual([]);
      expect(tokenize('?!  ...')).toEqual([]);
    });
  });

  describe('keywordMatches', () => {
    it('matches the start of a word for longer keywords', () => {
      expect(keywordMatches('installation', 'install')).toBe(true);
      expect(keywordMatches('slowly', 'slow')).toBe(true);
    });

    it('needs the whole word for short keywords', () => {
      expect(keywordMatches('id', 'id')).toBe(true);
      expect(keywordMatches('idea', 'id')).toBe(false);
      expect(keywordMatches('this', 'hi')).toBe(false);
    });
  });

  describe('matching the example questions', () => {
    it('answers the four questions from the brief', () => {
      expect(idOf('How can I connect to the company VPN?')).toBe('vpn');
      expect(idOf('How do I reset my Outlook password?')).toBe('outlook-password');
      expect(idOf('How can I request software installation?')).toBe('software');
      expect(idOf('My laptop is running slowly. What should I do?')).toBe('slow-laptop');
    });

    it('ignores case and punctuation', () => {
      expect(idOf('HOW DO I RESET MY OUTLOOK PASSWORD???')).toBe('outlook-password');
    });

    it('recognises other everyday problems', () => {
      expect(idOf('The Wi-Fi keeps disconnecting')).toBe('network');
      expect(idOf('My printer is not working')).toBe('printer');
      expect(idOf('How do I get a new ID card?')).toBe('id-card');
      expect(idOf('The A/C in my room is too cold')).toBe('workplace');
    });
  });

  describe('scoring', () => {
    it('does not match a short keyword inside a longer word', () => {
      expect(matchTopic('I have an idea', ASSISTANT_TOPICS)).toBeNull();
    });

    it('prefers a real topic over a greeting when both match', () => {
      expect(idOf('Hi, I need help with VPN')).toBe('vpn');
      expect(idOf('Hi')).toBe('greeting');
    });

    it('keeps the earlier topic on a tie', () => {
      const topics: AssistantTopic[] = [
        { id: 'first', keywords: ['alpha'], reply: { text: 'one' } },
        { id: 'second', keywords: ['alpha'], reply: { text: 'two' } },
      ];
      expect(matchTopic('alpha', topics)?.topic.id).toBe('first');
    });

    it('reports how many keywords were found', () => {
      expect(matchTopic('connect to the vpn', ASSISTANT_TOPICS)?.score).toBe(2);
    });
  });

  describe('findAnswer', () => {
    it('returns the fallback, with a ticket link, when nothing matches', () => {
      const reply = findAnswer('asdf qwerty', ASSISTANT_TOPICS, FALLBACK_REPLY);
      expect(reply.text).toContain('not sure');
      expect(reply.action?.route).toBe('/employee/create-ticket');
    });

    it('returns a copy, so the shared data cannot be changed', () => {
      const first = findAnswer('vpn', ASSISTANT_TOPICS, FALLBACK_REPLY);
      first.suggestions?.push('tampered');
      const second = findAnswer('vpn', ASSISTANT_TOPICS, FALLBACK_REPLY);
      expect(second.suggestions).not.toContain('tampered');
    });
  });

  describe('the knowledge data', () => {
    it('has unique topic ids and lowercase keywords', () => {
      expect(new Set(ASSISTANT_TOPICS.map((t) => t.id)).size).toBe(ASSISTANT_TOPICS.length);
      expect(ASSISTANT_TOPICS.every((t) => t.keywords.length > 0 && t.keywords.every((k) => k === k.toLowerCase()))).toBe(true);
    });

    it('only links to internal routes', () => {
      const actions = [...ASSISTANT_TOPICS.map((t) => t.reply.action), FALLBACK_REPLY.action].filter(Boolean);
      expect(actions.every((a) => a!.route.startsWith('/'))).toBe(true);
    });

    it('never offers a suggestion the assistant cannot answer', () => {
      const offered = [
        ...SUGGESTED_QUESTIONS,
        ...ASSISTANT_TOPICS.flatMap((t) => t.reply.suggestions ?? []),
        ...(FALLBACK_REPLY.suggestions ?? []),
      ];
      expect(offered.filter((question) => matchTopic(question, ASSISTANT_TOPICS) === null)).toEqual([]);
    });
  });
});