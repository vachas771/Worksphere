import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TICKET_STATUS_LABELS, TicketStatus } from '../../../models/ticket.model';

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.scss',
})
export class StatusBadge {
  // Parent usage: <app-status-badge [status]="ticket.status" />
  // `required: true` makes Angular report an error if the parent forgets it.
  @Input({ required: true }) status!: TicketStatus;

  // A getter: computed each time it's read, so it follows the input.
  get label(): string {
    return TICKET_STATUS_LABELS[this.status];
  }
}