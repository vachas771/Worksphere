import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { buildTicketDetail, TicketDetailService } from './ticket-detail.service';

describe('TicketDetailService', () => {
  let service: TicketDetailService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(TicketDetailService);
  });

  it('assembles ticket, category, public comments and history', async () => {
    const detail = await firstValueFrom(service.getDetail('TKT-1042', 1));
    expect(detail.ticket.id).toBe('TKT-1042');
    expect(detail.categoryName).toBe('Hardware');
    expect(detail.comments.length).toBe(2);
    expect(detail.history.length).toBe(2);
  });

  it('fails for a ticket the user does not own', async () => {
    expect((await errorOf(service.getDetail('TKT-1044', 1)))?.message).toContain('Ticket not found');
  });

  it('falls back to "Other" for an unknown category', async () => {
    const detail = await firstValueFrom(service.getDetail('TKT-1042', 1));
    expect(buildTicketDetail(detail.ticket, [], [], []).categoryName).toBe('Other');
  });
});