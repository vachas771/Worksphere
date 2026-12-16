import { Injectable, inject } from '@angular/core';
import { defer, delay, map, Observable, of, timer } from 'rxjs';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { SlaTargets } from '../models/settings.model';
import { User } from '../models/user.model';
import { canManageConfig } from '../shared/utils/config-rules';
import { validateSlaTargets } from '../shared/utils/settings-rules';
import { SettingsStore } from './settings-store';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly store = inject(SettingsStore);
  private readonly latency = inject(MOCK_LATENCY_MS);

  getSlaTargets(): Observable<SlaTargets> {
    return defer(() => of({ ...this.store.slaTargets() })).pipe(delay(this.latency));
  }

  // The same rules the form uses run again here, because a form can be bypassed.
  saveSlaTargets(targets: SlaTargets, actor: User): Observable<SlaTargets> {
    return timer(this.latency).pipe(
      map(() => {
        const verdict = canManageConfig(actor);
        if (!verdict.allowed) throw new Error(verdict.reason);

        const problem = validateSlaTargets(targets);
        if (problem) throw new Error(problem);

        this.store.setSlaTargets(targets);
        return { ...this.store.slaTargets() };
      }),
    );
  }
}