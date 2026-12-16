import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type StatTone = 'primary' | 'warning' | 'success' | 'danger' | 'neutral';

@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.scss',
})
export class StatCard {
  // Signal inputs: read them by calling them, e.g. this.label()
  label = input.required<string>();
  value = input.required<number | string>();
  icon = input<string>('bi-ticket-perforated'); // a Bootstrap Icons class
  tone = input<StatTone>('primary');
  hint = input<string>('');

  // computed(): a derived signal that updates when `tone` changes
  iconClass = computed(() => `rx-stat__icon rx-stat__icon--${this.tone()}`);
}