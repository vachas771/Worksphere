import { TestBed } from '@angular/core/testing';
import { ApprovalState } from '../../../models/ticket.model';
import { ApprovalBadge } from './approval-badge';

describe('ApprovalBadge', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ApprovalBadge] }).compileComponents();
  });

  const cases: [ApprovalState, string][] = [
    ['pending', 'Awaiting approval'],
    ['approved', 'Approved'],
    ['rejected', 'Rejected'],
  ];

  cases.forEach(([state, label]) => {
    it(`spells out "${state}" in words and styles it`, () => {
      const fixture = TestBed.createComponent(ApprovalBadge);
      fixture.componentRef.setInput('state', state);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain(label);
      expect(el.querySelector(`.rx-approval--${state}`)).not.toBeNull();
      expect(el.querySelector('i')?.getAttribute('aria-hidden')).toBe('true');
    });
  });
});