import { initialsOf } from './initials';

describe('initialsOf', () => {
  it('uses the first two words', () => {
    expect(initialsOf('Aarav Kumar Sharma')).toBe('AK');
  });
  it('handles one word and extra spaces', () => {
    expect(initialsOf('  priya  ')).toBe('P');
  });
  it('falls back to a question mark', () => {
    expect(initialsOf('')).toBe('?');
  });
});