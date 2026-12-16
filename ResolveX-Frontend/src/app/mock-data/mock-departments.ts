import { Department } from '../models/user.model';

export const MOCK_DEPARTMENTS: Department[] = [
  { id: 1, name: 'Information Technology', notificationEmails: ['it-helpdesk@resolvex.dev'] },
  { id: 2, name: 'Human Resources', notificationEmails: ['hr-team@resolvex.dev', 'hr-escalations@resolvex.dev'] },
  { id: 3, name: 'Finance' },
  { id: 4, name: 'Sales' },
  { id: 5, name: 'Operations' },
  { id: 6, name: 'Marketing' },
  { id: 7, name: 'Administration' },
  { id: 8, name: 'Legal' },
];