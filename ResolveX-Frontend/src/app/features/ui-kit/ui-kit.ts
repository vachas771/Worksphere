import { Component, signal } from '@angular/core';
import { TICKET_STATUS_LABELS, TicketStatus } from '../../models/ticket.model';
import { Loader } from '../../shared/components/loader/loader';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { StatCard } from '../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { TimeAgoPipe } from '../../shared/pipes/time-ago-pipe';

@Component({
  selector: 'app-ui-kit',
  imports: [PageHeader, StatCard, StatusBadge, Loader, TimeAgoPipe],
  templateUrl: './ui-kit.html',
  styleUrl: './ui-kit.scss',
})
export class UiKit {
  // Object.keys(...) gives ['created', 'pending-assignment', ...]
  readonly statuses = Object.keys(TICKET_STATUS_LABELS) as TicketStatus[];

  // Signals: reactive values. Templates read them with ()
  readonly loading = signal(false);
  readonly clicks = signal(0);

  readonly sampleDate = new Date(Date.now() - 3 * 60 * 60 * 1000); // 3 hours ago

  // Runs when <app-page-header> emits its (action) event
  onAction(): void {
    this.clicks.update((n) => n + 1);
    this.loading.set(true);
    setTimeout(() => this.loading.set(false), 1500);
  }
}