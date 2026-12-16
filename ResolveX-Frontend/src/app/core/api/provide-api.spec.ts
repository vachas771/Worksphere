import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MOCK_LATENCY_MS } from '../../mock-data/mock-latency';
import { AssistantApi } from '../services/assistant-api';
import { AuthApi } from '../services/auth-api';
import { HttpAssistantApi } from '../services/http-assistant-api';
import { HttpAuthApi } from '../services/http-auth-api';
import { MockAssistantApi } from '../services/mock-assistant-api';
import { MockAuthApi } from '../services/mock-auth-api';
import { ApiModes } from './api-config';
import { provideApi } from './provide-api';

describe('provideApi', () => {
  const configure = (modes: ApiModes) =>
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: MOCK_LATENCY_MS, useValue: 0 },
        ...provideApi(modes),
      ],
    });

  it('uses the mocks when every domain is "mock"', () => {
    configure({ auth: 'mock', assistant: 'mock' });
    expect(TestBed.inject(AuthApi)).toBeInstanceOf(MockAuthApi);
    expect(TestBed.inject(AssistantApi)).toBeInstanceOf(MockAssistantApi);
  });

  it('uses the HTTP versions when every domain is "http"', () => {
    configure({ auth: 'http', assistant: 'http' });
    expect(TestBed.inject(AuthApi)).toBeInstanceOf(HttpAuthApi);
    expect(TestBed.inject(AssistantApi)).toBeInstanceOf(HttpAssistantApi);
  });

  it('switches each domain independently (a gradual migration)', () => {
    configure({ auth: 'http', assistant: 'mock' });
    expect(TestBed.inject(AuthApi)).toBeInstanceOf(HttpAuthApi);
    expect(TestBed.inject(AssistantApi)).toBeInstanceOf(MockAssistantApi);
  });
});