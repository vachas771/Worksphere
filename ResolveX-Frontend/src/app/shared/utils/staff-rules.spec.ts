import { Ticket } from '../../models/ticket.model';
import { Actor, allowedNextStatuses, canAssign, canChangeStatus, isStaff, noteRequiredFor } from './staff-rules';

const make = (overrides: Partial<Ticket> = {}): Ticket => ({
  id: 'TKT-1', title: 'T', description: 'D', categoryId: 1, department: 'IT', priority: 'low',
  status: 'assigned', requesterId: 1, assignedAgent: 'Priya Nair',
  createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...overrides,
});

const priya: Actor = { fullName: 'Priya Nair', role: 'support' };
const arjun: Actor = { fullName: 'Arjun Kapoor', role: 'support' };
const admin: Actor = { fullName: 'Neha Verma', role: 'admin' };
const employee: Actor = { fullName: 'Aarav Sharma', role: 'employee' };

describe('staff rules', () => {
  it('recognises staff roles', () => {
    expect(isStaff('support')).toBe(true);
    expect(isStaff('admin')).toBe(true);
    expect(isStaff('employee')).toBe(false);
  });

  describe('canAssign', () => {
    it('lets any agent take an unassigned ticket', () => {
      expect(canAssign(make({ assignedAgent: null, status: 'created' }), arjun).allowed).toBe(true);
    });

    it('lets the current assignee reassign', () => {
      expect(canAssign(make(), priya).allowed).toBe(true);
    });

    it('stops a colleague from taking over, and names the owner', () => {
      const result = canAssign(make(), arjun);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('assigned to Priya Nair');
    });

    it('lets an admin reassign anything open', () => {
      expect(canAssign(make(), admin).allowed).toBe(true);
    });

    it('refuses employees and finished tickets', () => {
      expect(canAssign(make(), employee).reason).toContain('Only IT Support');
      expect(canAssign(make({ status: 'resolved' }), priya).reason).toContain('cannot be reassigned');
    });
  });

  describe('canChangeStatus', () => {
    it('lets the assignee change status', () => {
      expect(canChangeStatus(make(), priya).allowed).toBe(true);
    });

    it('requires an assignee first', () => {
      expect(canChangeStatus(make({ assignedAgent: null, status: 'created' }), priya).reason).toContain('Assign this ticket');
    });

    it('refuses other agents but not admins', () => {
      expect(canChangeStatus(make(), arjun).reason).toContain('Only Priya Nair');
      expect(canChangeStatus(make(), admin).allowed).toBe(true);
    });

    it('refuses closed tickets and employees', () => {
      expect(canChangeStatus(make({ status: 'closed' }), priya).allowed).toBe(false);
      expect(canChangeStatus(make(), employee).allowed).toBe(false);
    });
  });

  it('follows the lifecycle', () => {
    expect(allowedNextStatuses(make({ status: 'assigned' }))).toEqual(['in-progress', 'on-hold']);
    expect(allowedNextStatuses(make({ status: 'in-progress' }))).toEqual(['on-hold', 'resolved']);
    expect(allowedNextStatuses(make({ status: 'resolved' }))).toEqual(['closed']);
    expect(allowedNextStatuses(make({ status: 'closed' }))).toEqual([]);
  });

  it('asks for a note only when going on hold or resolving', () => {
    expect(noteRequiredFor('on-hold')).toBe(true);
    expect(noteRequiredFor('resolved')).toBe(true);
    expect(noteRequiredFor('in-progress')).toBe(false);
  });
});