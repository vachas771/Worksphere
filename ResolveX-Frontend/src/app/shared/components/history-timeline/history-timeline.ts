import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HistoryAction, TicketHistoryEntry } from '../../../models/ticket-activity.model';
import { TICKET_STATUS_LABELS } from '../../../models/ticket.model';

@Component({
  selector: 'app-history-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  templateUrl: './history-timeline.html',
  styleUrl: './history-timeline.scss',
})
export class HistoryTimeline {
  entries = input.required<TicketHistoryEntry[]>();

  readonly labels = TICKET_STATUS_LABELS;
    readonly iconFor: Record<HistoryAction, string> = {
    created: 'bi-plus-lg',
    assigned: 'bi-person-check',
    'status-changed': 'bi-arrow-repeat',
    reopened: 'bi-arrow-counterclockwise',
    feedback: 'bi-star',
    approved: 'bi-patch-check',
    rejected: 'bi-x-octagon',
  };

  // Newest first. `||` falls to the id when two entries share a timestamp.
  // [...copy] first, because sort() changes the array it is called on.
  readonly sorted = computed(() =>
    [...this.entries()].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime() || b.id - a.id),
  );
}