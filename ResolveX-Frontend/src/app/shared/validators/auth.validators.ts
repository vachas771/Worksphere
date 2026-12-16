import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Whitespace-only input like "    " passes `required`, so catch it separately.
export const notBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  return typeof value === 'string' && value.length > 0 && value.trim().length === 0
    ? { notBlank: true }
    : null;
};

// Angular's built-in Validators.email accepts "a@b" (no dot), so we're stricter.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const strictEmail: ValidatorFn = (control) => {
  const value = control.value as string | null;
  if (!value) return null; // empty is `required`'s job, not ours
  return EMAIL_PATTERN.test(value.trim()) ? null : { strictEmail: true };
};

// One list of rules powers the validator, the strength meter and the error text.
export const PASSWORD_RULES: { label: string; test: (value: string) => boolean }[] = [
  { label: 'at least 8 characters', test: (v) => v.length >= 8 },
  { label: 'a lowercase letter', test: (v) => /[a-z]/.test(v) },
  { label: 'an uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { label: 'a number', test: (v) => /\d/.test(v) },
  { label: 'a special character', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

export const strongPassword: ValidatorFn = (control) => {
  const value = (control.value ?? '') as string;
  if (!value) return null;
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(value)).map((rule) => rule.label);
  return missing.length > 0 ? { strongPassword: { missing } } : null;
};

// How many rules the password satisfies (0 to 5). Used by the strength meter.
export function passwordScore(value: string): number {
  return PASSWORD_RULES.filter((rule) => rule.test(value ?? '')).length;
}

// A validator FACTORY: a function that returns a validator. It runs on the
// whole FormGroup, because it must compare two controls.
export function passwordsMatch(passwordKey: string, confirmKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const password = group.get(passwordKey)?.value;
    const confirm = group.get(confirmKey)?.value;
    if (!confirm) return null; // `required` handles empty
    return password === confirm ? null : { passwordMismatch: true };
  };
}