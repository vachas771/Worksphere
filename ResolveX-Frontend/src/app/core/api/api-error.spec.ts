import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { ApiError, DEFAULT_MESSAGES, fieldKey, kindForStatus, toApiError } from './api-error';

const fail = (status: number, error?: unknown) => new HttpErrorResponse({ status, error });

describe('ApiError mapping', () => {
  describe('kindForStatus', () => {
    it('maps the statuses the contract uses', () => {
      expect([0, 400, 422, 401, 403, 404, 409, 429, 500, 503, 418].map(kindForStatus)).toEqual([
        'network', 'validation', 'validation', 'unauthorized', 'forbidden', 'not-found', 'conflict',
        'rate-limited', 'server', 'server', 'unknown',
      ]);
    });
  });

  describe('fieldKey', () => {
    it('turns .NET property names into form control names', () => {
      expect(fieldKey('Email')).toBe('email');
      expect(fieldKey('Request.FullName')).toBe('fullName');
      expect(fieldKey('$.email')).toBe('email');
      expect(fieldKey('[0].Name')).toBe('name');
      expect(fieldKey('$')).toBe('');
    });
  });

  describe('toApiError', () => {
    it('keeps an ApiError as it is', () => {
      const original = new ApiError('conflict', 409, 'x');
      expect(toApiError(original)).toBe(original);
    });

    it('reads a 400 ProblemDetails with field errors', () => {
      const error = toApiError(fail(400, {
        detail: 'Please correct the highlighted fields.', traceId: 'abc',
        errors: { Email: ['Already used.', 'Second'], 'Request.FullName': ['Too short.'], Empty: [], Bad: 'not-an-array' },
      }));
      expect(error.kind).toBe('validation');
      expect(error.status).toBe(400);
      expect(error.message).toBe('Please correct the highlighted fields.');
      expect(error.fieldErrors).toEqual({ email: ['Already used.', 'Second'], fullName: ['Too short.'] });
      expect(error.traceId).toBe('abc');
    });

    it('uses the first field error when there is no detail, then the default', () => {
      expect(toApiError(fail(400, { errors: { Email: ['Bad email.'] } })).message).toBe('Bad email.');
      expect(toApiError(fail(400, {})).message).toBe(DEFAULT_MESSAGES.validation);
    });

    it('gives 401, 403, 404, 409 and 429 their own kinds and default messages', () => {
      expect(toApiError(fail(401)).kind).toBe('unauthorized');
      expect(toApiError(fail(403)).message).toBe(DEFAULT_MESSAGES.forbidden);
      expect(toApiError(fail(404)).message).toBe(DEFAULT_MESSAGES['not-found']);
      expect(toApiError(fail(409)).kind).toBe('conflict');
      expect(toApiError(fail(429)).kind).toBe('rate-limited');
    });

    it('shows a 4xx detail, capped in length', () => {
      expect(toApiError(fail(403, { detail: '  This account is deactivated.  ' })).message).toBe('This account is deactivated.');
      expect(toApiError(fail(400, { detail: 'x'.repeat(500) })).message.length).toBe(300);
    });

    it('NEVER shows server internals for a 5xx, only a reference', () => {
      const error = toApiError(fail(500, { detail: 'NullReferenceException at Secret.cs:42', traceId: 'trace-1' }));
      expect(error.kind).toBe('server');
      expect(error.message).not.toContain('NullReference');
      expect(error.message).toContain('reference: trace-1');
    });

    it('copes with a 5xx that is not JSON (an HTML error page, for example)', () => {
      const error = toApiError(fail(502, '<html>Bad gateway</html>'));
      expect(error.message).toBe(DEFAULT_MESSAGES.server);
      expect(error.message).not.toContain('html');
    });

    it('treats status 0 as "cannot reach the server"', () => {
      const error = toApiError(new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') }));
      expect(error.kind).toBe('network');
      expect(error.message).toBe(DEFAULT_MESSAGES.network);
    });

    it('maps a timeout, an unknown status and a non-HTTP error', () => {
      expect(toApiError(new TimeoutError()).kind).toBe('timeout');
      expect(toApiError(fail(418)).kind).toBe('unknown');
      expect(toApiError(new Error('boom')).message).toBe(DEFAULT_MESSAGES.unknown);
      expect(toApiError('a string').kind).toBe('unknown');
    });

    it('withMessage returns a changed copy', () => {
      const original = new ApiError('unauthorized', 401, 'a', {}, 't');
      const copy = original.withMessage('b');
      expect(copy.message).toBe('b');
      expect(copy.kind).toBe('unauthorized');
      expect(copy.traceId).toBe('t');
      expect(original.message).toBe('a');
    });
  });
});