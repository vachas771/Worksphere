import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// GROUP-level validator factory (like passwordsMatch in Phase 3): it compares two
// controls. '2026-03-01' style strings sort correctly as plain text, so `<=` works.
export function dateRangeOrder(fromKey: string, toKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const from = group.get(fromKey)?.value as string | null;
    const to = group.get(toKey)?.value as string | null;
    if (!from || !to) return null; // an empty side means "no limit"
    return from <= to ? null : { dateRangeOrder: true };
  };
}