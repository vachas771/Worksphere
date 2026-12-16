import { DEFAULT_SLA_TARGETS, SlaTargets } from '../../models/settings.model';
import { SlaInfo, SlaState } from '../../models/support.model';
import { Ticket } from '../../models/ticket.model';
import { isFinished } from './ticket-rules';

// The built-in defaults. Administrators can change the live values on the Settings page.
export const SLA_TARGET_HOURS: SlaTargets = DEFAULT_SLA_TARGETS;

export const AT_RISK_RATIO = 0.75; // at risk once 75% of the time is used
const HOUR_MS = 3_600_000;

// PURE. `now` and `targets` are default parameters, so every existing call
// keeps working, and tests can pass a fixed time or custom targets.
export function slaFor(ticket: Ticket, now: number = Date.now(), targets: SlaTargets = SLA_TARGET_HOURS): SlaInfo {
  const targetHours = targets[ticket.priority];
  const created = new Date(ticket.createdAt).getTime();
  const dueAt = new Date(created + targetHours * HOUR_MS).toISOString();

  const finished = isFinished(ticket);
  const end = finished ? new Date(ticket.updatedAt).getTime() : now; // a finished ticket stops the clock
  const elapsedHours = Math.max(0, (end - created) / HOUR_MS);
  const ratio = elapsedHours / targetHours;

  let state: SlaState;
  if (finished) state = elapsedHours <= targetHours ? 'met' : 'missed';
  else if (ticket.status === 'on-hold') state = 'paused';
  else if (ratio >= 1) state = 'breached';
  else if (ratio >= AT_RISK_RATIO) state = 'at-risk';
  else state = 'ok';

  return {
    state,
    targetHours,
    elapsedHours,
    remainingHours: targetHours - elapsedHours,
    dueAt,
    percentUsed: Math.min(100, Math.round(ratio * 100)),
  };
}

// 0.5 -> "30m", 2.25 -> "2h 15m", 50 -> "2d 2h"
export function formatHours(hours: number): string {
  const totalMinutes = Math.max(0, Math.round(hours * 60));
  if (totalMinutes < 60) return `${totalMinutes}m`;

  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h < 48) return m ? `${h}h ${m}m` : `${h}h`;

  const days = Math.floor(h / 24);
  const rest = h % 24;
  return rest ? `${days}d ${rest}h` : `${days}d`;
}

// The words shown in the badge. State is always spelled out in text.
export function describeSla(sla: SlaInfo): string {
  switch (sla.state) {
    case 'ok':
    case 'at-risk':
      return `Due in ${formatHours(sla.remainingHours)}`;
    case 'breached':
      return `Overdue ${formatHours(-sla.remainingHours)}`;
    case 'paused':
      return 'Paused (on hold)';
    case 'met':
      return 'Met';
    case 'missed':
      return `Missed by ${formatHours(-sla.remainingHours)}`;
  }
}