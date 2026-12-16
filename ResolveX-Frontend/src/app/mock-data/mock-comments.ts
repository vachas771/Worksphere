import { TicketComment } from '../models/ticket-activity.model';

const minutesAgo = (m: number): string => new Date(Date.now() - m * 60 * 1000).toISOString();
const hoursAgo = (h: number): string => minutesAgo(h * 60);

// Author 1 = Aarav (employee), author 2 = Priya (IT Support).
export const MOCK_COMMENTS: TicketComment[] = [
  { id: 1, ticketId: 'TKT-1042', authorId: 1, authorName: 'Aarav Sharma', authorRole: 'employee', message: 'It also gets very hot and the fan is loud, even when I only have Outlook open.', internal: false, createdAt: hoursAgo(4.5) },
  { id: 2, ticketId: 'TKT-1042', authorId: 2, authorName: 'Priya Nair', authorRole: 'support', message: 'Disk is at 97% and SMART shows reallocated sectors. Likely a failing SSD, so raise a hardware replacement if the cleanup does not help.', internal: true, createdAt: minutesAgo(20) },
  { id: 3, ticketId: 'TKT-1042', authorId: 2, authorName: 'Priya Nair', authorRole: 'support', message: 'I have booked a remote session for this afternoon. Please keep the laptop plugged in and connected to the network.', internal: false, createdAt: minutesAgo(12) },
  { id: 4, ticketId: 'TKT-1038', authorId: 2, authorName: 'Priya Nair', authorRole: 'support', message: 'Could you tell me which VPN client version you are using?', internal: false, createdAt: hoursAgo(25) },
  { id: 5, ticketId: 'TKT-1038', authorId: 1, authorName: 'Aarav Sharma', authorRole: 'employee', message: 'It is version 5.2.1 on Windows 11.', internal: false, createdAt: hoursAgo(24) },
  { id: 6, ticketId: 'TKT-1031', authorId: 2, authorName: 'Priya Nair', authorRole: 'support', message: 'I cleared the cached credentials and re-synced your mailbox. Please restart Outlook and let me know if the password prompt comes back.', internal: false, createdAt: hoursAgo(26) },
  { id: 7, ticketId: 'TKT-1003', authorId: 1, authorName: 'Aarav Sharma', authorRole: 'employee', message: 'The Wi-Fi dropped again on Monday during a client call.', internal: false, createdAt: hoursAgo(150) },
];