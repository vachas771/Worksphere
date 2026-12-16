import { Pipe, PipeTransform } from '@angular/core';

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Largest unit first. Each entry is a [seconds, name] tuple.
const UNITS: [number, string][] = [
  [365 * DAY, 'year'],
  [30 * DAY, 'month'],
  [7 * DAY, 'week'],
  [DAY, 'day'],
  [HOUR, 'hour'],
  [MINUTE, 'minute'],
];

@Pipe({ name: 'timeAgo' }) // used in templates as: value | timeAgo
export class TimeAgoPipe implements PipeTransform {
  transform(value: Date | string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }

    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return ''; // invalid date: show nothing instead of "NaN"
    }

    const seconds = Math.round((Date.now() - date.getTime()) / 1000);

    // Array destructuring in a for...of loop (ES6)
    for (const [unitSeconds, name] of UNITS) {
      const count = Math.floor(seconds / unitSeconds);
      if (count >= 1) {
        return `${count} ${name}${count > 1 ? 's' : ''} ago`;
      }
    }
    return 'just now'; // under a minute, or a time in the future
  }
}