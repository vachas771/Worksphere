import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export type ApiMode = 'mock' | 'http';
export type ApiDomain = 'auth' | 'assistant' | 'tickets'; // grows as more domains get an HTTP version
export type ApiModes = Partial<Record<ApiDomain, ApiMode>>;

// Injectable VALUES. Because they are tokens, a test can replace them without touching the environment file.
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl,
});

export const API_TIMEOUT_MS = new InjectionToken<number>('API_TIMEOUT_MS', {
  providedIn: 'root',
  factory: () => 15_000, // numeric separators (ES2021) make big numbers readable
});