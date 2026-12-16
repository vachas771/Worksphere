import { TicketCategory } from '../models/ticket.model';

export const MOCK_TICKET_CATEGORIES: TicketCategory[] = [
  { id: 1, name: 'Hardware', icon: 'bi-laptop', team: 'it', department: 'Information Technology' },
  { id: 2, name: 'Email and Outlook', icon: 'bi-envelope', team: 'it', department: 'Information Technology' },
  { id: 3, name: 'VPN and Network', icon: 'bi-wifi', team: 'it', department: 'Information Technology' },
  { id: 4, name: 'Software Installation', icon: 'bi-download', team: 'it', department: 'Information Technology' },
  { id: 5, name: 'Printers', icon: 'bi-printer', team: 'it', department: 'Information Technology' },
  { id: 6, name: 'Access and Permissions', icon: 'bi-key', team: 'it', department: 'Information Technology' },
  { id: 7, name: 'Employee ID Card', icon: 'bi-person-badge', team: 'hr', department: 'Human Resources', requiresApproval: true },
  { id: 8, name: 'Office Maintenance', icon: 'bi-tools', team: 'hr', department: 'Administration' },
  { id: 9, name: 'Furniture', icon: 'bi-box-seam', team: 'hr', department: 'Administration', requiresApproval: true },
  { id: 10, name: 'Electricity and AC', icon: 'bi-lightning-charge', team: 'hr', department: 'Administration' },
];