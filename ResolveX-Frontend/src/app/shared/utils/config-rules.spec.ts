import {
  canDeactivateCategory, canDeactivateDepartment, canManageConfig, canRequireApproval,
} from './config-rules';

describe('config rules', () => {
  it('only administrators change configuration', () => {
    expect(canManageConfig({ role: 'admin' }).allowed).toBe(true);
    expect(canManageConfig({ role: 'hr' }).reason).toContain('Only administrators');
  });

  it('allows deactivating a department nobody uses', () => {
    expect(canDeactivateDepartment(0, 0).allowed).toBe(true);
  });

  it('explains exactly what still uses a department', () => {
    expect(canDeactivateDepartment(3, 0).reason).toBe('This department still has 3 active users. Move or deactivate them first.');
    expect(canDeactivateDepartment(1, 1).reason).toBe('This department still has 1 active user and 1 active category. Move or deactivate them first.');
    expect(canDeactivateDepartment(0, 6).reason).toContain('6 active categories');
  });

  it('keeps one active category per team', () => {
    expect(canDeactivateCategory(1).reason).toContain('at least one active category');
    expect(canDeactivateCategory(2).allowed).toBe(true);
  });

  it('only HR categories can require approval', () => {
    expect(canRequireApproval('hr')).toBe(true);
    expect(canRequireApproval('it')).toBe(false);
  });
});