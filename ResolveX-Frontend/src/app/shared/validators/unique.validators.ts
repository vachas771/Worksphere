import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';

// A FACTORY, like fileValidator in Phase 6. It takes a FUNCTION that returns the
// names already in use, and calls it every time it validates. That way the check
// always sees the current list, not the list from when the form was built.
export function uniqueName(taken: () => readonly string[]): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '').trim().toLowerCase();
    if (!value) return null; // empty is `required`'s job
    return taken().some((name) => name.trim().toLowerCase() === value) ? { uniqueName: true } : null;
  };
}

// An ARRAY-level validator: no two controls may hold the same text (ignoring case).
export const noDuplicates: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  if (!(control instanceof FormArray)) return null;
  const values = control.controls.map((c) => String(c.value ?? '').trim().toLowerCase()).filter((v) => v !== '');
  return new Set(values).size === values.length ? null : { duplicateValues: true };
};