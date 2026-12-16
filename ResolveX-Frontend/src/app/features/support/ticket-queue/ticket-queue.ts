import { Component } from '@angular/core';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { SupportTicketList } from '../../../shared/components/support-ticket-list/support-ticket-list';

@Component({
  selector: 'app-ticket-queue',
  imports: [PageHeader, SupportTicketList],
  template: `
    <app-page-header title="Ticket Queue" subtitle="Unassigned IT tickets. The closest SLA deadline comes first." />
    <app-support-ticket-list scope="queue" />
  `,
})
export class TicketQueue {}