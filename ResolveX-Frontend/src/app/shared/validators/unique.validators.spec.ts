import { FormArray, FormControl } from '@angular/forms';
import { noDuplicates, uniqueName } from './unique.validators';

describe('unique validators', () => {
  describe('uniqueName', () => {
    it('flags a name already in use, ignoring case and spaces', () => {
      const validate = uniqueName(() => ['Hardware', 'Printers']);
      expect(validate(new FormControl('  hardware '))).toEqual({ uniqueName: true });
    });

    it('accepts a new name and ignores empty values', () => {
      const validate = uniqueName(() => ['Hardware']);
      expect(validate(new FormControl('Mobile devices'))).toBeNull();
      expect(validate(new FormControl(''))).toBeNull();
    });

    it('reads the list when it validates, not when it was created', () => {
      let list = ['A'];
      const validate = uniqueName(() => list);
      expect(validate(new FormControl('B'))).toBeNull();
      list = ['B'];
      expect(validate(new FormControl('B'))).toEqual({ uniqueName: true });
    });
  });

  describe('noDuplicates', () => {
    const arrayOf = (values: string[]) => new FormArray(values.map((v) => new FormControl(v)));

    it('flags a repeated value, ignoring case', () => {
      expect(noDuplicates(arrayOf(['a@x.com', 'A@X.com']))).toEqual({ duplicateValues: true });
    });

    it('passes different values and ignores blanks', () => {
      expect(noDuplicates(arrayOf(['a@x.com', 'b@x.com']))).toBeNull();
      expect(noDuplicates(arrayOf(['', '']))).toBeNull();
    });
  });
});