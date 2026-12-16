import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { slaOrder, wholeNumber } from './settings.validators';

describe('settings validators', () => {
  it('wholeNumber rejects decimals but ignores blanks', () => {
    expect(wholeNumber(new FormControl(2.5))).toEqual({ wholeNumber: true });
    expect(wholeNumber(new FormControl(3))).toBeNull();
    expect(wholeNumber(new FormControl(null))).toBeNull();
  });

  describe('slaOrder', () => {
    const rows = (hours: (number | null)[]) =>
      new FormArray(
        (['critical', 'high', 'medium', 'low'] as const).map(
          (priority, i) => new FormGroup({ priority: new FormControl(priority), hours: new FormControl(hours[i]) }),
        ),
      );

    it('passes increasing targets', () => {
      expect(slaOrder(rows([4, 8, 24, 72]))).toBeNull();
    });

    it('reports the first pair that is out of order', () => {
      expect(slaOrder(rows([4, 3, 24, 72]))).toEqual({ slaOrder: { higher: 'critical', lower: 'high' } });
    });
  });
});