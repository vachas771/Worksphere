import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
})
export class ConfirmDialog {
  private readonly confirm = inject(ConfirmService);

  readonly request = this.confirm.request;
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // An effect re-runs whenever a signal it READS changes: here the question, and the dialog
    // element (which only exists once the view is created). The signal is the single source of
    // truth; the effect just keeps the real <dialog> in step with it.
    effect(() => {
      const open = this.request() !== null;
      const element = this.dialog()?.nativeElement;
      if (!element) return;
      if (open && !element.open) element.showModal();
      if (!open && element.open) element.close();
    });
  }

  answer(result: boolean): void {
    this.confirm.answer(result);
  }

  // Esc fires a `cancel` event. We stop the browser closing the dialog itself and answer through
  // the service instead, so the waiting guard always gets its answer.
  onCancel(event: Event): void {
    event.preventDefault();
    this.answer(false);
  }

  // Padding is zero and the panel fills the dialog, so a click whose target is the <dialog>
  // itself can only be a click on the dark backdrop.
  onClick(event: MouseEvent): void {
    if (event.target === this.dialog()?.nativeElement) this.answer(false);
  }
}