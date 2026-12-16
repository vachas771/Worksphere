import { Injectable, inject } from '@angular/core';
import { map, Observable, timer } from 'rxjs';
import { ASSISTANT_TOPICS, FALLBACK_REPLY } from '../../mock-data/mock-assistant-topics';
import { MOCK_LATENCY_MS } from '../../mock-data/mock-latency';
import { AssistantReply } from '../../models/assistant.model';
import { findAnswer } from '../../shared/utils/assistant-matcher';
import { AssistantApi } from './assistant-api';

// Fake assistant. Phase 14 replaces it with an HttpClient version.
// It is NOT providedIn: 'root'; app.config.ts decides which AssistantApi is used.
@Injectable()
export class MockAssistantApi extends AssistantApi {
  private readonly latency = inject(MOCK_LATENCY_MS);

  ask(question: string): Observable<AssistantReply> {
    // "Thinking" takes twice the usual mock delay, so the typing indicator is visible.
    // timer() is cold: nothing starts until someone subscribes, and unsubscribing cancels it.
    return timer(this.latency * 2).pipe(map(() => findAnswer(question, ASSISTANT_TOPICS, FALLBACK_REPLY)));
  }
}