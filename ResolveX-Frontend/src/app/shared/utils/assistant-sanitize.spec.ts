import { ApiError } from '../../core/api/api-error';
import { sanitizeReply } from './assistant-sanitize';

describe('sanitizeReply', () => {
  it('keeps a good reply', () => {
    expect(
      sanitizeReply({ text: ' Hello ', suggestions: ['One', ' Two '], action: { label: 'Create a ticket', route: '/employee/create-ticket' } }),
    ).toEqual({ text: 'Hello', suggestions: ['One', 'Two'], action: { label: 'Create a ticket', route: '/employee/create-ticket' } });
  });

  it('works with just text', () => {
    expect(sanitizeReply({ text: 'Hi' })).toEqual({ text: 'Hi', suggestions: undefined, action: undefined });
  });

  it('rejects a reply with no usable text', () => {
    [null, 'x', {}, { text: '   ' }, { text: 5 }].forEach((body) =>
      expect(() => sanitizeReply(body)).toThrowMatching((e) => e instanceof ApiError && e.kind === 'unknown'),
    );
  });

  it('limits the length of the text, suggestions and label', () => {
    const reply = sanitizeReply({
      text: 'x'.repeat(5000),
      suggestions: ['a', 'b', 'c', 'd', 'e', 'f'],
      action: { label: 'L'.repeat(100), route: '/employee/dashboard' },
    });
    expect(reply.text.length).toBe(4000);
    expect(reply.suggestions?.length).toBe(4);
    expect(reply.action?.label.length).toBe(60);
  });

  it('drops suggestions that are not text', () => {
    expect(sanitizeReply({ text: 'Hi', suggestions: [1, null, '', 'Real'] }).suggestions).toEqual(['Real']);
  });

  it('drops an action that points outside the app', () => {
    ['https://evil.com', '//evil.com', 'javascript:alert(1)', '/login', 'employee/tickets'].forEach((route) =>
      expect(sanitizeReply({ text: 'Hi', action: { label: 'Click', route } }).action).toBeUndefined(),
    );
  });

  it('drops an action with no label', () => {
    expect(sanitizeReply({ text: 'Hi', action: { label: '', route: '/employee/dashboard' } }).action).toBeUndefined();
  });
});