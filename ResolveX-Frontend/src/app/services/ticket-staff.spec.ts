import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_SUPPORT_TICKETS } from '../mock-data/mock-support-tickets';
import { MOCK_TICKETS } from '../mock-data/mock-tickets';
import { MOCK_USERS } from '../mock-data/mock-users';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { TicketService } from './ticket.service';
import { MOCK_HR_TICKETS } from '../mock-data/mock-hr-tickets';

describe('TicketService staff operations', () => {
  let service: TicketService;
  const aarav = MOCK_USERS[0]; // employee
  const priya = MOCK_USERS[1]; // support
  const neha = MOCK_USERS[3]; // admin

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(TicketService);
  });

  const lastHistory = async (id: string) => {
    const history = await firstValueFrom(service.getHistory(id));
    return history[history.length - 1];
  };

  it('returns every ticket for staff', async () => {
    expect((await firstValueFrom(service.getAllTickets())).length).toBe(
      MOCK_TICKETS.length + MOCK_SUPPORT_TICKETS.length + MOCK_HR_TICKETS.length,
    );
  });

  it('returns the active support-agent options in mock mode', async () => {
    const agents = await firstValueFrom(service.getAssignableStaff('TKT-1042', 'support'));
    expect(agents.map((agent) => agent.fullName)).toContain('Priya Nair');
    expect(agents.map((agent) => agent.fullName)).not.toContain('Rohan Mehta');
  });

  it('refuses HR tickets, which are outside the IT queue', async () => {
    expect((await errorOf(service.getTicketForStaff('TKT-1019')))?.message).toBe('Ticket not found in the IT queue.');
    expect((await errorOf(service.assignTicket('TKT-1019', 'Priya Nair', priya)))?.message).toContain('IT queue');
  });

  describe('assignTicket', () => {
    it('assigns an unassigned ticket and moves it to Assigned', async () => {
      const ticket = await firstValueFrom(service.assignTicket('TKT-1041', 'Priya Nair', priya));
      expect(ticket.assignedAgent).toBe('Priya Nair');
      expect(ticket.status).toBe('assigned');

      const entry = await lastHistory('TKT-1041');
      expect(entry).toEqual(jasmine.objectContaining({ action: 'assigned', actor: 'Priya Nair', fromStatus: 'created', toStatus: 'assigned', note: 'Assigned to Priya Nair.' }));
    });

    it('lets an agent hand an unassigned ticket to a colleague', async () => {
      const ticket = await firstValueFrom(service.assignTicket('TKT-1043', 'Arjun Kapoor', priya));
      expect(ticket.assignedAgent).toBe('Arjun Kapoor');
    });

    it('stops an agent from taking a colleague\'s ticket', async () => {
      const error = await errorOf(service.assignTicket('TKT-1036', 'Priya Nair', priya));
      expect(error?.message).toContain('assigned to Arjun Kapoor');
    });

    it('lets an admin reassign and records both names', async () => {
      const ticket = await firstValueFrom(service.assignTicket('TKT-1036', 'Priya Nair', neha));
      expect(ticket.assignedAgent).toBe('Priya Nair');
      expect(ticket.status).toBe('in-progress'); // work already started, so the status is kept
      expect((await lastHistory('TKT-1036')).note).toBe('Reassigned from Arjun Kapoor to Priya Nair.');
    });

    it('refuses employees, unknown agents and repeat assignments', async () => {
      expect((await errorOf(service.assignTicket('TKT-1041', 'Priya Nair', aarav)))?.message).toContain('Only IT Support');
      expect((await errorOf(service.assignTicket('TKT-1041', 'Nobody', priya)))?.message).toContain('valid support agent');
      expect((await errorOf(service.assignTicket('TKT-1042', 'Priya Nair', priya)))?.message).toContain('already assigned');
    });
  });

  describe('changeStatus', () => {
    it('moves a ticket along the lifecycle and records it', async () => {
      const ticket = await firstValueFrom(service.changeStatus('TKT-1042', 'in-progress', priya, ''));
      expect(ticket.status).toBe('in-progress');
      expect(await lastHistory('TKT-1042')).toEqual(jasmine.objectContaining({ action: 'status-changed', fromStatus: 'assigned', toStatus: 'in-progress' }));
    });

    it('refuses a status that skips the lifecycle', async () => {
      const error = await errorOf(service.changeStatus('TKT-1042', 'resolved', priya, 'Fixed it completely'));
      expect(error?.message).toBe('A ticket cannot move from Assigned to Resolved.');
    });

    it('refuses someone who does not own the ticket, and unassigned tickets', async () => {
      expect((await errorOf(service.changeStatus('TKT-1036', 'on-hold', priya, 'Waiting for the part')))?.message).toContain('Only Arjun Kapoor');
      expect((await errorOf(service.changeStatus('TKT-1046', 'in-progress', priya, '')))?.message).toContain('Assign this ticket');
    });

    it('requires a note to resolve or hold, and keeps it as the resolution', async () => {
      expect((await errorOf(service.changeStatus('TKT-1038', 'resolved', priya, '  short ')))?.message).toContain('at least 10 characters');
      expect((await errorOf(service.changeStatus('TKT-1038', 'on-hold', priya, '')))?.message).toContain('at least 10 characters');

      const ticket = await firstValueFrom(service.changeStatus('TKT-1038', 'resolved', priya, ' Reset the VPN profile and certificates. '));
      expect(ticket.status).toBe('resolved');
      expect((await lastHistory('TKT-1038')).note).toBe('Reset the VPN profile and certificates.');
    });

    it('closes a resolved ticket but never changes a closed one', async () => {
      const closed = await firstValueFrom(service.changeStatus('TKT-1035', 'closed', priya, ''));
      expect(closed.status).toBe('closed');
      expect((await errorOf(service.changeStatus('TKT-1012', 'in-progress', priya, '')))?.message).toContain('Closed tickets');
    });
  });

  it('shows staff actions to the employee\'s own history view', async () => {
    await firstValueFrom(service.assignTicket('TKT-1046', 'Priya Nair', priya)); // Aarav's ticket
    const mine = await firstValueFrom(service.getTicketById('TKT-1046', 1));
    expect(mine.status).toBe('assigned');
    expect(mine.assignedAgent).toBe('Priya Nair');
  });
});