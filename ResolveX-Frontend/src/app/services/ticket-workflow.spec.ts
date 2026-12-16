import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_USERS } from '../mock-data/mock-users';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { TicketService } from './ticket.service';

describe('TicketService workflow (details, reopen, feedback)', () => {
  let service: TicketService;
  const aarav = MOCK_USERS[0];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(TicketService);
  });

  describe('getTicketById', () => {
    it('returns the requester\'s own ticket', async () => {
      expect((await firstValueFrom(service.getTicketById('TKT-1042', 1))).title).toBe('Laptop running slowly');
    });

    it('refuses someone else\'s ticket and unknown ids', async () => {
      expect((await errorOf(service.getTicketById('TKT-1044', 1)))?.message).toContain('Ticket not found');
      expect((await errorOf(service.getTicketById('TKT-9999', 1)))?.message).toContain('Ticket not found');
    });
  });

  it('returns the history of one ticket only', async () => {
    const history = await firstValueFrom(service.getHistory('TKT-1031'));
    expect(history.length).toBe(4);
    expect(history.every((h) => h.ticketId === 'TKT-1031')).toBe(true);
  });

  describe('reopenTicket', () => {
    it('reopens an eligible ticket and records it in the history', async () => {
      const reopened = await firstValueFrom(service.reopenTicket('TKT-1031', aarav, 'The prompt came back today.'));
      expect(reopened.status).toBe('reopened');

      const history = await firstValueFrom(service.getHistory('TKT-1031'));
      const last = history[history.length - 1];
      expect(last.action).toBe('reopened');
      expect(last.fromStatus).toBe('resolved');
      expect(last.note).toBe('The prompt came back today.');
    });

    it('refuses a ticket past the reopen window', async () => {
      const error = await errorOf(service.reopenTicket('TKT-1012', aarav, 'Still broken'));
      expect(error?.message).toContain('reopen window');
    });

    it('refuses a ticket that is still in progress', async () => {
      const error = await errorOf(service.reopenTicket('TKT-1038', aarav, 'Still broken'));
      expect(error?.message).toContain('resolved or closed');
    });

    it('requires a reason', async () => {
      const error = await errorOf(service.reopenTicket('TKT-1031', aarav, '   '));
      expect(error?.message).toContain('explain');
    });
  });

  describe('submitFeedback', () => {
    it('stores the rating and records it in the history', async () => {
      const rated = await firstValueFrom(service.submitFeedback('TKT-1031', aarav, { rating: 4, comment: ' Quick fix ' }));
      expect(rated.feedback?.rating).toBe(4);
      expect(rated.feedback?.comment).toBe('Quick fix');

      const history = await firstValueFrom(service.getHistory('TKT-1031'));
      expect(history[history.length - 1].action).toBe('feedback');
    });

    it('allows only one rating per resolution', async () => {
      await firstValueFrom(service.submitFeedback('TKT-1031', aarav, { rating: 5, comment: '' }));
      const error = await errorOf(service.submitFeedback('TKT-1031', aarav, { rating: 3, comment: '' }));
      expect(error?.message).toContain('already rated');
    });

    it('refuses an unresolved ticket and an invalid rating', async () => {
      expect((await errorOf(service.submitFeedback('TKT-1038', aarav, { rating: 5, comment: '' })))?.message).toContain('resolved');
      expect((await errorOf(service.submitFeedback('TKT-1031', aarav, { rating: 9, comment: '' })))?.message).toContain('between 1 and 5');
    });

    it('lets the user rate again after reopening', async () => {
      await firstValueFrom(service.submitFeedback('TKT-1031', aarav, { rating: 5, comment: '' }));
      const reopened = await firstValueFrom(service.reopenTicket('TKT-1031', aarav, 'Problem returned.'));
      expect(reopened.feedback).toBeUndefined();
    });
  });

  it('records the creator in the history of a new ticket', async () => {
    const created = await firstValueFrom(
      service.createTicket(
        { title: 'Mouse stuck', description: 'The mouse pointer freezes randomly.', department: 'Information Technology', categoryId: 1, priority: 'low', relatedAsset: '', files: [] },
        1,
        'Aarav Sharma',
      ),
    );
    const history = await firstValueFrom(service.getHistory(created.id));
    expect(history.length).toBe(1);
    expect(history[0]).toEqual(jasmine.objectContaining({ action: 'created', actor: 'Aarav Sharma' }));
  });
});