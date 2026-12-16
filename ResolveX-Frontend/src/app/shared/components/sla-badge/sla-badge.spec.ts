import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SlaInfo } from '../../../models/support.model';
import { SlaBadge } from './sla-badge';

const make = (overrides: Partial<SlaInfo>): SlaInfo => ({
  state: 'ok', targetHours: 8, elapsedHours: 2, remainingHours: 6, dueAt: new Date().toISOString(), percentUsed: 25, ...overrides,
});

describe('SlaBadge', () => {
  let fixture: ComponentFixture<SlaBadge>;
  let el: HTMLElement;

  const show = (sla: SlaInfo) => {
    fixture.componentRef.setInput('sla', sla);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SlaBadge] }).compileComponents();
    fixture = TestBed.createComponent(SlaBadge);
    el = fixture.nativeElement as HTMLElement;
  });

  it('shows the time left for a healthy ticket', () => {
    show(make({}));
    expect(el.textContent).toContain('Due in 6h');
    expect(el.querySelector('.rx-sla--ok')).not.toBeNull();
  });

  it('spells out an overdue ticket in words', () => {
    show(make({ state: 'breached', remainingHours: -1.5, percentUsed: 100 }));
    expect(el.textContent).toContain('Overdue 1h 30m');
    expect(el.querySelector('.rx-sla--breached')).not.toBeNull();
  });

  it('shows paused and finished states', () => {
    show(make({ state: 'paused' }));
    expect(el.textContent).toContain('Paused (on hold)');
    show(make({ state: 'met' }));
    expect(el.textContent).toContain('Met');
  });

  it('hides its icon from screen readers', () => {
    show(make({}));
    expect(el.querySelector('i')?.getAttribute('aria-hidden')).toBe('true');
  });
});