import { Provider } from '@angular/core';
import { AssistantApi } from '../services/assistant-api';
import { AuthApi } from '../services/auth-api';
import { HttpAssistantApi } from '../services/http-assistant-api';
import { HttpAuthApi } from '../services/http-auth-api';
import { MockAssistantApi } from '../services/mock-assistant-api';
import { MockAuthApi } from '../services/mock-auth-api';
import { ApiModes } from './api-config';

// Returns the providers for each domain, mock or http, from ONE configuration object.
// Adding a domain later means one more entry here and one more key in ApiModes.
export function provideApi(modes: ApiModes): Provider[] {
  return [
    { provide: AuthApi, useClass: modes.auth === 'http' ? HttpAuthApi : MockAuthApi },
    { provide: AssistantApi, useClass: modes.assistant === 'http' ? HttpAssistantApi : MockAssistantApi },
  ];
}