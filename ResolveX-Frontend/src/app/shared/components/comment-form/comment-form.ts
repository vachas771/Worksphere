import { Component, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { notBlank } from '../../validators/auth.validators';

@Component({
  selector: 'app-comment-form',
  imports: [ReactiveFormsModule],
  templateUrl: './comment-form.html',
})
export class CommentForm {
  submitting = input(false);
  // Wording is configurable, with defaults that match Phase 7.
  label = input('Add a comment');
  placeholder = input('Write a reply or add more detail…');
  submitLabel = input('Send');

  // The child only REPORTS what the user typed. The parent decides what to do.
  submitted = output<string>();

  readonly maxLength = 500;
  readonly form = new FormGroup({
    message: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, Validators.maxLength(this.maxLength)],
    }),
  });

  get invalid(): boolean {
    const control = this.form.controls.message;
    return control.invalid && (control.touched || control.dirty);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.controls.message.value.trim());
  }

  // Called by the PARENT through viewChild() once the comment is saved.
  reset(): void {
    this.form.reset();
  }
}