import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, Observable, throwError, timeout } from 'rxjs';
import { API_BASE_URL, API_TIMEOUT_MS } from './api-config';
import { toApiError } from './api-error';

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

// Blank values are left out, so ?status=&page=1 never reaches the server.
export function toHttpParams(params?: QueryParams): HttpParams {
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== null && value !== undefined && value !== '') clean[key] = String(value);
  }
  return new HttpParams({ fromObject: clean });
}

// The ONE place that talks to HttpClient. Everything else asks ApiClient, so
// the base URL, the timeout and the error mapping live in exactly one file.
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);
  private readonly timeoutMs = inject(API_TIMEOUT_MS);

  get<T>(path: string, params?: QueryParams): Observable<T> {
    return this.run(this.http.get<T>(this.url(path), { params: toHttpParams(params) }));
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.run(this.http.post<T>(this.url(path), body));
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.run(this.http.put<T>(this.url(path), body));
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.run(this.http.patch<T>(this.url(path), body));
  }

  delete<T>(path: string): Observable<T> {
    return this.run(this.http.delete<T>(this.url(path)));
  }

  // A path is always RELATIVE to our API. Refusing anything else means no caller can
  // accidentally point a request (and our token) at another site.
  private url(path: string): string {
    if (!path.startsWith('/') || path.startsWith('//')) {
      throw new Error(`API paths must start with a single "/": ${path}`);
    }
    return this.base + path;
  }

  private run<T>(source$: Observable<T>): Observable<T> {
    return source$.pipe(
      timeout({ first: this.timeoutMs }), // errors with TimeoutError if no answer arrives in time
      catchError((error: unknown) => throwError(() => toApiError(error))),
    );
  }
}