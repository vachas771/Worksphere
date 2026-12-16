import { isAuthSession } from './api-guards';

const good = {
  token: 'jwt',
  user: { id: 1, fullName: 'Aarav Sharma', email: 'a@b.co', role: 'employee', departmentId: 3, department: 'Finance' },
};

describe('isAuthSession', () => {
  it('accepts a complete session', () => {
    expect(isAuthSession(good)).toBe(true);
  });

  it('rejects things that are not objects', () => {
    [null, undefined, 'x', 5, []].forEach((value) => expect(isAuthSession(value)).toBe(false));
  });

  it('rejects a missing or empty token', () => {
    expect(isAuthSession({ ...good, token: '' })).toBe(false);
    expect(isAuthSession({ user: good.user })).toBe(false);
  });

  it('rejects an unknown role, so the server cannot invent one', () => {
    expect(isAuthSession({ ...good, user: { ...good.user, role: 'root' } })).toBe(false);
  });

  it('rejects wrongly typed user fields', () => {
    expect(isAuthSession({ ...good, user: { ...good.user, id: '1' } })).toBe(false);
    expect(isAuthSession({ ...good, user: null })).toBe(false);
  });
});