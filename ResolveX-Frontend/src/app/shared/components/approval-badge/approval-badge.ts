import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ApprovalState } from '../../../models/ticket.model';

const LABELS: Record<ApprovalState, string> = {
  pending: 'Awaiting approval',
  approved: 'Approved',
  rejected: 'Rejected',
};

// The icon repeats the meaning, so the badge never relies on color alone.
const ICONS: Record<ApprovalState, string> = {
  pending: 'bi-hourglass-split',
  approved: 'bi-check-circle',
  rejected: 'bi-x-circle',
};

@Component({
  selector: 'app-approval-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './approval-badge.html',
  styleUrl: './approval-badge.scss',
})
export class ApprovalBadge {
  state = input.required<ApprovalState>();

  readonly label = computed(() => LABELS[this.state()]);
  readonly icon = computed(() => ICONS[this.state()]);
}