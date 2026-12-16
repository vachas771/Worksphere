import { FormArray, FormControl } from '@angular/forms';
import { ATTACHMENT_RULES, fileValidator, maxItems } from './file.validators';

const makeFile = (name: string, bytes = 10) => new File([new Uint8Array(bytes)], name);

describe('file validators', () => {
  const validate = fileValidator(ATTACHMENT_RULES);

  it('accepts an allowed file, ignoring extension case', () => {
    expect(validate(new FormControl(makeFile('photo.PNG')))).toBeNull();
  });

  it('rejects a disallowed extension', () => {
    expect(validate(new FormControl(makeFile('setup.exe')))?.['fileType']).toBeTruthy();
  });

  it('rejects a file with no extension', () => {
    expect(validate(new FormControl(makeFile('README')))?.['fileType']).toBeTruthy();
  });

  it('rejects a file over the size limit', () => {
    const big = makeFile('big.pdf', ATTACHMENT_RULES.maxBytes + 1);
    expect(validate(new FormControl(big))?.['fileSize']).toBeTruthy();
  });

  it('accepts a file of exactly the maximum size', () => {
    expect(validate(new FormControl(makeFile('edge.pdf', ATTACHMENT_RULES.maxBytes)))).toBeNull();
  });

  it('ignores an empty control', () => {
    expect(validate(new FormControl(null))).toBeNull();
  });

  describe('maxItems', () => {
    const arrayOf = (n: number) => new FormArray(Array.from({ length: n }, () => new FormControl(null)));

    it('passes at the limit', () => {
      expect(maxItems(3)(arrayOf(3))).toBeNull();
    });

    it('fails above the limit and reports the numbers', () => {
      expect(maxItems(3)(arrayOf(4))).toEqual({ maxItems: { max: 3, actual: 4 } });
    });
  });
});