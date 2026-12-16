import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';
import { TicketPriority } from '../../models/ticket.model';
import { findSlaOrderViolation } from '../utils/settings-rules';

// Number inputs accept 2.5. SLA hours must be whole numbers.
export const wholeNumber: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  if (value === null || value === undefined || value === '') return null;
  return Number.isInteger(Number(value)) ? null : { wholeNumber: true };
};

// ARRAY-level: it sees all four rows at once, so it can compare them.
export const slaOrder: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  if (!(control instanceof FormArray)) return null;
  const targets: Partial<Record<TicketPriority, number | null>> = {};
  for (const group of control.controls) {
    targets[group.get('priority')?.value as TicketPriority] = group.get('hours')?.value as number | null;
  }
  const violation = findSlaOrderViolation(targets);
  return violation ? { slaOrder: violation } : null;
};