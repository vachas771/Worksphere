import { ROLE_HOME_ROUTES, UserRole } from '../../models/user.model';

export type AppArea = 'employee' | 'support' | 'hr' | 'admin';

// THE one table. Guards, the post-login redirect and the tests all read it.
export const AREA_ROLES: Record<AppArea, UserRole[]> = {
  employee: ['employee'],
  support: ['support', 'admin'],
  hr: ['hr', 'admin'],
  admin: ['admin'],
};

export const canAccessArea = (role: UserRole, area: AppArea): boolean => AREA_ROLES[area].includes(role);

// Pages a signed-in user would never want to be sent "back" to (and that could loop).
const PUBLIC_PAGES = ['login', 'register', 'forgot-password', 'forbidden'];
const MAX_LENGTH = 2000;
const BASE = 'http://rx.invalid'; // a fake origin: only used to let the browser's URL parser do the hard work

// "/employee/tickets?x=1" -> 'employee'. Anything else -> null.
export function areaOf(url: string): AppArea | null {
  const first = url.split(/[?#]/)[0].split('/')[1] ?? '';
  return (Object.keys(AREA_ROLES) as AppArea[]).find((area) => area === first) ?? null;
}

// Returns a SAFE internal path, or null. This is the defence against "open redirect"
// attacks such as /login?returnUrl=//evil.com
export function safeReturnUrl(value: string | null | undefined): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_LENGTH) return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null; // must be a path on THIS site
  if (value.includes('\\') || /[\u0000-\u001f]/.test(value)) return null; // browsers treat "\" like "/"

  // Let the URL parser normalise it (it resolves "/employee/../admin" to "/admin")
  // and prove it still points at our own origin.
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return null;
  }
  if (url.origin !== BASE) return null;

  const first = url.pathname.split('/')[1] ?? '';
  if (PUBLIC_PAGES.includes(first)) return null;
  return url.pathname + url.search + url.hash;
}

// Where to go after signing in: back to the page they wanted, but only if it is
// safe AND their role may open it. Otherwise their own dashboard.
export function postLoginUrl(returnUrl: string | null | undefined, role: UserRole): string {
  const safe = safeReturnUrl(returnUrl);
  const area = safe ? areaOf(safe) : null;
  return safe && area && canAccessArea(role, area) ? safe : ROLE_HOME_ROUTES[role];
}