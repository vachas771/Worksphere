import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StarRating } from './star-rating';

describe('StarRating', () => {
  let fixture: ComponentFixture<StarRating>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StarRating] }).compileComponents();
    fixture = TestBed.createComponent(StarRating);
    el = fixture.nativeElement as HTMLElement;
  });

  it('shows five radio buttons and emits the chosen number', () => {
    fixture.detectChanges();
    const radios = el.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(radios.length).toBe(5);

    const chosen: number[] = [];
    fixture.componentInstance.rated.subscribe((n) => chosen.push(n));
    radios[3].click();
    expect(chosen).toEqual([4]);
  });

  it('fills the stars up to the current value', () => {
    fixture.componentRef.setInput('value', 3);
    fixture.detectChanges();
    expect(el.querySelectorAll('.bi-star-fill').length).toBe(3);
    expect(el.querySelectorAll('.bi-star').length).toBe(2);
  });

  it('is a labelled image in read-only mode, with no radios', () => {
    fixture.componentRef.setInput('readOnly', true);
    fixture.componentRef.setInput('value', 4);
    fixture.componentRef.setInput('label', 'Your rating');
    fixture.detectChanges();
    expect(el.querySelector('input')).toBeNull();
    expect(el.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Your rating: 4 out of 5');
  });
});