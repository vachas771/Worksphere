import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_TICKETS } from '../mock-data/mock-tickets';
import { DEFAULT_TICKET_QUERY } from '../models/ticket-query.model';
import { CreateTicketRequest } from '../models/ticket.model';
import { mockApiProviders } from '../testing/test-utils';
import { TicketService } from './ticket.service';

describe('TicketService', () => {
  let service: TicketService;
  const originalCount = MOCK_TICKETS.length;

  const request = (overrides: Partial<CreateTicketRequest> = {}): CreateTicketRequest => ({
    title: 'Keyboard keys stuck',
    description: 'Several keys on my keyboard stay pressed.',
    department: 'Information Technology',
    categoryId: 1,
    priority: 'low',
    relatedAsset: '',
    files: [new File(['abc'], 'screen.png')],
    ...overrides,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(TicketService);
  });

  it('returns only the tickets raised by the given user', async () => {
    const tickets = await firstValueFrom(service.getTicketsForUser(1));
    expect(tickets.length).toBe(10);
    expect(tickets.every((t) => t.requesterId === 1)).toBe(true);
  });

  it('returns an empty list for a user with no tickets', async () => {
    expect(await firstValueFrom(service.getTicketsForUser(999))).toEqual([]);
  });

  it('hands out copies so callers cannot change the stored data', async () => {
    const tickets = await firstValueFrom(service.getTicketsForUser(1));
    tickets[0].status = 'closed';
    const again = await firstValueFrom(service.getTicketsForUser(1));
    expect(again.find((t) => t.id === tickets[0].id)?.status).not.toBe('closed');
  });

  it('returns the category list with departments', async () => {
    const categories = await firstValueFrom(service.getCategories());
    expect(categories.map((c) => c.name)).toContain('Hardware');
    expect(categories.find((c) => c.name === 'Furniture')?.department).toBe('Administration');
  });

  it('returns one filtered, sorted page', async () => {
    const page = await firstValueFrom(service.queryTickets(1, DEFAULT_TICKET_QUERY));
    expect(page.items.length).toBe(5);
    expect(page.total).toBe(10);
    expect(page.items[0].ticket.id).toBe('TKT-1046');
  });

  it('creates a ticket that then appears in the list', async () => {
    const created = await firstValueFrom(service.createTicket(request(), 1));
    expect(created.id).toBe('TKT-1047');
    expect(created.status).toBe('created');
    expect(created.assignedAgent).toBeNull();
    expect(created.attachments).toEqual([{ name: 'screen.png', size: 3 }]);

    const mine = await firstValueFrom(service.getTicketsForUser(1));
    expect(mine.length).toBe(11);
    expect(MOCK_TICKETS.length).toBe(originalCount); // the mock source is untouched
  });

  it('numbers each new ticket one higher', async () => {
    await firstValueFrom(service.createTicket(request(), 1));
    const second = await firstValueFrom(service.createTicket(request(), 1));
    expect(second.id).toBe('TKT-1048');
  });

  it('stores a blank related asset as undefined', async () => {
    const created = await firstValueFrom(service.createTicket(request({ relatedAsset: '' }), 1));
    expect(created.relatedAsset).toBeUndefined();
  });
});