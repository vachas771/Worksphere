import { User } from '../models/user.model';

// Demo accounts: one login per role (the first four), plus colleagues.
// The ids match the agent and requester ids used in the mock tickets.
// There are no passwords here on purpose.
export const MOCK_USERS: User[] = [
  { id: 1, fullName: 'Aarav Sharma', email: 'employee@resolvex.dev', role: 'employee', departmentId: 3, department: 'Finance' },
  { id: 2, fullName: 'Priya Nair', email: 'support@resolvex.dev', role: 'support', departmentId: 1, department: 'Information Technology' },
  { id: 3, fullName: 'Rohan Mehta', email: 'hr@resolvex.dev', role: 'hr', departmentId: 2, department: 'Human Resources' },
  { id: 4, fullName: 'Neha Verma', email: 'admin@resolvex.dev', role: 'admin', departmentId: 7, department: 'Administration' },

  { id: 5, fullName: 'Arjun Kapoor', email: 'arjun@resolvex.dev', role: 'support', departmentId: 1, department: 'Information Technology' },
  { id: 6, fullName: 'Meera Joshi', email: 'meera@resolvex.dev', role: 'support', departmentId: 1, department: 'Information Technology' },
  { id: 7, fullName: 'Sunita Rao', email: 'sunita@resolvex.dev', role: 'hr', departmentId: 2, department: 'Human Resources' },
  { id: 8, fullName: 'Imran Qureshi', email: 'imran@resolvex.dev', role: 'hr', departmentId: 7, department: 'Administration' },
  { id: 11, fullName: 'Kavya Iyer', email: 'kavya@resolvex.dev', role: 'employee', departmentId: 4, department: 'Sales' },
  { id: 12, fullName: 'Vikram Rao', email: 'vikram@resolvex.dev', role: 'employee', departmentId: 5, department: 'Operations' },
  { id: 13, fullName: 'Ananya Das', email: 'ananya@resolvex.dev', role: 'employee', departmentId: 6, department: 'Marketing' },
];