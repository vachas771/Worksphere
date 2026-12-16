import { DEFAULT_SLA_TARGETS, SlaTargets } from '../../models/settings.model';
import { findSlaOrderViolation, validateSlaTargets } from './settings-rules';

describe('SLA settings rules', () => {
  describe('findSlaOrderViolation', () => {
    it('accepts targets that grow as priority drops', () => {
      expect(findSlaOrderViolation(DEFAULT_SLA_TARGETS)).toBeNull();
    });

    it('rejects equal targets, naming the pair', () => {
      expect(findSlaOrderViolation({ critical: 8, high: 8, medium: 24, low: 72 })).toEqual({ higher: 'critical', lower: 'high' });
    });

    it('rejects a lower priority with a shorter target', () => {
      expect(findSlaOrderViolation({ critical: 4, high: 8, medium: 6, low: 72 })).toEqual({ higher: 'high', lower: 'medium' });
    });

    it('skips blank values instead of failing on them', () => {
      expect(findSlaOrderViolation({ critical: 4, high: null, medium: 3, low: 72 })).toEqual({ higher: 'critical', lower: 'medium' });
      expect(findSlaOrderViolation({ critical: null, high: null, medium: null, low: null })).toBeNull();
    });
  });

  describe('validateSlaTargets', () => {
    const make = (change: Partial<SlaTargets>): SlaTargets => ({ ...DEFAULT_SLA_TARGETS, ...change });

    it('accepts the defaults', () => {
      expect(validateSlaTargets(DEFAULT_SLA_TARGETS)).toBeNull();
    });

    it('rejects decimals and out-of-range hours, naming the priority', () => {
      expect(validateSlaTargets(make({ high: 2.5 }))).toBe('High target must be a whole number of hours from 1 to 720.');
      expect(validateSlaTargets(make({ critical: 0 }))).toContain('Critical target');
      expect(validateSlaTargets(make({ low: 721 }))).toContain('Low target');
    });

    it('explains an ordering problem in words', () => {
      expect(validateSlaTargets(make({ critical: 10 }))).toBe('Critical must have a shorter target than High.');
    });
  });
});