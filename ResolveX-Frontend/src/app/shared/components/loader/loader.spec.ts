import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Loader } from './loader';

describe('Loader', () => {
  let fixture: ComponentFixture<Loader>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Loader] }).compileComponents();
    fixture = TestBed.createComponent(Loader);
    el = fixture.nativeElement as HTMLElement;
  });

  it('shows the default message', () => {
    fixture.detectChanges();
    expect(el.textContent).toContain('Loading');
  });

  it('shows a custom message', () => {
    fixture.componentRef.setInput('message', 'Fetching tickets…');
    fixture.detectChanges();
    expect(el.textContent).toContain('Fetching tickets…');
  });

  it('adds the overlay class only when requested', () => {
    fixture.detectChanges();
    expect(el.querySelector('.rx-loader--overlay')).toBeNull();

    fixture.componentRef.setInput('overlay', true);
    fixture.detectChanges();
    expect(el.querySelector('.rx-loader--overlay')).not.toBeNull();
  });
});