import { TicketHistoryEntry } from '../models/ticket-activity.model';
import { Ticket } from '../models/ticket.model';

const minutesAgo = (m: number): string => new Date(Date.now() - m * 60 * 1000).toISOString();
const hoursAgo = (h: number): string => minutesAgo(h * 60);

const IT = 'Information Technology';
const PRIYA = 'Priya Nair';
const ARJUN = 'Arjun Kapoor';

// More IT tickets from OTHER requesters, so the support pages have a
// realistic mix: unassigned, at risk, critical, on hold and resolved.
// Ids stay below 1046, so the next ticket you create is still TKT-1047.
// Tickets 1037 and 1036 have no requesterName on purpose: the name is looked
// up from the user directory instead.
export const MOCK_SUPPORT_TICKETS: Ticket[] = [
  { id: 'TKT-1043', title: 'VPN down for the whole Sales team', description: 'Nobody in Sales can connect to the VPN since this morning.', categoryId: 3, department: IT, priority: 'critical', status: 'pending-assignment', requesterId: 11, requesterName: 'Kavya Iyer', assignedAgent: null, createdAt: minutesAgo(40), updatedAt: minutesAgo(35) },
  { id: 'TKT-1041', title: 'Cannot log in to the payroll system', description: 'Payroll closes today and I get "access denied" after the password screen.', categoryId: 6, department: IT, priority: 'critical', status: 'created', requesterId: 12, requesterName: 'Vikram Rao', assignedAgent: null, createdAt: minutesAgo(192), updatedAt: minutesAgo(192) },
  { id: 'TKT-1039', title: 'Outlook crashes when opening attachments', description: 'Outlook closes without an error every time I open a PDF attachment.', categoryId: 2, department: IT, priority: 'high', status: 'created', requesterId: 13, requesterName: 'Ananya Das', assignedAgent: null, createdAt: minutesAgo(390), updatedAt: minutesAgo(390) },
  { id: 'TKT-1037', title: 'Request for a second monitor', description: 'I would like a second monitor for the reconciliation work.', categoryId: 1, department: IT, priority: 'medium', status: 'pending-assignment', requesterId: 3, assignedAgent: null, createdAt: hoursAgo(5), updatedAt: hoursAgo(5) },
  { id: 'TKT-1036', title: 'New joiner laptop setup', description: 'Laptop and accounts needed for a new joiner starting Monday.', categoryId: 1, department: IT, priority: 'high', status: 'in-progress', requesterId: 4, assignedAgent: ARJUN, createdAt: hoursAgo(3), updatedAt: minutesAgo(40) },
  { id: 'TKT-1034', title: 'Teams meeting audio echo', description: 'Everyone hears an echo when I speak in Teams calls.', categoryId: 3, department: IT, priority: 'medium', status: 'assigned', requesterId: 11, requesterName: 'Kavya Iyer', assignedAgent: PRIYA, createdAt: hoursAgo(20), updatedAt: hoursAgo(2) },
  { id: 'TKT-1033', title: 'Install Python and VS Code', description: 'Need Python and VS Code for the reporting automation project.', categoryId: 4, department: IT, priority: 'low', status: 'on-hold', requesterId: 12, requesterName: 'Vikram Rao', assignedAgent: PRIYA, createdAt: hoursAgo(60), updatedAt: hoursAgo(8) },
  { id: 'TKT-1032', title: 'Shared mailbox access for the audit team', description: 'Please give the audit team access to the shared audit mailbox.', categoryId: 6, department: IT, priority: 'medium', status: 'resolved', requesterId: 13, requesterName: 'Ananya Das', assignedAgent: ARJUN, createdAt: hoursAgo(30), updatedAt: hoursAgo(10) },
  { id: 'TKT-1030', title: 'Email not delivering to external clients', description: 'Messages to client domains bounce with a 550 error.', categoryId: 2, department: IT, priority: 'critical', status: 'in-progress', requesterId: 4, assignedAgent: PRIYA, createdAt: minutesAgo(30), updatedAt: minutesAgo(10) },
];

// A tiny audit trail for each: created, plus assigned when someone owns it.
// flatMap = map + flatten, so each ticket can produce one OR two entries.
export const MOCK_SUPPORT_HISTORY: TicketHistoryEntry[] = MOCK_SUPPORT_TICKETS.flatMap((t, i) => {
  const created: TicketHistoryEntry = {
    id: 100 + i * 2, ticketId: t.id, action: 'created', actor: t.requesterName ?? 'Requester', at: t.createdAt, toStatus: 'created',
  };
  if (!t.assignedAgent) return [created];

  const assigned: TicketHistoryEntry = {
    id: 101 + i * 2, ticketId: t.id, action: 'assigned', actor: t.assignedAgent,
    at: new Date(new Date(t.createdAt).getTime() + 5 * 60 * 1000).toISOString(),
    toStatus: 'assigned', note: `Picked up by ${t.assignedAgent}.`,
  };
  return [created, assigned];
});