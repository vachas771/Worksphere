import { Ticket } from '../models/ticket.model';

const minutesAgo = (m: number): string => new Date(Date.now() - m * 60 * 1000).toISOString();
const hoursAgo = (h: number): string => minutesAgo(h * 60);

const IT = 'Information Technology';
const HR = 'Human Resources';

// Requester 1 is the demo employee (Aarav Sharma): 10 tickets, so the stats
// are 10 total, 4 open, 3 in progress, 3 resolved. Tickets 1042, 1038, 1031
// and 1027 match the mock notifications from Phase 4.
export const MOCK_TICKETS: Ticket[] = [
  { id: 'TKT-1046', title: 'Monitor flickering at my desk', description: 'The external monitor flickers every few minutes.', categoryId: 1, department: IT, priority: 'low', status: 'created', requesterId: 1, assignedAgent: null, createdAt: minutesAgo(8), updatedAt: minutesAgo(8) },
  { id: 'TKT-1045', title: 'Printer not printing on 3rd floor', description: 'Jobs stay in the queue and never print.', categoryId: 5, department: IT, priority: 'medium', status: 'pending-assignment', requesterId: 1, assignedAgent: null, createdAt: hoursAgo(3), updatedAt: hoursAgo(3) },
  { id: 'TKT-1042', title: 'Laptop running slowly', description: 'Takes 10 minutes to start and freezes in Excel.', categoryId: 1, department: IT, priority: 'high', status: 'assigned', requesterId: 1, assignedAgent: 'Priya Nair', createdAt: hoursAgo(5), updatedAt: minutesAgo(12) },
  { id: 'TKT-1038', title: 'VPN not connecting from home', description: 'VPN client shows a timeout error.', categoryId: 3, department: IT, priority: 'high', status: 'in-progress', requesterId: 1, assignedAgent: 'Priya Nair', createdAt: hoursAgo(30), updatedAt: minutesAgo(95) },
  { id: 'TKT-1031', title: 'Outlook login issue', description: 'Outlook keeps asking for the password.', categoryId: 2, department: IT, priority: 'medium', status: 'resolved', requesterId: 1, assignedAgent: 'Priya Nair', createdAt: hoursAgo(50), updatedAt: hoursAgo(26) },
  { id: 'TKT-1027', title: 'Install Adobe Acrobat Pro', description: 'Need Acrobat Pro to edit contract PDFs.', categoryId: 4, department: IT, priority: 'low', status: 'in-progress', requesterId: 1, assignedAgent: 'Priya Nair', createdAt: hoursAgo(120), updatedAt: hoursAgo(80) },
  { id: 'TKT-1019', title: 'Employee ID card replacement', description: 'My ID card was lost and needs replacing.', categoryId: 7, department: HR, priority: 'medium', status: 'on-hold', requesterId: 1, assignedAgent: 'Rohan Mehta', createdAt: hoursAgo(200), updatedAt: hoursAgo(100) },
  { id: 'TKT-1012', title: 'Access to shared finance drive', description: 'Need read access to the Finance shared folder.', categoryId: 6, department: IT, priority: 'low', status: 'closed', requesterId: 1, assignedAgent: 'Priya Nair', createdAt: hoursAgo(400), updatedAt: hoursAgo(300) },
  { id: 'TKT-1008', title: 'Broken desk chair', description: 'The chair height lever no longer works.', categoryId: 9, department: 'Administration', priority: 'low', status: 'closed', requesterId: 1, assignedAgent: 'Rohan Mehta', createdAt: hoursAgo(600), updatedAt: hoursAgo(500) },
  { id: 'TKT-1003', title: 'Wi-Fi drops in meeting room', description: 'Wi-Fi disconnects during video calls.', categoryId: 3, department: IT, priority: 'medium', status: 'reopened', requesterId: 1, assignedAgent: 'Priya Nair', createdAt: hoursAgo(900), updatedAt: hoursAgo(150) },

  // Tickets raised by other users: they must NOT appear on Aarav's dashboard.
  { id: 'TKT-1044', title: 'Server access request', description: 'Need access to the build server.', categoryId: 6, department: IT, priority: 'medium', status: 'assigned', requesterId: 2, assignedAgent: 'Priya Nair', createdAt: hoursAgo(6), updatedAt: hoursAgo(2) },
  { id: 'TKT-1040', title: 'Office AC too cold', description: 'The AC near desk 14 is set too low.', categoryId: 10, department: 'Administration', priority: 'low', status: 'created', requesterId: 3, assignedAgent: null, createdAt: hoursAgo(9), updatedAt: hoursAgo(9) },
  { id: 'TKT-1035', title: 'Update department email group', description: 'Add two new joiners to the group.', categoryId: 2, department: IT, priority: 'medium', status: 'resolved', requesterId: 4, assignedAgent: 'Priya Nair', createdAt: hoursAgo(40), updatedAt: hoursAgo(20) },
];