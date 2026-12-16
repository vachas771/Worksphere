import { Component, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FeedbackInput } from '../../../models/ticket-activity.model';
import { StarRating } from '../star-rating/star-rating';

@Component({
  selector: 'app-feedback-form',
  imports: [ReactiveFormsModule, StarRating],
  templateUrl: './feedback-form.html',
})
export class FeedbackForm {
  submitting = input(false);
  submitted = output<FeedbackInput>();

  readonly form = new FormGroup({
    // 0 means "not chosen yet", and Validators.min(1) rejects it.
    rating: new FormControl(0, { nonNullable: true, validators: [Validators.min(1), Validators.max(5)] }),
    comment: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(300)] }),
  });

  readonly attempted = signal(false);

  get ratingMissing(): boolean {
    return this.attempted() && this.form.controls.rating.invalid;
  }

  // The StarRating CHILD emits a number; we store it in our form control.
  setRating(value: number): void {
    this.form.controls.rating.setValue(value);
  }

  onSubmit(): void {
    this.attempted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { rating, comment } = this.form.getRawValue();
    this.submitted.emit({ rating, comment: comment.trim() });
  }
}