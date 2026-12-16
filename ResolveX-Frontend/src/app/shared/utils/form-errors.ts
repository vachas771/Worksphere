import { AbstractControl } from '@angular/forms';
import { fieldKey } from '../../core/api/api-error';

// Puts the server's validation messages onto the matching form controls.
//   { email: ['Already used.'] }  ->  form.get('email').errors = { server: 'Already used.' }
// setErrors() marks the control invalid. The next time the user edits it, Angular re-runs the
// control's own validators, which wipes the server error automatically.
// Returns the messages that matched no control (so the page can still show them).
export function applyFieldErrors(form: AbstractControl, errors: Readonly<Record<string, string[]>>): string[] {
  const unmatched: string[] = [];

  for (const [key, messages] of Object.entries(errors)) {
    const message = messages[0];
    if (!message) continue;

    const name = fieldKey(key);
    const control = name ? form.get(name) : null;
    if (control) {
      control.setErrors({ ...control.errors, server: message });
      control.markAsTouched(); // so the error is shown
    } else {
      unmatched.push(message);
    }
  }
  return unmatched;
}