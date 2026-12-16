import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { AssistantReply } from '../../models/assistant.model';
import { sanitizeReply } from '../../shared/utils/assistant-sanitize';
import { ApiClient } from '../api/api-client';
import { AssistantApi } from './assistant-api';

// SECURITY: this class only talks to OUR API, with the user's JWT (added by the interceptor).
// Our server holds the Direct Line secret and talks to Copilot Studio. No secret exists in the browser.
@Injectable()
export class HttpAssistantApi extends AssistantApi {
  private readonly api = inject(ApiClient);

  ask(question: string): Observable<AssistantReply> {
    return this.api.post<unknown>('/assistant/messages', { text: question }).pipe(map(sanitizeReply));
  }
}