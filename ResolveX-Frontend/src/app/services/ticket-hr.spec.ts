import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_USERS } from '../mock-data/mock-users';
import { CreateTicketRequest } from '../models/ticket.model';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { TicketService } from './ticket.service';

describe('TicketService HR operations', () => {
  let service: TicketService;
  const aarav = MOCK_USERS[0]; // employee
  const priya = MOCK_USERS[1]; // IT support
  const rohan = MOCK_USERS[2]; // HR
  const neha = MOCK_USERS[3]; // admin

  const idCardRequest: CreateTicketRequest = {
    title: 'Replace my damaged ID card',
    description: 'The card cracked and no longer scans at the gate.',
    department: 'Human Resources',
    categoryId: 7,
    priority: 'medium',
    relatedAsset: '',
    files: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(TicketService);
  });

  it('returns the active HR-agent options in mock mode', async () => {
    const agents = await firstValueFrom(service.getAssignableStaff('TKT-1024', 'hr'));
    expect(agents.map((agent) => agent.fullName)).toContain('Rohan Mehta');
    expect(agents.map((agent) => agent.fullName)).not.toContain('Priya Nair');
  });

  const lastHistory = async (id: string) => {
    const history = await firstValueFrom(service.getHistory(id));
    return history[history.length - 1];
  };

  describe('scope', () => {
    it('returns HR tickets and refuses IT tickets', async () => {
      expect((await firstValueFrom(service.getTicketForHr('TKT-1040'))).title).toBe('Office AC too cold');
      expect((await errorOf(service.getTicketForHr('TKT-1042')))?.message).toBe('Ticket not found in the HR queue.');
    });

    it('IT support still cannot see HR tickets', async () => {
      expect((await errorOf(service.getTicketForStaff('TKT-1040')))?.message).toContain('IT queue');
    });
  });

  describe('assignHrTicket', () => {
    it('assigns an unassigned request and moves it to Assigned', async () => {
      const ticket = await firstValueFrom(service.assignHrTicket('TKT-1040', 'Rohan Mehta', rohan));
      expect(ticket.assignedAgent).toBe('Rohan Mehta');
      expect(ticket.status).toBe('assigned');
      expect((await lastHistory('TKT-1040')).note).toBe('Assigned to Rohan Mehta.');
    });

    it('refuses IT Support, colleagues and unknown agents; lets an admin reassign', async () => {
      expect((await errorOf(service.assignHrTicket('TKT-1040', 'Rohan Mehta', priya)))?.message).toContain('Only HR');
      expect((await errorOf(service.assignHrTicket('TKT-1026', 'Rohan Mehta', rohan)))?.message).toContain('assigned to Sunita Rao');
      expect((await errorOf(service.assignHrTicket('TKT-1040', 'Nobody', rohan)))?.message).toContain('valid support agent');

      const moved = await firstValueFrom(service.assignHrTicket('TKT-1026', 'Rohan Mehta', neha));
      expect(moved.assignedAgent).toBe('Rohan Mehta');
      expect((await lastHistory('TKT-1026')).note).toBe('Reassigned from Sunita Rao to Rohan Mehta.');
    });
  });

  describe('changeHrStatus', () => {
    it('moves a request along the lifecycle with a required resolution note', async () => {
      expect((await errorOf(service.changeHrStatus('TKT-1025', 'resolved', rohan, 'short')))?.message).toContain('at least 10 characters');
      const done = await firstValueFrom(service.changeHrStatus('TKT-1025', 'resolved', rohan, 'Replaced the thermostat sensor.'));
      expect(done.status).toBe('resolved');
    });

    it('blocks In Progress while approval is pending, but allows On Hold', async () => {
      const blocked = await errorOf(service.changeHrStatus('TKT-1024', 'in-progress', rohan, ''));
      expect(blocked?.message).toContain('needs approval first');

      const held = await firstValueFrom(service.changeHrStatus('TKT-1024', 'on-hold', rohan, 'Waiting for the assessment report.'));
      expect(held.status).toBe('on-hold');
    });

    it('unlocks In Progress after approval', async () => {
      await firstValueFrom(service.decideApproval('TKT-1024', 'approved', rohan, ''));
      const started = await firstValueFrom(service.changeHrStatus('TKT-1024', 'in-progress', rohan, ''));
      expect(started.status).toBe('in-progress');
    });

    it('refuses someone who does not own the request', async () => {
      expect((await errorOf(service.changeHrStatus('TKT-1026', 'in-progress', rohan, '')))?.message).toContain('Only Sunita Rao');
    });
  });

  describe('decideApproval', () => {
    it('approves without a note, keeps the status and records it', async () => {
      const ticket = await firstValueFrom(service.decideApproval('TKT-1029', 'approved', rohan, ''));
      expect(ticket.approval).toEqual(jasmine.objectContaining({ state: 'approved', decidedBy: 'Rohan Mehta' }));
      expect(ticket.status).toBe('created');
      expect(await lastHistory('TKT-1029')).toEqual(jasmine.objectContaining({ action: 'approved', actor: 'Rohan Mehta' }));
    });

    it('rejects only with a reason, then closes the request', async () => {
      expect((await errorOf(service.decideApproval('TKT-1029', 'rejected', rohan, 'no')))?.message).toContain('at least 10 characters');

      const ticket = await firstValueFrom(service.decideApproval('TKT-1029', 'rejected', rohan, ' Budget for this quarter is used up. '));
      expect(ticket.status).toBe('closed');
      expect(ticket.approval?.note).toBe('Budget for this quarter is used up.');
      expect(await lastHistory('TKT-1029')).toEqual(jasmine.objectContaining({ action: 'rejected', toStatus: 'closed' }));
    });

    it('refuses repeat decisions, requests without approval, and other roles', async () => {
      await firstValueFrom(service.decideApproval('TKT-1029', 'approved', rohan, ''));
      expect((await errorOf(service.decideApproval('TKT-1029', 'rejected', rohan, 'Changed my mind about this')))?.message).toContain('already approved');
      expect((await errorOf(service.decideApproval('TKT-1040', 'approved', rohan, '')))?.message).toContain('does not need approval');
      expect((await errorOf(service.decideApproval('TKT-1028', 'approved', priya, '')))?.message).toContain('Only HR');
    });
  });

  describe('the employee side', () => {
    it('starts ID card requests as pending, and other categories without approval', async () => {
      const idCard = await firstValueFrom(service.createTicket(idCardRequest, 1, 'Aarav Sharma'));
      expect(idCard.approval).toEqual({ state: 'pending' });

      const hardware = await firstValueFrom(service.createTicket({ ...idCardRequest, categoryId: 1 }, 1, 'Aarav Sharma'));
      expect(hardware.approval).toBeUndefined();
    });

    it('shows the employee the decision', async () => {
      const created = await firstValueFrom(service.createTicket(idCardRequest, 1, 'Aarav Sharma'));
      await firstValueFrom(service.decideApproval(created.id, 'approved', rohan, 'Approved by HR.'));
      const mine = await firstValueFrom(service.getTicketById(created.id, 1));
      expect(mine.approval?.state).toBe('approved');
    });

    it('does not let the employee reopen or rate a rejected request', async () => {
      const created = await firstValueFrom(service.createTicket(idCardRequest, 1, 'Aarav Sharma'));
      await firstValueFrom(service.decideApproval(created.id, 'rejected', rohan, 'Please attach the loss report.'));

      expect((await errorOf(service.reopenTicket(created.id, aarav, 'Please look again')))?.message).toContain('rejected request cannot be reopened');
      expect((await errorOf(service.submitFeedback(created.id, aarav, { rating: 3, comment: '' })))?.message).toContain('cannot be rated');
    });
  });
});