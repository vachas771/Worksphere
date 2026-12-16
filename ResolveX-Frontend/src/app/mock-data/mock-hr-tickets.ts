import { TicketHistoryEntry } from '../models/ticket-activity.model';
import { Ticket } from '../models/ticket.model';

const minutesAgo = (m: number): string => new Date(Date.now() - m * 60 * 1000).toISOString();
const hoursAgo = (h: number): string => minutesAgo(h * 60);

const HR = 'Human Resources';
const ADMIN = 'Administration';
const ROHAN = 'Rohan Mehta';
const SUNITA = 'Sunita Rao';

// Nine more HR-team tickets from OTHER requesters, so the HR pages have a
// realistic mix: unassigned, waiting for approval, approved, rejected, resolved.
// Ids stay below 1046, so the next ticket you create is still TKT-1047.
// TKT-1022 has no requesterName on purpose: the name comes from the user directory.
export const MOCK_HR_TICKETS: Ticket[] = [
  { id: 'TKT-1029', title: 'ID card for a new joiner', description: 'A new team member starts on Monday and needs an employee ID card.', categoryId: 7, department: HR, priority: 'medium', status: 'created', requesterId: 11, requesterName: 'Kavya Iyer', assignedAgent: null, approval: { state: 'pending' }, createdAt: hoursAgo(2), updatedAt: hoursAgo(2) },
  { id: 'TKT-1028', title: 'Ergonomic chair for back pain', description: 'My doctor recommended an ergonomic chair. The medical note is in my HR file.', categoryId: 9, department: ADMIN, priority: 'high', status: 'pending-assignment', requesterId: 12, requesterName: 'Vikram Rao', assignedAgent: null, approval: { state: 'pending' }, createdAt: hoursAgo(7), updatedAt: hoursAgo(7) },
  { id: 'TKT-1026', title: 'Leaking tap in the second floor pantry', description: 'The pantry tap drips constantly and the floor is getting wet.', categoryId: 8, department: ADMIN, priority: 'high', status: 'assigned', requesterId: 13, requesterName: 'Ananya Das', assignedAgent: SUNITA, createdAt: hoursAgo(9), updatedAt: hoursAgo(1) },
  { id: 'TKT-1025', title: 'AC not cooling in conference room B', description: 'The room is above 30 degrees and a client meeting starts soon.', categoryId: 10, department: ADMIN, priority: 'critical', status: 'in-progress', requesterId: 11, requesterName: 'Kavya Iyer', assignedAgent: ROHAN, createdAt: hoursAgo(1), updatedAt: minutesAgo(20) },
  { id: 'TKT-1024', title: 'Standing desk for ergonomic assessment', description: 'The ergonomic assessment recommended a height-adjustable desk.', categoryId: 9, department: ADMIN, priority: 'medium', status: 'assigned', requesterId: 12, requesterName: 'Vikram Rao', assignedAgent: ROHAN, approval: { state: 'pending' }, createdAt: hoursAgo(20), updatedAt: hoursAgo(3) },
  { id: 'TKT-1023', title: 'Correct the name on my ID card', description: 'My surname is misspelled on the card after the name change.', categoryId: 7, department: HR, priority: 'low', status: 'in-progress', requesterId: 13, requesterName: 'Ananya Das', assignedAgent: SUNITA, approval: { state: 'approved', decidedBy: ROHAN, decidedAt: hoursAgo(26), note: 'Name change confirmed with the HR file.' }, createdAt: hoursAgo(30), updatedAt: hoursAgo(4) },
  { id: 'TKT-1022', title: 'Repaint the meeting room walls', description: 'The walls in meeting room 3 are scuffed and need repainting.', categoryId: 8, department: ADMIN, priority: 'low', status: 'resolved', requesterId: 4, assignedAgent: SUNITA, createdAt: hoursAgo(100), updatedAt: hoursAgo(60) },
  { id: 'TKT-1021', title: 'Replacement for a lost ID card', description: 'I lost my ID card and need a replacement.', categoryId: 7, department: HR, priority: 'medium', status: 'closed', requesterId: 11, requesterName: 'Kavya Iyer', assignedAgent: ROHAN, approval: { state: 'rejected', decidedBy: ROHAN, decidedAt: hoursAgo(40), note: 'A loss report from Security is needed first. Please raise a new request with it attached.' }, createdAt: hoursAgo(50), updatedAt: hoursAgo(40) },
  { id: 'TKT-1020', title: 'Power socket not working at desk 22', description: 'The socket under desk 22 has no power.', categoryId: 10, department: ADMIN, priority: 'medium', status: 'resolved', requesterId: 12, requesterName: 'Vikram Rao', assignedAgent: ROHAN, createdAt: hoursAgo(30), updatedAt: hoursAgo(20) },
];

// created, plus assigned, plus a decision entry where one exists.
// Ids 200+ keep clear of the earlier mock history (1-28 and 100-117).
export const MOCK_HR_HISTORY: TicketHistoryEntry[] = MOCK_HR_TICKETS.flatMap((t, i) => {
  const base = 200 + i * 3;
  const entries: TicketHistoryEntry[] = [
    { id: base, ticketId: t.id, action: 'created', actor: t.requesterName ?? 'Requester', at: t.createdAt, toStatus: 'created' },
  ];
  if (t.assignedAgent) {
    entries.push({
      id: base + 1, ticketId: t.id, action: 'assigned', actor: t.assignedAgent,
      at: new Date(new Date(t.createdAt).getTime() + 5 * 60 * 1000).toISOString(),
      toStatus: 'assigned', note: `Picked up by ${t.assignedAgent}.`,
    });
  }
  if (t.approval && t.approval.state !== 'pending') {
    entries.push({
      id: base + 2, ticketId: t.id, action: t.approval.state === 'approved' ? 'approved' : 'rejected',
      actor: t.approval.decidedBy ?? 'HR', at: t.approval.decidedAt ?? t.updatedAt, note: t.approval.note,
    });
  }
  return entries;
});