import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatCard } from './stat-card';

describe('StatCard', () => {
  let fixture: ComponentFixture<StatCard>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StatCard] }).compileComponents();
    fixture = TestBed.createComponent(StatCard);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('label', 'Open Tickets');
    fixture.componentRef.setInput('value', 12);
  });

  it('renders label and value', () => {
    fixture.detectChanges();
    expect(el.textContent).toContain('Open Tickets');
    expect(el.textContent).toContain('12');
  });

  it('applies the tone class', () => {
    fixture.componentRef.setInput('tone', 'danger');
    fixture.detectChanges();
    expect(el.querySelector('.rx-stat__icon--danger')).not.toBeNull();
  });

  it('shows the hint only when provided', () => {
    fixture.detectChanges();
    expect(el.querySelector('.rx-stat__hint')).toBeNull();

    fixture.componentRef.setInput('hint', '+3 this week');
    fixture.detectChanges();
    expect(el.querySelector('.rx-stat__hint')?.textContent).toContain('+3 this week');
  });
});