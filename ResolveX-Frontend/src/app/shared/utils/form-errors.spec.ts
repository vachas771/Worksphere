import { FormControl, FormGroup, Validators } from '@angular/forms';
import { applyFieldErrors } from './form-errors';

describe('applyFieldErrors', () => {
  const makeForm = () =>
    new FormGroup({
      email: new FormControl('a@b.co', Validators.required),
      fullName: new FormControl('Aarav'),
    });

  it('marks the matching control invalid with the server message, and touched', () => {
    const form = makeForm();
    applyFieldErrors(form, { email: ['Domain not allowed.'] });

    expect(form.controls.email.hasError('server')).toBe(true);
    expect(form.controls.email.getError('server')).toBe('Domain not allowed.');
    expect(form.controls.email.touched).toBe(true);
    expect(form.invalid).toBe(true);
  });

  it('understands .NET style names', () => {
    const form = makeForm();
    applyFieldErrors(form, { 'Request.FullName': ['Too short.'] });
    expect(form.controls.fullName.getError('server')).toBe('Too short.');
  });

  it('clears the server error when the user edits the field', () => {
    const form = makeForm();
    applyFieldErrors(form, { email: ['Domain not allowed.'] });
    form.controls.email.setValue('other@b.co');
    expect(form.controls.email.hasError('server')).toBe(false);
    expect(form.valid).toBe(true);
  });

  it('keeps the control\'s own errors too', () => {
    const form = makeForm();
    form.controls.email.setValue('');
    applyFieldErrors(form, { email: ['Nope.'] });
    expect(form.controls.email.hasError('required')).toBe(true);
    expect(form.controls.email.hasError('server')).toBe(true);
  });

  it('returns the messages that match no control', () => {
    const form = makeForm();
    expect(applyFieldErrors(form, { Unknown: ['Mystery.'], $: ['Whole form.'], email: [] })).toEqual(['Mystery.', 'Whole form.']);
    expect(form.controls.email.hasError('server')).toBe(false);
  });
});