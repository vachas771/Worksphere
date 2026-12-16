import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

export type ApiErrorKind =
  | 'validation' | 'unauthorized' | 'forbidden' | 'not-found' | 'conflict'
  | 'rate-limited' | 'server' | 'network' | 'timeout' | 'unknown';

// `extends Error` keeps `.message`, `.stack` and `instanceof Error` working everywhere.
export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status: number, // 0 means "no response at all"
    message: string,
    readonly fieldErrors: Readonly<Record<string, string[]>> = {},
    readonly traceId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  // Errors are immutable, so changing the wording returns a COPY.
  withMessage(message: string): ApiError {
    return new ApiError(this.kind, this.status, message, this.fieldErrors, this.traceId);
  }
}

// The shape .NET uses (all fields optional: we never assume the server obeyed).
interface ProblemDetails {
  detail?: unknown;
  traceId?: unknown;
  errors?: unknown;
}

export const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
  validation: 'Please check the details you entered.',
  unauthorized: 'Your session has expired. Please sign in again.',
  forbidden: 'You do not have permission to do that.',
  'not-found': 'We could not find what you asked for.',
  conflict: 'That conflicts with something that already exists.',
  'rate-limited': 'Too many attempts. Please wait a moment and try again.',
  server: 'Something went wrong on our side. Please try again.',
  network: 'Cannot reach the server. Check your connection and try again.',
  timeout: 'The server took too long to answer. Please try again.',
  unknown: 'Something unexpected happened. Please try again.',
};

const MAX_DETAIL = 300;

export function kindForStatus(status: number): ApiErrorKind {
  switch (status) {
    case 0: return 'network';
    case 400:
    case 422: return 'validation';
    case 401: return 'unauthorized';
    case 403: return 'forbidden';
    case 404: return 'not-found';
    case 409: return 'conflict';
    case 429: return 'rate-limited';
    default: return status >= 500 ? 'server' : 'unknown';
  }
}

// "Email" -> "email", "Request.FullName" -> "fullName", "$.email" -> "email".
// .NET names properties in PascalCase, while our form controls are camelCase.
export function fieldKey(serverKey: string): string {
  const last = (serverKey.split('.').pop() ?? '').replace(/^\$/, '').replace(/\[\d+\]/g, '');
  return last.charAt(0).toLowerCase() + last.slice(1);
}

function readFieldErrors(errors: unknown): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  if (typeof errors !== 'object' || errors === null) return result;

  for (const [key, value] of Object.entries(errors)) {
    const name = fieldKey(key);
    const messages = Array.isArray(value) ? value.filter((m): m is string => typeof m === 'string' && m !== '') : [];
    if (name && messages.length > 0) result[name] = messages;
  }
  return result;
}

// Turns ANYTHING that can go wrong into an ApiError. Pure, so it is easy to test.
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error; // already converted: do not wrap twice
  if (error instanceof TimeoutError) return new ApiError('timeout', 0, DEFAULT_MESSAGES.timeout);
  if (!(error instanceof HttpErrorResponse)) return new ApiError('unknown', 0, DEFAULT_MESSAGES.unknown);

  const kind = kindForStatus(error.status);
  const body: ProblemDetails = typeof error.error === 'object' && error.error !== null ? (error.error as ProblemDetails) : {};
  const traceId = typeof body.traceId === 'string' ? body.traceId : undefined;
  const fieldErrors = readFieldErrors(body.errors);

  // SECURITY: for 5xx (and "no response") never show what the server said. It can contain
  // exception text. Show a generic message with a reference the user can quote to support.
  if (kind === 'server') {
    const reference = traceId ? ` (reference: ${traceId})` : '';
    return new ApiError(kind, error.status, `${DEFAULT_MESSAGES.server}${reference}`, {}, traceId);
  }
  if (kind === 'network') return new ApiError(kind, 0, DEFAULT_MESSAGES.network);

  // 4xx: the contract says `detail` is written for users, so we show it (capped in length).
  const detail = typeof body.detail === 'string' ? body.detail.trim().slice(0, MAX_DETAIL) : '';
  const firstField = Object.values(fieldErrors)[0]?.[0];
  return new ApiError(kind, error.status, detail || firstField || DEFAULT_MESSAGES[kind], fieldErrors, traceId);
}