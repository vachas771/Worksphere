import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { mockApiProviders, sleep } from '../../testing/test-utils';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: AuthService;
  const api = (path: string) => `${environment.apiBaseUrl}${path}`;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }, { path: 'admin/users', children: [] }]),
        ...mockApiProviders,
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(), // replaces the real network with a controllable fake
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => controller.verify()); // fails the test if a request was left unanswered

  const signIn = () => firstValueFrom(auth.login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: false }));

  it('adds the token to requests for our own API', async () => {
    await signIn();
    http.get(api('/tickets')).subscribe();
    const request = controller.expectOne(api('/tickets'));
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${auth.token}`);
    request.flush([]);
  });

  it('sends no header when nobody is signed in', () => {
    http.get(api('/tickets')).subscribe();
    const request = controller.expectOne(api('/tickets'));
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it('never sends the token to another website', async () => {
    await signIn();
    http.get('https://example.com/api/tickets').subscribe();
    http.get(api('-lookalike/tickets')).subscribe(); // shares our prefix, but is a different host path
    const requests = controller.match(() => true);
    expect(requests.length).toBe(2);
    expect(requests.every((r) => !r.request.headers.has('Authorization'))).toBe(true);
    requests.forEach((r) => r.flush([]));
  });

  it('signs the user out and returns to login on a 401, remembering the page', async () => {
    await signIn();
    await TestBed.inject(Router).navigateByUrl('/admin/users');

    let failure: unknown;
    http.get(api('/tickets')).subscribe({ error: (error) => (failure = error) });
    controller.expectOne(api('/tickets')).flush('expired', { status: 401, statusText: 'Unauthorized' });
    await sleep();

    expect(auth.isAuthenticated()).toBe(false);
    expect((failure as { status: number }).status).toBe(401); // the caller still sees the error

    const tree = TestBed.inject(Router).parseUrl(TestBed.inject(Router).url);
    expect(tree.queryParams).toEqual({ expired: 'true', returnUrl: '/admin/users' });
  });

  it('leaves other errors to the page, and keeps the session', async () => {
    await signIn();
    let failure: unknown;
    http.get(api('/tickets')).subscribe({ error: (error) => (failure = error) });
    controller.expectOne(api('/tickets')).flush('nope', { status: 403, statusText: 'Forbidden' });

    expect(auth.isAuthenticated()).toBe(true);
    expect((failure as { status: number }).status).toBe(403);
  });

  it('ignores a 401 when nobody was signed in (a failed login, for example)', () => {
    const logout = spyOn(auth, 'expireSession');
    http.post(api('/auth/login'), {}).subscribe({ error: () => undefined });
    controller.expectOne(api('/auth/login')).flush('bad', { status: 401, statusText: 'Unauthorized' });
    expect(logout).not.toHaveBeenCalled();
  });
});