import { Ticket } from '../../models/ticket.model';
import { describeSla, formatHours, slaFor } from './sla';

const T0 = Date.parse('2026-01-01T00:00:00.000Z');
const HOUR = 3_600_000;

// A HIGH ticket: the target is 8 hours.
const make = (overrides: Partial<Ticket> = {}): Ticket => ({
  id: 'TKT-1', title: 'T', description: 'D', categoryId: 1, department: 'IT', priority: 'high',
  status: 'in-progress', requesterId: 1, assignedAgent: 'Priya Nair',
  createdAt: new Date(T0).toISOString(), updatedAt: new Date(T0).toISOString(), ...overrides,
});

describe('slaFor', () => {
  it('is ok early on and reports the numbers', () => {
    const sla = slaFor(make(), T0 + 2 * HOUR);
    expect(sla.state).toBe('ok');
    expect(sla.targetHours).toBe(8);
    expect(sla.remainingHours).toBe(6);
    expect(sla.percentUsed).toBe(25);
    expect(sla.dueAt).toBe(new Date(T0 + 8 * HOUR).toISOString());
  });

  it('turns at-risk at exactly 75% and not before', () => {
    expect(slaFor(make(), T0 + 5.9 * HOUR).state).toBe('ok');
    expect(slaFor(make(), T0 + 6 * HOUR).state).toBe('at-risk');
  });

  it('is breached at 100% and the percentage is capped', () => {
    expect(slaFor(make(), T0 + 8 * HOUR).state).toBe('breached');
    const late = slaFor(make(), T0 + 9 * HOUR);
    expect(late.percentUsed).toBe(100);
    expect(late.remainingHours).toBe(-1);
  });

  it('pauses while a ticket is on hold, even long after the deadline', () => {
    expect(slaFor(make({ status: 'on-hold' }), T0 + 50 * HOUR).state).toBe('paused');
  });

  it('judges a finished ticket by when it was resolved, not by now', () => {
    const resolvedInTime = make({ status: 'resolved', updatedAt: new Date(T0 + 7 * HOUR).toISOString() });
    const resolvedLate = make({ status: 'closed', updatedAt: new Date(T0 + 9 * HOUR).toISOString() });
    expect(slaFor(resolvedInTime, T0 + 100 * HOUR).state).toBe('met');
    expect(slaFor(resolvedLate, T0 + 100 * HOUR).state).toBe('missed');
  });

  it('uses a different target for each priority', () => {
    expect(slaFor(make({ priority: 'critical' }), T0).targetHours).toBe(4);
    expect(slaFor(make({ priority: 'low' }), T0).targetHours).toBe(72);
  });
});

describe('formatHours', () => {
  it('formats minutes, hours and days', () => {
    expect(formatHours(0.5)).toBe('30m');
    expect(formatHours(2.25)).toBe('2h 15m');
    expect(formatHours(3)).toBe('3h');
    expect(formatHours(50)).toBe('2d 2h');
    expect(formatHours(72)).toBe('3d');
  });

  it('never shows a negative duration', () => {
    expect(formatHours(-4)).toBe('0m');
  });
});

describe('describeSla', () => {
  it('spells out every state in words', () => {
    expect(describeSla(slaFor(make(), T0 + 2 * HOUR))).toBe('Due in 6h');
    expect(describeSla(slaFor(make(), T0 + 6.5 * HOUR))).toBe('Due in 1h 30m');
    expect(describeSla(slaFor(make(), T0 + 9 * HOUR))).toBe('Overdue 1h');
    expect(describeSla(slaFor(make({ status: 'on-hold' }), T0 + 9 * HOUR))).toBe('Paused (on hold)');
    expect(describeSla(slaFor(make({ status: 'resolved', updatedAt: new Date(T0 + 7 * HOUR).toISOString() })))).toBe('Met');
    expect(describeSla(slaFor(make({ status: 'resolved', updatedAt: new Date(T0 + 9 * HOUR).toISOString() })))).toBe('Missed by 1h');
  });
});