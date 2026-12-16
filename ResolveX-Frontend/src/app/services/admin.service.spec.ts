import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_USERS } from '../mock-data/mock-users';
import { DEFAULT_ADMIN_QUERY } from '../models/admin.model';
import { mockApiProviders } from '../testing/test-utils';
import { AdminService } from './admin.service';
import { TicketService } from './ticket.service';
import { UserService } from './user.service';

describe('AdminService', () => {
  let service: AdminService;
  const neha = MOCK_USERS[3];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(AdminService);
  });

  it('builds the company-wide dashboard', async () => {
    const dashboard = await firstValueFrom(service.getDashboard());
    expect(dashboard.stats.totalTickets).toBe(31);
    expect(dashboard.stats.openTickets).toBe(23);
    expect(dashboard.teams.length).toBe(2);
    expect(dashboard.attention.length).toBe(5);
  });

  it('returns a page of tickets from both teams', async () => {
    const page = await firstValueFrom(service.queryTickets(DEFAULT_ADMIN_QUERY));
    expect(page.items.length).toBe(5);
    expect(page.total).toBe(31);
  });

  it('sees a user change made through UserService straight away', async () => {
    await firstValueFrom(TestBed.inject(UserService).setActive(11, false, neha));
    const dashboard = await firstValueFrom(service.getDashboard());
    expect(dashboard.stats.activeUsers).toBe(10);
  });

  it('sees a ticket created through TicketService straight away', async () => {
    await firstValueFrom(
      TestBed.inject(TicketService).createTicket(
        { title: 'Docking station dead', description: 'The docking station has no power at all.', department: 'Information Technology', categoryId: 1, priority: 'low', relatedAsset: '', files: [] },
        1,
        'Aarav Sharma',
      ),
    );
    const dashboard = await firstValueFrom(service.getDashboard());
    expect(dashboard.stats.totalTickets).toBe(32);
    expect(dashboard.stats.unassigned).toBe(10);
  });
});