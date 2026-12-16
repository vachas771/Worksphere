import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TICKET_PRIORITY_LABELS, TicketPriority } from '../../../models/ticket.model';

// The icon repeats the meaning, so the badge never relies on color alone.
const PRIORITY_ICONS: Record<TicketPriority, string> = {
  low: 'bi-arrow-down',
  medium: 'bi-dash-lg',
  high: 'bi-arrow-up',
  critical: 'bi-exclamation-triangle-fill',
};

@Component({
  selector: 'app-priority-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './priority-badge.html',
  styleUrl: './priority-badge.scss',
})
export class PriorityBadge {
  priority = input.required<TicketPriority>();

  label = computed(() => TICKET_PRIORITY_LABELS[this.priority()]);
  icon = computed(() => PRIORITY_ICONS[this.priority()]);
}