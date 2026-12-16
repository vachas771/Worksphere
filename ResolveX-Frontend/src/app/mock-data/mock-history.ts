import { TicketHistoryEntry } from '../models/ticket-activity.model';

const minutesAgo = (m: number): string => new Date(Date.now() - m * 60 * 1000).toISOString();
const hoursAgo = (h: number): string => minutesAgo(h * 60);

const ME = 'Aarav Sharma';
const PRIYA = 'Priya Nair';
const ROHAN = 'Rohan Mehta';

export const MOCK_HISTORY: TicketHistoryEntry[] = [
  { id: 1, ticketId: 'TKT-1046', action: 'created', actor: ME, at: minutesAgo(8), toStatus: 'created' },

  { id: 2, ticketId: 'TKT-1045', action: 'created', actor: ME, at: hoursAgo(3), toStatus: 'created' },
  { id: 3, ticketId: 'TKT-1045', action: 'status-changed', actor: 'System', at: minutesAgo(175), fromStatus: 'created', toStatus: 'pending-assignment', note: 'Routed to the IT queue.' },

  { id: 4, ticketId: 'TKT-1042', action: 'created', actor: ME, at: hoursAgo(5), toStatus: 'created' },
  { id: 5, ticketId: 'TKT-1042', action: 'assigned', actor: PRIYA, at: minutesAgo(12), toStatus: 'assigned', note: 'Picked up by Priya Nair.' },

  { id: 6, ticketId: 'TKT-1038', action: 'created', actor: ME, at: hoursAgo(30), toStatus: 'created' },
  { id: 7, ticketId: 'TKT-1038', action: 'assigned', actor: PRIYA, at: hoursAgo(29), toStatus: 'assigned', note: 'Picked up by Priya Nair.' },
  { id: 8, ticketId: 'TKT-1038', action: 'status-changed', actor: PRIYA, at: minutesAgo(95), fromStatus: 'assigned', toStatus: 'in-progress', note: 'Reproduced the timeout and checking the VPN gateway logs.' },

  { id: 9, ticketId: 'TKT-1031', action: 'created', actor: ME, at: hoursAgo(50), toStatus: 'created' },
  { id: 10, ticketId: 'TKT-1031', action: 'assigned', actor: PRIYA, at: hoursAgo(48), toStatus: 'assigned', note: 'Picked up by Priya Nair.' },
  { id: 11, ticketId: 'TKT-1031', action: 'status-changed', actor: PRIYA, at: hoursAgo(40), fromStatus: 'assigned', toStatus: 'in-progress' },
  { id: 12, ticketId: 'TKT-1031', action: 'status-changed', actor: PRIYA, at: hoursAgo(26), fromStatus: 'in-progress', toStatus: 'resolved', note: 'Cleared cached credentials and re-synced the mailbox.' },

  { id: 13, ticketId: 'TKT-1027', action: 'created', actor: ME, at: hoursAgo(120), toStatus: 'created' },
  { id: 14, ticketId: 'TKT-1027', action: 'assigned', actor: PRIYA, at: hoursAgo(110), toStatus: 'assigned', note: 'Picked up by Priya Nair.' },
  { id: 15, ticketId: 'TKT-1027', action: 'status-changed', actor: PRIYA, at: hoursAgo(80), fromStatus: 'assigned', toStatus: 'in-progress', note: 'Licence approved by the manager. Installation scheduled.' },

  { id: 16, ticketId: 'TKT-1019', action: 'created', actor: ME, at: hoursAgo(200), toStatus: 'created' },
  { id: 17, ticketId: 'TKT-1019', action: 'assigned', actor: ROHAN, at: hoursAgo(190), toStatus: 'assigned', note: 'Picked up by Rohan Mehta.' },
  { id: 18, ticketId: 'TKT-1019', action: 'status-changed', actor: ROHAN, at: hoursAgo(100), fromStatus: 'assigned', toStatus: 'on-hold', note: 'Waiting for a passport-size photo from the employee.' },

  { id: 19, ticketId: 'TKT-1012', action: 'created', actor: ME, at: hoursAgo(400), toStatus: 'created' },
  { id: 20, ticketId: 'TKT-1012', action: 'status-changed', actor: PRIYA, at: hoursAgo(320), fromStatus: 'assigned', toStatus: 'resolved', note: 'Access granted to the Finance shared drive.' },
  { id: 21, ticketId: 'TKT-1012', action: 'status-changed', actor: 'System', at: hoursAgo(300), fromStatus: 'resolved', toStatus: 'closed', note: 'Closed automatically after 5 days without a reply.' },

  { id: 22, ticketId: 'TKT-1008', action: 'created', actor: ME, at: hoursAgo(600), toStatus: 'created' },
  { id: 23, ticketId: 'TKT-1008', action: 'status-changed', actor: ROHAN, at: hoursAgo(510), fromStatus: 'assigned', toStatus: 'resolved', note: 'Chair replaced.' },
  { id: 24, ticketId: 'TKT-1008', action: 'status-changed', actor: 'System', at: hoursAgo(500), fromStatus: 'resolved', toStatus: 'closed' },

  { id: 25, ticketId: 'TKT-1003', action: 'created', actor: ME, at: hoursAgo(900), toStatus: 'created' },
  { id: 26, ticketId: 'TKT-1003', action: 'assigned', actor: PRIYA, at: hoursAgo(890), toStatus: 'assigned', note: 'Picked up by Priya Nair.' },
  { id: 27, ticketId: 'TKT-1003', action: 'status-changed', actor: PRIYA, at: hoursAgo(300), fromStatus: 'assigned', toStatus: 'resolved', note: 'Updated the access point firmware.' },
  { id: 28, ticketId: 'TKT-1003', action: 'reopened', actor: ME, at: hoursAgo(150), fromStatus: 'resolved', toStatus: 'reopened', note: 'The Wi-Fi dropped again on Monday during a client call.' },
];