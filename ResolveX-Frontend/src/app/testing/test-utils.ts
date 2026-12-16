import { Provider } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { AuthApi } from '../core/services/auth-api';
import { MockAuthApi } from '../core/services/mock-auth-api';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { AssistantApi } from '../core/services/assistant-api';
import { MockAssistantApi } from '../core/services/mock-assistant-api';

// Same wiring as app.config.ts, but with zero latency.
export const mockApiProviders: Provider[] = [
  { provide: AuthApi, useClass: MockAuthApi },
  { provide: AssistantApi, useClass: MockAssistantApi },
  { provide: MOCK_LATENCY_MS, useValue: 0 },
];

// Wait for pending async work (timers, observables).
export const sleep = (ms = 40) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Resolves with the error an observable throws, or null if it succeeds.
export async function errorOf(source$: Observable<unknown>): Promise<Error | null> {
  try {
    await firstValueFrom(source$);
    return null;
  } catch (error) {
    return error as Error;
  }
}