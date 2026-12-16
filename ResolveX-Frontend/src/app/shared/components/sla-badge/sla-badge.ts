import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SlaInfo, SlaState } from '../../../models/support.model';
import { describeSla } from '../../utils/sla';

// The icon repeats the meaning, so the badge never relies on color alone.
const SLA_ICONS: Record<SlaState, string> = {
  ok: 'bi-clock',
  'at-risk': 'bi-hourglass-split',
  breached: 'bi-exclamation-octagon-fill',
  paused: 'bi-pause-circle',
  met: 'bi-check-circle',
  missed: 'bi-x-circle',
};

@Component({
  selector: 'app-sla-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sla-badge.html',
  styleUrl: './sla-badge.scss',
})
export class SlaBadge {
  sla = input.required<SlaInfo>();

  readonly text = computed(() => describeSla(this.sla()));
  readonly icon = computed(() => SLA_ICONS[this.sla().state]);
}