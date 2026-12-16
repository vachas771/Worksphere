import { Injectable, signal } from '@angular/core';
import { DEFAULT_SLA_TARGETS, SlaTargets } from '../models/settings.model';

@Injectable({ providedIn: 'root' })
export class SettingsStore {
  private readonly targets = signal<SlaTargets>({ ...DEFAULT_SLA_TARGETS });

  // Read-only for everyone else. Services call slaTargets() each time data arrives,
  // so a saved change shows up on the next load without any wiring.
  readonly slaTargets = this.targets.asReadonly();

  setSlaTargets(next: SlaTargets): void {
    this.targets.set({ ...next });
  }
}