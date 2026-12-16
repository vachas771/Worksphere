import { TimeAgoPipe } from './time-ago-pipe';

describe('TimeAgoPipe', () => {
  // A pipe is a plain class, so no TestBed is needed.
  const pipe = new TimeAgoPipe();
  const agoMs = (ms: number) => new Date(Date.now() - ms);
  const HOUR_MS = 60 * 60 * 1000;

  it('returns "just now" for under a minute', () => {
    expect(pipe.transform(agoMs(10 * 1000))).toBe('just now');
  });

  it('formats singular units', () => {
    expect(pipe.transform(agoMs(HOUR_MS))).toBe('1 hour ago');
  });

  it('formats plural units', () => {
    expect(pipe.transform(agoMs(2 * HOUR_MS))).toBe('2 hours ago');
    expect(pipe.transform(agoMs(3 * 24 * HOUR_MS))).toBe('3 days ago');
  });

  it('returns an empty string for empty or invalid input', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('not a date')).toBe('');
  });
});