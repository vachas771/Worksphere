import { Component } from '@angular/core';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { SupportTicketList } from '../../../shared/components/support-ticket-list/support-ticket-list';

@Component({
  selector: 'app-assigned-tickets',
  imports: [PageHeader, SupportTicketList],
  template: `
    <app-page-header title="Assigned Tickets" subtitle="Open tickets assigned to you." />
    <app-support-ticket-list scope="assigned" />
  `,
})
export class AssignedTickets {}