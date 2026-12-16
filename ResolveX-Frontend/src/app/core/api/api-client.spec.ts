import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { errorOf } from '../../testing/test-utils';
import { ApiClient, toHttpParams } from './api-client';
import { API_BASE_URL } from './api-config';
import { ApiError } from './api-error';

describe('ApiClient', () => {
  let api: ApiClient;
  let controller: HttpTestingController;
  const URL = 'http://test/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: URL }],
    });
    api = TestBed.inject(ApiClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify()); // fails if a request was left unanswered

  it('builds the URL from the base and sends only meaningful query parameters', () => {
    api.get('/tickets', { page: 2, status: 'open', empty: '', nothing: null, missing: undefined, flag: false }).subscribe();
    const request = controller.expectOne((r) => r.url === `${URL}/tickets`);

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('status')).toBe('open');
    expect(request.request.params.get('flag')).toBe('false');
    expect(['empty', 'nothing', 'missing'].some((key) => request.request.params.has(key))).toBe(false);
    request.flush([]);
  });

  it('returns the response body', async () => {
    const result = new Promise((resolve) => api.get('/ping').subscribe(resolve));
    controller.expectOne(`${URL}/ping`).flush({ ok: true });
    expect(await result).toEqual({ ok: true });
  });

  it('uses the right method and sends the body for POST, PUT and PATCH', () => {
    api.post('/a', { n: 1 }).subscribe();
    api.put('/b', { n: 2 }).subscribe();
    api.patch('/c', { n: 3 }).subscribe();
    api.delete('/d').subscribe();

    const sent = [`/a`, `/b`, `/c`, `/d`].map((path) => controller.expectOne(`${URL}${path}`));
    expect(sent.map((r) => r.request.method)).toEqual(['POST', 'PUT', 'PATCH', 'DELETE']);
    expect(sent.slice(0, 3).map((r) => r.request.body)).toEqual([{ n: 1 }, { n: 2 }, { n: 3 }]);
    sent.forEach((r) => r.flush(null));
  });

  it('refuses a path that could leave our API', () => {
    expect(() => api.get('tickets')).toThrowError(/must start with a single/);
    expect(() => api.get('//evil.com/x')).toThrowError(/must start with a single/);
    expect(() => api.get('https://evil.com')).toThrowError(/must start with a single/);
  });

  it('turns an error response into an ApiError', async () => {
    const pending = errorOf(api.get('/tickets/9'));
    controller.expectOne(`${URL}/tickets/9`).flush({ detail: 'No such ticket.' }, { status: 404, statusText: 'Not Found' });

    const error = (await pending) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe('not-found');
    expect(error.message).toBe('No such ticket.');
  });

  it('turns "no connection" into a network ApiError', async () => {
    const pending = errorOf(api.get('/tickets'));
    controller.expectOne(`${URL}/tickets`).error(new ProgressEvent('error'));
    expect(((await pending) as ApiError).kind).toBe('network');
  });

  it('never leaks the raw HttpErrorResponse to callers', async () => {
    const pending = errorOf(api.post('/x', {}));
    controller.expectOne(`${URL}/x`).flush('boom', { status: 500, statusText: 'Server Error' });
    expect(await pending).not.toBeInstanceOf(HttpErrorResponse);
  });

  describe('toHttpParams', () => {
    it('copes with nothing at all', () => {
      expect(toHttpParams().keys()).toEqual([]);
      expect(toHttpParams({}).keys()).toEqual([]);
    });
  });
});