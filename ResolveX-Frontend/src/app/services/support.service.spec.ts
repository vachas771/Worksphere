import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { DEFAULT_TICKET_QUERY } from '../models/ticket-query.model';
import { defaultSupportSort } from '../shared/utils/support-query';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { SupportService } from './support.service';
import { TicketService } from './ticket.service';
import { MOCK_USERS } from '../mock-data/mock-users';

describe('SupportService', () => {
  let service: SupportService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(SupportService);
  });

  it('builds the dashboard for an agent', async () => {
    const dashboard = await firstValueFrom(service.getDashboard('Priya Nair'));
    expect(dashboard.stats.assigned).toBe(8);
    expect(dashboard.stats.pending).toBe(6);
    expect(dashboard.attention.length).toBe(5);
  });

  it('returns a page of the queue', async () => {
    const sort = defaultSupportSort('queue');
    const page = await firstValueFrom(
      service.queryTickets('Priya Nair', {
        scope: 'queue', search: '', status: 'all', priority: 'all',
        sortField: sort.field, sortDirection: sort.direction, page: 1, pageSize: DEFAULT_TICKET_QUERY.pageSize,
      }),
    );
    expect(page.items.length).toBe(5);
    expect(page.total).toBe(6);
  });

  it('includes internal notes, agents and the requester in the ticket detail', async () => {
    const detail = await firstValueFrom(service.getDetail('TKT-1042'));
    expect(detail.row.requesterName).toBe('Aarav Sharma');
    expect(detail.categoryIcon).toBe('bi-laptop');
    expect(detail.comments.length).toBe(3); // the employee only receives 2
    expect(detail.comments.some((c) => c.internal)).toBe(true);
    expect(detail.agents.length).toBe(3);
  });

  it('loads assignable agents scoped to the ticket for its detail', async () => {
    const tickets = TestBed.inject(TicketService);
    const agents = [{ id: 'database-user-id', fullName: 'Priya Nair' }];
    const getAssignableStaff = spyOn(tickets, 'getAssignableStaff').and.returnValue(of(agents));

    const detail = await firstValueFrom(service.getDetail('TKT-1042'));

    expect(getAssignableStaff).toHaveBeenCalledWith('TKT-1042', 'support');
    expect(detail.agents).toEqual(agents);
  });

  it('sees work done through TicketService straight away', async () => {
    const priya = MOCK_USERS[1];
    await firstValueFrom(TestBed.inject(TicketService).assignTicket('TKT-1041', 'Priya Nair', priya));
    const dashboard = await firstValueFrom(service.getDashboard('Priya Nair'));
    expect(dashboard.stats.pending).toBe(5);
    expect(dashboard.stats.assigned).toBe(9);
  });

  it('fails for a ticket outside the IT queue', async () => {
    expect((await errorOf(service.getDetail('TKT-1019')))?.message).toBe('Ticket not found in the IT queue.');
  });
});