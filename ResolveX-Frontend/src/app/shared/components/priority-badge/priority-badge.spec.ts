import { TestBed } from '@angular/core/testing';
import { PriorityBadge } from './priority-badge';

describe('PriorityBadge', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PriorityBadge] }).compileComponents();
  });

  it('shows the label for the priority', () => {
    const fixture = TestBed.createComponent(PriorityBadge);
    fixture.componentRef.setInput('priority', 'critical');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Critical');
  });

  it('applies the matching modifier class', () => {
    const fixture = TestBed.createComponent(PriorityBadge);
    fixture.componentRef.setInput('priority', 'high');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.rx-priority--high')).not.toBeNull();
  });
});