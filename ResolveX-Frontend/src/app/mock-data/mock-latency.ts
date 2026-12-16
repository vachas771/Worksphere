import { InjectionToken } from '@angular/core';

// An InjectionToken lets us inject a plain value (a number) through DI.
// The mock API waits this many ms to imitate a network call.
// Tests override it with 0 so they run fast.
export const MOCK_LATENCY_MS = new InjectionToken<number>('MOCK_LATENCY_MS', {
  providedIn: 'root',
  factory: () => 600,
});