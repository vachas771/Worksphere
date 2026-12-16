import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorOf, sleep } from '../../testing/test-utils';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { AuthService } from '../services/auth.service';
import { ApiClient } from './api-client';
import { API_BASE_URL } from './api-config';
import { ApiError } from './api-error';
import { provideApi } from './provide-api';

const SESSION = {
  token: 'jwt-abc',
  user: { id: 4, fullName: 'Neha Verma', email: 'admin@resolvex.dev', role: 'admin', departmentId: 7, department: 'Administration' },
};

// The real wiring, end to end: AuthService -> HttpAuthApi -> ApiClient -> interceptor -> (fake network).
describe('HTTP stack', () => {
  let auth: AuthService;
  let api: ApiClient;
  let controller: HttpTestingController;
  let url: (path: string) => string;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        ...provideApi({ auth: 'http', assistant: 'http' }),
      ],
    });
    auth = TestBed.inject(AuthService);
    api = TestBed.inject(ApiClient);
    controller = TestBed.inject(HttpTestingController);
    url = (path) => TestBed.inject(API_BASE_URL) + path;
  });

  afterEach(() => controller.verify());

  const signIn = async () => {
    const login = firstValueFrom(auth.login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: false }));
    controller.expectOne(url('/auth/login')).flush(SESSION);
    await login;
  };

  it('signs in without a token, then sends the token on every later request', async () => {
    const login = firstValueFrom(auth.login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: false }));
    const loginRequest = controller.expectOne(url('/auth/login'));
    expect(loginRequest.request.headers.has('Authorization')).toBe(false);
    loginRequest.flush(SESSION);

    expect((await login).role).toBe('admin');
    expect(auth.token).toBe('jwt-abc');

    void firstValueFrom(api.get('/tickets'));
    const next = controller.expectOne(url('/tickets'));
    expect(next.request.headers.get('Authorization')).toBe('Bearer jwt-abc');
    next.flush([]);
  });

  it('signs the user out when a later request gets a 401, and the caller still gets a typed error', async () => {
    await signIn();

    const pending = errorOf(api.get('/tickets'));
    controller.expectOne(url('/tickets')).flush({}, { status: 401, statusText: 'Unauthorized' });
    const error = await pending;
    await sleep();

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).kind).toBe('unauthorized');
    expect(auth.isAuthenticated()).toBe(false);
    expect(TestBed.inject(Router).url).toContain('/login');
  });

  it('keeps the session on a 403 (the page decides what to say)', async () => {
    await signIn();
    const pending = errorOf(api.post('/tickets/1/approval', {}));
    controller.expectOne(url('/tickets/1/approval')).flush({ detail: 'Only HR can decide.' }, { status: 403, statusText: 'Forbidden' });

    expect(((await pending) as ApiError).message).toBe('Only HR can decide.');
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('does not sign in with a failed login, and shows the friendly message', async () => {
    const pending = errorOf(auth.login({ email: 'admin@resolvex.dev', password: 'bad', rememberMe: false }));
    controller.expectOne(url('/auth/login')).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(((await pending) as ApiError).message).toBe('Invalid email or password.');
    expect(auth.isAuthenticated()).toBe(false);
  });
});