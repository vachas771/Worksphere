import { TestBed } from '@angular/core/testing';
import { PlaceholderPage } from './placeholder-page';

describe('PlaceholderPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PlaceholderPage] }).compileComponents();
  });

  it('shows the heading and the phase it will be built in', () => {
    const fixture = TestBed.createComponent(PlaceholderPage);
    fixture.componentRef.setInput('heading', 'My Tickets');
    fixture.componentRef.setInput('phase', 6);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('My Tickets');
    expect(text).toContain('Phase 6');
  });

  it('falls back gracefully when the route supplies nothing', () => {
    const fixture = TestBed.createComponent(PlaceholderPage);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Coming soon');
    expect(text).toContain('extension');
  });
});