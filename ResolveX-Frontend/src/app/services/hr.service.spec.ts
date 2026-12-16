import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { MOCK_USERS } from '../mock-data/mock-users';
import { defaultHrSort } from '../shared/utils/hr-query';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { HrService } from './hr.service';
import { TicketService } from './ticket.service';

describe('HrService', () => {
  let service: HrService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(HrService);
  });

  it('builds the dashboard', async () => {
    const dashboard = await firstValueFrom(service.getDashboard());
    expect(dashboard.stats.pendingApprovals).toBe(3);
    expect(dashboard.byType.length).toBe(4);
    expect(dashboard.awaiting.length).toBe(3);
  });

  it('returns a page of requests for a scope', async () => {
    const sort = defaultHrSort('active');
    const page = await firstValueFrom(
      service.queryRequests({
        scope: 'active', search: '', status: 'all', priority: 'all', categoryId: 'all',
        sortField: sort.field, sortDirection: sort.direction, page: 1, pageSize: 3,
      }),
    );
    expect(page.items.length).toBe(3);
    expect(page.total).toBe(5);
  });

  it('includes internal notes and HR agents in the detail', async () => {
    const detail = await firstValueFrom(service.getDetail('TKT-1024'));
    expect(detail.row.requesterName).toBe('Vikram Rao');
    expect(detail.agents.map((a) => a.fullName)).toContain('Sunita Rao');
  });

  it('loads assignable HR agents scoped to the ticket for its detail', async () => {
    const tickets = TestBed.inject(TicketService);
    const agents = [{ id: 'database-user-id', fullName: 'Rohan Mehta' }];
    const getAssignableStaff = spyOn(tickets, 'getAssignableStaff').and.returnValue(of(agents));

    const detail = await firstValueFrom(service.getDetail('TKT-1024'));

    expect(getAssignableStaff).toHaveBeenCalledWith('TKT-1024', 'hr');
    expect(detail.agents).toEqual(agents);
  });

  it('fails for a ticket outside the HR queue', async () => {
    expect((await errorOf(service.getDetail('TKT-1042')))?.message).toBe('Ticket not found in the HR queue.');
  });

  it('sees a decision made through TicketService straight away', async () => {
    const rohan = MOCK_USERS[2];
    await firstValueFrom(TestBed.inject(TicketService).decideApproval('TKT-1029', 'approved', rohan, ''));
    const dashboard = await firstValueFrom(service.getDashboard());
    expect(dashboard.stats.pendingApprovals).toBe(2);
  });
});