import { FormControl, FormGroup } from '@angular/forms';
import { notBlank, passwordScore, passwordsMatch, strictEmail, strongPassword } from './auth.validators';

describe('auth validators', () => {
  describe('strictEmail', () => {
    it('accepts a normal address', () => {
      expect(strictEmail(new FormControl('aarav@company.com'))).toBeNull();
    });
    it('rejects a missing domain dot', () => {
      expect(strictEmail(new FormControl('aarav@company'))).toEqual({ strictEmail: true });
    });
    it('ignores empty values (required handles those)', () => {
      expect(strictEmail(new FormControl(''))).toBeNull();
    });
  });

  describe('notBlank', () => {
    it('rejects whitespace-only text', () => {
      expect(notBlank(new FormControl('   '))).toEqual({ notBlank: true });
    });
    it('accepts real text', () => {
      expect(notBlank(new FormControl('Aarav'))).toBeNull();
    });
  });

  describe('strongPassword', () => {
    it('lists what is missing', () => {
      const errors = strongPassword(new FormControl('abc'));
      expect(errors?.['strongPassword'].missing).toContain('a number');
      expect(errors?.['strongPassword'].missing).toContain('an uppercase letter');
    });
    it('accepts a strong password', () => {
      expect(strongPassword(new FormControl('Str0ng!Pass'))).toBeNull();
    });
  });

  it('passwordScore counts satisfied rules', () => {
    expect(passwordScore('')).toBe(0);
    expect(passwordScore('abc')).toBe(1);
    expect(passwordScore('Str0ng!Pass')).toBe(5);
  });

  describe('passwordsMatch', () => {
    const makeGroup = (password: string, confirm: string) =>
      new FormGroup({ password: new FormControl(password), confirmPassword: new FormControl(confirm) });
    const validator = passwordsMatch('password', 'confirmPassword');

    it('flags different values', () => {
      expect(validator(makeGroup('Str0ng!Pass', 'other'))).toEqual({ passwordMismatch: true });
    });
    it('passes equal values', () => {
      expect(validator(makeGroup('Str0ng!Pass', 'Str0ng!Pass'))).toBeNull();
    });
  });
});