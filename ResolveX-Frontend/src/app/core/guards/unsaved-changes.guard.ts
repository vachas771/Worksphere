import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ConfirmService } from '../services/confirm.service';

// Any page can opt in by having a hasChanges() method. (The Settings page already has one:
// a `computed` signal is a function, so it satisfies this interface.)
export interface HasUnsavedChanges {
  hasChanges(): boolean;
}

// CanDeactivate asks "may the user LEAVE this page?". The router gives us the page
// component itself. A guard may return a boolean OR a Promise<boolean>.
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  const confirm = inject(ConfirmService); // inject() must run before any await, so it comes first
  if (!component.hasChanges()) return true;

  return confirm.ask({
    title: 'Discard unsaved changes?',
    message: 'You have changes that are not saved. If you leave this page they will be lost.',
    confirmLabel: 'Leave page',
    cancelLabel: 'Stay on page',
    danger: true,
  });
};