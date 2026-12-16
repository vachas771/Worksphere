import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommentForm } from './comment-form';

describe('CommentForm', () => {
  let fixture: ComponentFixture<CommentForm>;
  let component: CommentForm;
  let sent: string[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CommentForm] }).compileComponents();
    fixture = TestBed.createComponent(CommentForm);
    component = fixture.componentInstance;
    sent = [];
    component.submitted.subscribe((text) => sent.push(text));
    fixture.detectChanges();
  });

  it('emits the trimmed text', () => {
    component.form.controls.message.setValue('  Thanks for the update  ');
    component.onSubmit();
    expect(sent).toEqual(['Thanks for the update']);
  });

  it('does not emit an empty or whitespace-only comment', () => {
    component.onSubmit();
    component.form.controls.message.setValue('     ');
    component.onSubmit();
    expect(sent).toEqual([]);
    expect(component.form.controls.message.touched).toBe(true);
  });

  it('blocks a comment over the limit', () => {
    component.form.controls.message.setValue('x'.repeat(501));
    component.onSubmit();
    expect(sent).toEqual([]);
  });

  it('clears the form when the parent calls reset()', () => {
    component.form.controls.message.setValue('Draft');
    component.reset();
    expect(component.form.controls.message.value).toBe('');
    expect(component.form.controls.message.touched).toBe(false);
  });
});