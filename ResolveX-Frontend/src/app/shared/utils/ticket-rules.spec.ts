import { Ticket } from '../../models/ticket.model';
import { canComment, canGiveFeedback, canReopen, REOPEN_WINDOW_DAYS } from './ticket-rules';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const make = (overrides: Partial<Ticket> = {}): Ticket => ({
  id: 'TKT-1', title: 'Test', description: 'Test', categoryId: 1, department: 'IT',
  priority: 'low', status: 'resolved', requesterId: 1, assignedAgent: null,
  createdAt: hoursAgo(100), updatedAt: hoursAgo(24), ...overrides,
});

describe('canReopen', () => {
  it('allows the requester to reopen a recently resolved ticket', () => {
    expect(canReopen(make(), 1).allowed).toBe(true);
  });

  it('allows a recently closed ticket too', () => {
    expect(canReopen(make({ status: 'closed' }), 1).allowed).toBe(true);
  });

  it('refuses someone who did not raise the ticket', () => {
    expect(canReopen(make(), 2).reason).toContain('Only the person who raised');
  });

  it('refuses tickets that are still being worked on', () => {
    expect(canReopen(make({ status: 'in-progress' }), 1).reason).toContain('resolved or closed');
  });

  it('refuses once the window has passed', () => {
    const old = make({ updatedAt: hoursAgo((REOPEN_WINDOW_DAYS + 1) * 24) });
    const result = canReopen(old, 1);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('reopen window');
  });

  it('allows a ticket just inside the window', () => {
    expect(canReopen(make({ updatedAt: hoursAgo((REOPEN_WINDOW_DAYS - 1) * 24) }), 1).allowed).toBe(true);
  });

  it('uses the supplied time instead of the real clock', () => {
    const farFuture = Date.now() + 30 * 24 * 3600 * 1000;
    expect(canReopen(make(), 1, farFuture).allowed).toBe(false);
  });
  it('refuses a rejected request', () => {
    const rejected = make({ status: 'closed', approval: { state: 'rejected' } });
    expect(canReopen(rejected, 1).reason).toContain('rejected request cannot be reopened');
  });
});

describe('canGiveFeedback', () => {
  it('allows the requester of a resolved ticket without feedback', () => {
    expect(canGiveFeedback(make(), 1).allowed).toBe(true);
  });

  it('refuses a second rating', () => {
    const rated = make({ feedback: { rating: 5, comment: '', submittedAt: hoursAgo(1) } });
    expect(canGiveFeedback(rated, 1).reason).toContain('already rated');
  });

  it('refuses unresolved tickets and other users', () => {
    expect(canGiveFeedback(make({ status: 'assigned' }), 1).allowed).toBe(false);
    expect(canGiveFeedback(make(), 2).allowed).toBe(false);
  });
  it('refuses a rating for a rejected request', () => {
    const rejected = make({ status: 'closed', approval: { state: 'rejected' } });
    expect(canGiveFeedback(rejected, 1).reason).toContain('cannot be rated');
  });
});

describe('canComment', () => {
  it('is false only for closed tickets', () => {
    expect(canComment(make({ status: 'closed' }))).toBe(false);
    expect(canComment(make({ status: 'resolved' }))).toBe(true);
    expect(canComment(make({ status: 'reopened' }))).toBe(true);
  });
});