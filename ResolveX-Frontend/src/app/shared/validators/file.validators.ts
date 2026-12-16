import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';

export interface AttachmentRules {
  maxFiles: number;
  maxBytes: number;
  allowedExtensions: string[];
}

// One place for the limits: the validators, the <input accept> attribute and
// the help text all read from here.
export const ATTACHMENT_RULES: AttachmentRules = {
  maxFiles: 5,
  maxBytes: 5 * 1024 * 1024, // 5 MB
  allowedExtensions: ['png', 'jpg', 'jpeg', 'pdf', 'txt', 'log', 'docx', 'xlsx'],
};

// A FACTORY: call it with rules, get back a validator. It runs on ONE
// FormControl whose value is a File.
export function fileValidator(rules: AttachmentRules): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const file = control.value as File | null;
    if (!file) return null; // nothing to check

    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!rules.allowedExtensions.includes(extension)) {
      return { fileType: { allowed: rules.allowedExtensions, actual: extension } };
    }
    if (file.size > rules.maxBytes) {
      return { fileSize: { max: rules.maxBytes, actual: file.size } };
    }
    return null;
  };
}

// An ARRAY-level validator: it sees the whole FormArray, so it can count items.
export function maxItems(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    control instanceof FormArray && control.length > max ? { maxItems: { max, actual: control.length } } : null;
}