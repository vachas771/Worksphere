import { FormControl, FormGroup } from '@angular/forms';
import { dateRangeOrder } from './date.validators';

describe('dateRangeOrder', () => {
  const group = (from: string, to: string) => new FormGroup({ from: new FormControl(from), to: new FormControl(to) });
  const validate = dateRangeOrder('from', 'to');

  it('accepts a start on or before the end, including the same day', () => {
    expect(validate(group('2026-03-01', '2026-03-10'))).toBeNull();
    expect(validate(group('2026-03-10', '2026-03-10'))).toBeNull();
  });

  it('rejects a start after the end', () => {
    expect(validate(group('2026-03-10', '2026-03-01'))).toEqual({ dateRangeOrder: true });
  });

  it('ignores a side that is empty', () => {
    expect(validate(group('', '2026-03-01'))).toBeNull();
    expect(validate(group('2026-03-01', ''))).toBeNull();
  });
});