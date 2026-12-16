import { Ticket } from '../../models/ticket.model';
import { allowedNextStatusesHr, canAssignHr, canChangeStatusHr, canDecideApproval, isApprovalPending } from './hr-rules';
import { Actor } from './staff-rules';

const make = (overrides: Partial<Ticket> = {}): Ticket => ({
  id: 'TKT-1', title: 'T', description: 'D', categoryId: 9, department: 'Administration', priority: 'low',
  status: 'assigned', requesterId: 1, assignedAgent: 'Rohan Mehta',
  createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...overrides,
});

const rohan: Actor = { fullName: 'Rohan Mehta', role: 'hr' };
const sunita: Actor = { fullName: 'Sunita Rao', role: 'hr' };
const admin: Actor = { fullName: 'Neha Verma', role: 'admin' };
const support: Actor = { fullName: 'Priya Nair', role: 'support' };

describe('HR rules', () => {
  it('detects a pending approval', () => {
    expect(isApprovalPending(make({ approval: { state: 'pending' } }))).toBe(true);
    expect(isApprovalPending(make({ approval: { state: 'approved' } }))).toBe(false);
    expect(isApprovalPending(make())).toBe(false);
  });

  describe('canAssignHr', () => {
    it('lets HR take an unassigned request and the owner reassign', () => {
      expect(canAssignHr(make({ assignedAgent: null, status: 'created' }), sunita).allowed).toBe(true);
      expect(canAssignHr(make(), rohan).allowed).toBe(true);
    });

    it('stops a colleague, names the owner, but lets an admin through', () => {
      expect(canAssignHr(make(), sunita).reason).toContain('assigned to Rohan Mehta');
      expect(canAssignHr(make(), admin).allowed).toBe(true);
    });

    it('refuses IT Support and finished requests', () => {
      expect(canAssignHr(make(), support).reason).toContain('Only HR');
      expect(canAssignHr(make({ status: 'resolved' }), rohan).reason).toContain('cannot be reassigned');
    });
  });

  describe('canChangeStatusHr', () => {
    it('lets the owner change status', () => {
      expect(canChangeStatusHr(make(), rohan).allowed).toBe(true);
    });

    it('requires an assignee, and refuses colleagues and closed requests', () => {
      expect(canChangeStatusHr(make({ assignedAgent: null, status: 'created' }), rohan).reason).toContain('Assign this request');
      expect(canChangeStatusHr(make(), sunita).reason).toContain('Only Rohan Mehta');
      expect(canChangeStatusHr(make({ status: 'closed' }), rohan).allowed).toBe(false);
      expect(canChangeStatusHr(make(), admin).allowed).toBe(true);
    });
  });

  it('holds back In Progress and Resolved while approval is pending', () => {
    expect(allowedNextStatusesHr(make({ status: 'assigned' }))).toEqual(['in-progress', 'on-hold']);
    expect(allowedNextStatusesHr(make({ status: 'assigned', approval: { state: 'pending' } }))).toEqual(['on-hold']);
    expect(allowedNextStatusesHr(make({ status: 'on-hold', approval: { state: 'pending' } }))).toEqual([]);
    expect(allowedNextStatusesHr(make({ status: 'on-hold', approval: { state: 'approved' } }))).toEqual(['in-progress', 'resolved']);
  });

  describe('canDecideApproval', () => {
    const pending = make({ approval: { state: 'pending' } });

    it('lets HR and admins decide a pending approval', () => {
      expect(canDecideApproval(pending, rohan).allowed).toBe(true);
      expect(canDecideApproval(pending, admin).allowed).toBe(true);
    });

    it('refuses other roles, requests without approval, and repeat decisions', () => {
      expect(canDecideApproval(pending, support).reason).toContain('Only HR');
      expect(canDecideApproval(make(), rohan).reason).toContain('does not need approval');
      expect(canDecideApproval(make({ approval: { state: 'approved' } }), rohan).reason).toContain('already approved');
    });
  });
});