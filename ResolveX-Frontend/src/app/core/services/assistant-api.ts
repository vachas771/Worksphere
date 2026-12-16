import { Observable } from 'rxjs';
import { AssistantReply } from '../../models/assistant.model';

// SECURITY RULE: the real implementation (Phase 14) calls OUR backend with the
// user's JWT. The backend holds the Direct Line secret and talks to Copilot
// Studio. Never put a Direct Line secret, key or token endpoint secret in Angular
// code or in environment.ts: everything in the bundle is public.
export abstract class AssistantApi {
  abstract ask(question: string): Observable<AssistantReply>;
}