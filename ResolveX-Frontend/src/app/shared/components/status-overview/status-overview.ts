import { ChangeDetectionStrategy, Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { StatusCount } from '../../../models/dashboard.model';
import { TICKET_STATUS_LABELS } from '../../../models/ticket.model';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-status-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusBadge],
  templateUrl: './status-overview.html',
  styleUrl: './status-overview.scss',
})
export class StatusOverview implements OnChanges {
  @Input({ required: true }) counts: StatusCount[] = [];
  @Input() heading = 'Ticket status overview';

  total = 0;
  readonly labels = TICKET_STATUS_LABELS;

  // `changes` lists which inputs changed. We recompute only when `counts` did.
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['counts']) {
      this.total = this.counts.reduce((sum, item) => sum + item.count, 0);
    }
  }
}