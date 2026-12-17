import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { errorOf } from '../../testing/test-utils';
import { API_BASE_URL } from '../api/api-config';
import { ApiError } from '../api/api-error';
import { HttpAssistantApi } from './http-assistant-api';
import { HttpAuthApi } from './http-auth-api';

const SESSION = {
  token: 'jwt-abc',
  user: { id: 4, fullName: 'Neha Verma', email: 'admin@resolvex.dev', role: 'admin', departmentId: 7, department: 'Administration' },
};

describe('HTTP API implementations', () => {
  let controller: HttpTestingController;
  let url: (path: string) => string;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [HttpAuthApi, HttpAssistantApi, provideHttpClient(), provideHttpClientTesting()] });
    controller = TestBed.inject(HttpTestingController);
    const base = TestBed.inject(API_BASE_URL);
    url = (path) => base + path;
  });

  afterEach(() => controller.verify());

  describe('HttpAuthApi', () => {
    let auth: HttpAuthApi;
    beforeEach(() => (auth = TestBed.inject(HttpAuthApi)));

    describe('login', () => {
      it('posts only the email and password (trimmed), never rememberMe', async () => {
        const result = firstValueFrom(auth.login({ email: '  admin@resolvex.dev ', password: 'secret', rememberMe: true }));
        const request = controller.expectOne(url('/auth/login'));
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({ email: 'admin@resolvex.dev', password: 'secret' });
        request.flush(SESSION);
        expect(await result).toEqual(SESSION as never);
      });

      it('says "Invalid email or password." for a 401', async () => {
        const pending = errorOf(auth.login({ email: 'x@y.co', password: 'bad', rememberMe: false }));
        controller.expectOne(url('/auth/login')).flush({ detail: 'User x@y.co not found' }, { status: 401, statusText: 'Unauthorized' });
        const error = (await pending) as ApiError;
        expect(error.kind).toBe('unauthorized');
        expect(error.message).toBe('Invalid email or password.'); // the server's wording is NOT shown
      });

      it('shows the server\'s reason for a deactivated account (403)', async () => {
        const pending = errorOf(auth.login({ email: 'x@y.co', password: 'x', rememberMe: false }));
        controller.expectOne(url('/auth/login')).flush(
          { detail: 'This account has been deactivated. Please contact an administrator.' },
          { status: 403, statusText: 'Forbidden' },
        );
        expect(((await pending) as ApiError).message).toContain('deactivated');
      });

      it('refuses a malformed session instead of signing in with it', async () => {
        const pending = errorOf(auth.login({ email: 'x@y.co', password: 'x', rememberMe: false }));
        controller.expectOne(url('/auth/login')).flush({ token: 'jwt', user: { ...SESSION.user, role: 'root' } });
        expect(((await pending) as ApiError).kind).toBe('unknown');
      });

      it('reports a server failure with a reference and no internals', async () => {
        const pending = errorOf(auth.login({ email: 'x@y.co', password: 'x', rememberMe: false }));
        controller.expectOne(url('/auth/login')).flush({ detail: 'SqlException: timeout', traceId: 'T-9' }, { status: 500, statusText: 'Error' });
        const error = (await pending) as ApiError;
        expect(error.message).not.toContain('Sql');
        expect(error.message).toContain('T-9');
      });
    });

    describe('register', () => {
      const request = { fullName: ' Kabir Singh ', email: ' kabir@resolvex.dev ', password: 'Str0ng!Pass', departmentId: 4 };

      it('posts the cleaned details and returns the new user', async () => {
        const result = firstValueFrom(auth.register(request));
        const http = controller.expectOne(url('/auth/register'));
        expect(http.request.body).toEqual({
          fullName: 'Kabir Singh',
          email: 'kabir@resolvex.dev',
          password: 'Str0ng!Pass',
          confirmPassword: 'Str0ng!Pass',
          departmentId: 4,
        });
        http.flush(SESSION.user, { status: 201, statusText: 'Created' });
        expect((await result).id).toBe(4);
      });

      it('explains a duplicate email (409)', async () => {
        const pending = errorOf(auth.register(request));
        controller.expectOne(url('/auth/register')).flush({}, { status: 409, statusText: 'Conflict' });
        expect(((await pending) as ApiError).message).toBe('An account with this email already exists.');
      });

      it('keeps the server\'s field errors on a 400', async () => {
        const pending = errorOf(auth.register(request));
        controller.expectOne(url('/auth/register')).flush(
          { detail: 'Please correct the highlighted fields.', errors: { Email: ['This email domain is not allowed.'] } },
          { status: 400, statusText: 'Bad Request' },
        );
        const error = (await pending) as ApiError;
        expect(error.kind).toBe('validation');
        expect(error.fieldErrors['email']).toEqual(['This email domain is not allowed.']);
      });
    });

    describe('requestPasswordReset', () => {
      it('posts the email and resolves to nothing for a 202', async () => {
        const result = firstValueFrom(auth.requestPasswordReset(' a@b.co '));
        const http = controller.expectOne(url('/auth/forgot-password'));
        expect(http.request.body).toEqual({ email: 'a@b.co' });
        http.flush(null, { status: 202, statusText: 'Accepted' });
        expect(await result).toBeUndefined();
      });

      it('reports rate limiting (429)', async () => {
        const pending = errorOf(auth.requestPasswordReset('a@b.co'));
        controller.expectOne(url('/auth/forgot-password')).flush({}, { status: 429, statusText: 'Too Many Requests' });
        expect(((await pending) as ApiError).kind).toBe('rate-limited');
      });
    });

    describe('resetPassword', () => {
      it('posts the reset token and new password, then resolves on 204', async () => {
        const result = firstValueFrom(auth.resetPassword({
          email: ' user@company.com ',
          token: 'encoded-token',
          newPassword: 'Str0ng!Pass',
        }));
        const http = controller.expectOne(url('/auth/reset-password'));
        expect(http.request.body).toEqual({
          email: 'user@company.com',
          token: 'encoded-token',
          newPassword: 'Str0ng!Pass',
        });
        http.flush(null, { status: 204, statusText: 'No Content' });
        expect(await result).toBeUndefined();
      });
    });

    it('reports "no connection" clearly', async () => {
      const pending = errorOf(auth.login({ email: 'x@y.co', password: 'x', rememberMe: false }));
      controller.expectOne(url('/auth/login')).error(new ProgressEvent('error'));
      expect(((await pending) as ApiError).kind).toBe('network');
    });
  });

  describe('HttpAssistantApi', () => {
    let assistant: HttpAssistantApi;
    beforeEach(() => (assistant = TestBed.inject(HttpAssistantApi)));

    it('posts the question and returns a sanitised reply', async () => {
      const result = firstValueFrom(assistant.ask('How do I connect to the VPN?'));
      const http = controller.expectOne(url('/assistant/messages'));
      expect(http.request.method).toBe('POST');
      expect(http.request.body).toEqual({ text: 'How do I connect to the VPN?' });
      http.flush({ text: 'Open the VPN client.', action: { label: 'Create a ticket', route: '/employee/create-ticket' } });
      expect(await result).toEqual({ text: 'Open the VPN client.', suggestions: undefined, action: { label: 'Create a ticket', route: '/employee/create-ticket' } });
    });

    it('drops a link that points to another site', async () => {
      const result = firstValueFrom(assistant.ask('hi'));
      controller.expectOne(url('/assistant/messages')).flush({ text: 'Hi', action: { label: 'Click', route: 'https://evil.com' } });
      expect((await result).action).toBeUndefined();
    });

    it('treats a reply without text as an error', async () => {
      const pending = errorOf(assistant.ask('hi'));
      controller.expectOne(url('/assistant/messages')).flush({ nope: true });
      expect(((await pending) as ApiError).kind).toBe('unknown');
    });

    it('maps 401, 429 and 500 to their own kinds', async () => {
      for (const [status, kind] of [[401, 'unauthorized'], [429, 'rate-limited'], [500, 'server']] as const) {
        const pending = errorOf(assistant.ask('hi'));
        controller.expectOne(url('/assistant/messages')).flush({}, { status, statusText: 'x' });
        expect(((await pending) as ApiError).kind).toBe(kind);
      }
    });
  });
});