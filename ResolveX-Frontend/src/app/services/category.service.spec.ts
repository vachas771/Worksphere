import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_USERS } from '../mock-data/mock-users';
import { CategoryInput } from '../models/admin.model';
import { CreateTicketRequest } from '../models/ticket.model';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { CategoryService } from './category.service';
import { TicketService } from './ticket.service';

describe('CategoryService', () => {
  let service: CategoryService;
  const priya = MOCK_USERS[1]; // support
  const neha = MOCK_USERS[3]; // admin

  const input = (overrides: Partial<CategoryInput> = {}): CategoryInput => ({
    name: 'Mobile devices', icon: 'bi-phone', team: 'it', department: 'Information Technology', requiresApproval: false, ...overrides,
  });

  const ticketIn = (categoryId: number, department = 'Information Technology'): CreateTicketRequest => ({
    title: 'Something needs attention', description: 'Please have a look at this when you can.',
    department, categoryId, priority: 'low', relatedAsset: '', files: [],
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(CategoryService);
  });

  it('lists every category with its ticket count', async () => {
    const rows = await firstValueFrom(service.getRows());
    expect(rows.length).toBe(10);
    expect(rows.find((r) => r.name === 'Hardware')?.ticketCount).toBe(4);
    expect(rows.find((r) => r.name === 'Printers')?.ticketCount).toBe(1);
  });

  describe('createCategory', () => {
    it('creates an active category that employees can use and IT Support can see', async () => {
      const created = await firstValueFrom(service.createCategory(input(), neha));
      expect(created.id).toBeGreaterThanOrEqual(100);
      expect(created.active).toBe(true);

      const tickets = TestBed.inject(TicketService);
      const ticket = await firstValueFrom(tickets.createTicket(ticketIn(created.id), 1, 'Aarav Sharma'));
      expect((await firstValueFrom(tickets.getTicketForStaff(ticket.id))).categoryId).toBe(created.id); // lands in the IT queue
    });

    it('an HR category can require approval, and its tickets start pending', async () => {
      const created = await firstValueFrom(
        service.createCategory(input({ name: 'Parking pass', team: 'hr', department: 'Administration', requiresApproval: true }), neha),
      );
      const ticket = await firstValueFrom(
        TestBed.inject(TicketService).createTicket(ticketIn(created.id, 'Administration'), 1, 'Aarav Sharma'),
      );
      expect(ticket.approval).toEqual({ state: 'pending' });
    });

    it('refuses non-admins', async () => {
      expect((await errorOf(service.createCategory(input(), priya)))?.message).toContain('Only administrators');
    });

    it('rejects bad input with a readable message', async () => {
      expect((await errorOf(service.createCategory(input({ name: 'M' }), neha)))?.message).toContain('2 to 40');
      expect((await errorOf(service.createCategory(input({ name: ' hardware ' }), neha)))?.message).toContain('already exists');
      expect((await errorOf(service.createCategory(input({ icon: 'bi-nope' }), neha)))?.message).toContain('icon');
      expect((await errorOf(service.createCategory(input({ department: 'Nowhere' }), neha)))?.message).toContain('valid department');
      expect((await errorOf(service.createCategory(input({ requiresApproval: true }), neha)))?.message).toContain('Only HR');
    });
  });

  describe('updateCategory', () => {
    it('renames a category and turns approval on or off', async () => {
      const updated = await firstValueFrom(
        service.updateCategory(8, input({ name: 'Building upkeep', team: 'hr', department: 'Administration', icon: 'bi-tools', requiresApproval: true }), neha),
      );
      expect(updated.name).toBe('Building upkeep');
      expect(updated.requiresApproval).toBe(true);
    });

    it('lets a category keep its own name', async () => {
      const same = input({ name: 'Hardware', icon: 'bi-laptop' });
      expect((await firstValueFrom(service.updateCategory(1, same, neha))).name).toBe('Hardware');
    });

    it('blocks a team change once the category has tickets, but allows it before', async () => {
      const toHr = input({ name: 'Hardware', icon: 'bi-laptop', team: 'hr', department: 'Administration' });
      expect((await errorOf(service.updateCategory(1, toHr, neha)))?.message).toContain('already has tickets');

      const fresh = await firstValueFrom(service.createCategory(input(), neha));
      const moved = await firstValueFrom(service.updateCategory(fresh.id, input({ team: 'hr', department: 'Administration' }), neha));
      expect(moved.team).toBe('hr');
    });

    it('refuses unknown ids', async () => {
      expect((await errorOf(service.updateCategory(999, input(), neha)))?.message).toBe('Category not found.');
    });
  });

  describe('setActive', () => {
    it('hides a category from new tickets while old tickets keep working', async () => {
      await firstValueFrom(service.setActive(5, false, neha)); // Printers
      const tickets = TestBed.inject(TicketService);

      expect((await errorOf(tickets.createTicket(ticketIn(5), 1, 'Aarav Sharma')))?.message).toBe('Please choose an active category.');
      expect((await firstValueFrom(tickets.getTicketById('TKT-1045', 1))).categoryId).toBe(5); // an old Printers ticket
      expect((await firstValueFrom(tickets.getCategories())).find((c) => c.id === 5)?.active).toBe(false);

      await firstValueFrom(service.setActive(5, true, neha));
      expect((await firstValueFrom(tickets.createTicket(ticketIn(5), 1, 'Aarav Sharma'))).categoryId).toBe(5);
    });

    it('keeps one active category per team', async () => {
      await firstValueFrom(service.setActive(7, false, neha));
      await firstValueFrom(service.setActive(8, false, neha));
      await firstValueFrom(service.setActive(9, false, neha));
      expect((await errorOf(service.setActive(10, false, neha)))?.message).toContain('at least one active category');
    });

    it('refuses non-admins and unknown ids', async () => {
      expect((await errorOf(service.setActive(5, false, priya)))?.message).toContain('Only administrators');
      expect((await errorOf(service.setActive(999, false, neha)))?.message).toBe('Category not found.');
    });
  });
});