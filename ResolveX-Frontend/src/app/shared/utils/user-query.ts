import { UserQuery, UserSortField } from '../../models/admin.model';
import { Page } from '../../models/ticket-query.model';
import { isUserActive, User, USER_ROLES } from '../../models/user.model';

function compareUsers(a: User, b: User, field: UserSortField): number {
  switch (field) {
    case 'fullName':
      return a.fullName.localeCompare(b.fullName);
    case 'role': // by seniority (the order of USER_ROLES), not alphabetically
      return USER_ROLES.indexOf(a.role) - USER_ROLES.indexOf(b.role);
    case 'department':
      return a.department.localeCompare(b.department);
    case 'status': // active first when ascending
      return Number(!isUserActive(a)) - Number(!isUserActive(b));
  }
}

// PURE: filter, sort, then slice one page. Never changes its input.
export function applyUserQuery(users: User[], query: UserQuery): Page<User> {
  const needle = query.search.trim().toLowerCase();

  const matches = users.filter((user) => {
    if (query.role !== 'all' && user.role !== query.role) return false;
    if (query.status === 'active' && !isUserActive(user)) return false;
    if (query.status === 'inactive' && isUserActive(user)) return false;
    if (!needle) return true;
    return [user.fullName, user.email, user.department].some((text) => text.toLowerCase().includes(needle));
  });

  const direction = query.sortDirection === 'asc' ? 1 : -1;
  // `||` falls to the name when two users tie, so the order is always stable.
  matches.sort((a, b) => direction * compareUsers(a, b, query.sortField) || a.fullName.localeCompare(b.fullName));

  const total = matches.length;
  const pageSize = Math.max(1, query.pageSize);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, query.page), totalPages);

  return { items: matches.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, totalPages };
}