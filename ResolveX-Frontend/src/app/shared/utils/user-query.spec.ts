import { MOCK_USERS } from '../../mock-data/mock-users';
import { DEFAULT_USER_QUERY, UserQuery } from '../../models/admin.model';
import { applyUserQuery } from './user-query';

describe('applyUserQuery', () => {
  const run = (change: Partial<UserQuery> = {}, users = MOCK_USERS) =>
    applyUserQuery(users, { ...DEFAULT_USER_QUERY, pageSize: 50, ...change });
  const names = (change: Partial<UserQuery> = {}, users = MOCK_USERS) => run(change, users).items.map((u) => u.fullName);

  it('sorts by name by default and pages the result', () => {
    const page = applyUserQuery(MOCK_USERS, DEFAULT_USER_QUERY);
    expect(page.items.map((u) => u.fullName)).toEqual([
      'Aarav Sharma', 'Ananya Das', 'Arjun Kapoor', 'Imran Qureshi', 'Kavya Iyer',
    ]);
    expect(page.total).toBe(11);
    expect(page.totalPages).toBe(3);
  });

  it('filters by role', () => {
    expect(names({ role: 'support' })).toEqual(['Arjun Kapoor', 'Meera Joshi', 'Priya Nair']);
  });

  it('searches name, email and department, ignoring case', () => {
    expect(names({ search: 'RAO' })).toEqual(['Sunita Rao', 'Vikram Rao']);
    expect(names({ search: 'sales' })).toEqual(['Kavya Iyer']);
    expect(names({ search: 'arjun@' })).toEqual(['Arjun Kapoor']);
  });

  it('filters by active status (a missing flag counts as active)', () => {
    const users = MOCK_USERS.map((u) => (u.id === 11 ? { ...u, active: false } : u));
    expect(run({ status: 'inactive' }, users).total).toBe(1);
    expect(run({ status: 'active' }, users).total).toBe(10);
  });

  it('sorts roles by seniority, with ties broken by name', () => {
    expect(names({ sortField: 'role', sortDirection: 'desc' }).slice(0, 4)).toEqual([
      'Neha Verma', 'Imran Qureshi', 'Rohan Mehta', 'Sunita Rao',
    ]);
  });

  it('clamps an out-of-range page', () => {
    expect(applyUserQuery(MOCK_USERS, { ...DEFAULT_USER_QUERY, page: 99 }).page).toBe(3);
  });

  it('does not change the array it was given', () => {
    const before = MOCK_USERS.map((u) => u.id);
    run({ sortField: 'department', sortDirection: 'desc' });
    expect(MOCK_USERS.map((u) => u.id)).toEqual(before);
  });
});