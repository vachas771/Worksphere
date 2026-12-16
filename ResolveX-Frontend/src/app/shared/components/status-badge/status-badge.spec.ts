import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  let fixture: ComponentFixture<StatusBadge>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StatusBadge] }).compileComponents();
    fixture = TestBed.createComponent(StatusBadge);
  });

  it('shows the human-readable label', () => {
    fixture.componentRef.setInput('status', 'in-progress');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('In Progress');
  });

  it('applies the status modifier class', () => {
    fixture.componentRef.setInput('status', 'resolved');
    fixture.detectChanges();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('.rx-badge--resolved');
    expect(badge).not.toBeNull();
  });
});