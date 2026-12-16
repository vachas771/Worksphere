// The four frontend roles from your spec.
export type UserRole = 'employee' | 'support' | 'hr' | 'admin';
export const USER_ROLES: UserRole[] = ['employee', 'support', 'hr', 'admin'];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  employee: 'Employee',
  support: 'IT Support',
  hr: 'HR / Administration',
  admin: 'Super Admin',
};

// Where each role lands after login. All point to the temporary
// /welcome page for now; Phase 4 replaces these with real dashboards.
// Where each role lands after login.
export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  employee: '/employee/dashboard',
  support: '/support/dashboard',
  hr: '/hr/dashboard',
  admin: '/admin/dashboard',
};

export interface Department {
  id: number;
  name: string;
  active?: boolean; // false = deactivated. A missing value means active
  notificationEmails?: string[]; // shared mailboxes for this department
}

export const isDepartmentActive = (department: Pick<Department, 'active'>): boolean => department.active !== false;

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  departmentId: number;
  department: string;
  active?: boolean; // false = deactivated. A missing value means active, so old data stays valid
}

// Request/response shapes. They mirror what the ASP.NET Core API will use,
// so switching to the real backend later needs no component changes.
export interface LoginRequest {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  departmentId: number;
}

export interface AuthSession {
  user: User;
  token: string; // the JWT, once the real backend exists
}
export const isUserActive = (user: Pick<User, 'active'>): boolean => user.active !== false;