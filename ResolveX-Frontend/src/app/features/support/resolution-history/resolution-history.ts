import { Component } from '@angular/core';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { SupportTicketList } from '../../../shared/components/support-ticket-list/support-ticket-list';

@Component({
  selector: 'app-resolution-history',
  imports: [PageHeader, SupportTicketList],
  template: `
    <app-page-header title="Resolution History" subtitle="Resolved and closed IT tickets, newest first." />
    <app-support-ticket-list scope="history" />
  `,
})
export class ResolutionHistory {}