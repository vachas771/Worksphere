import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FeedbackInput } from '../../../models/ticket-activity.model';
import { FeedbackForm } from './feedback-form';

describe('FeedbackForm', () => {
  let fixture: ComponentFixture<FeedbackForm>;
  let component: FeedbackForm;
  let el: HTMLElement;
  let sent: FeedbackInput[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FeedbackForm] }).compileComponents();
    fixture = TestBed.createComponent(FeedbackForm);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    sent = [];
    component.submitted.subscribe((value) => sent.push(value));
    fixture.detectChanges();
  });

  it('refuses to send without a rating and says so', () => {
    component.onSubmit();
    fixture.detectChanges();
    expect(sent).toEqual([]);
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('choose a rating');
  });

  it('sends the rating and trimmed comment', () => {
    component.setRating(4);
    component.form.controls.comment.setValue('  Fast and friendly  ');
    component.onSubmit();
    expect(sent).toEqual([{ rating: 4, comment: 'Fast and friendly' }]);
  });

  it('takes the rating from the star child component', () => {
    fixture.detectChanges();
    (el.querySelectorAll('input[type="radio"]')[2] as HTMLInputElement).click();
    expect(component.form.controls.rating.value).toBe(3);
  });

  it('rejects a comment over 300 characters', () => {
    component.setRating(5);
    component.form.controls.comment.setValue('x'.repeat(301));
    component.onSubmit();
    expect(sent).toEqual([]);
  });
});