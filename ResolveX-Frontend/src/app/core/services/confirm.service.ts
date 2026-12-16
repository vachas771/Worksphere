import { Injectable, computed, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

// The same options with every optional field filled in.
export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  danger: boolean;
}

interface Pending {
  request: ConfirmRequest;
  resolve: (answer: boolean) => void;
}

// Lets ANY code (a guard, a service) ask the user a yes/no question and `await` the answer.
// One <app-confirm-dialog> in the root template shows it.
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly pending = signal<Pending | null>(null);
  readonly request = computed(() => this.pending()?.request ?? null);

  ask(options: ConfirmOptions): Promise<boolean> {
    this.pending()?.resolve(false); // a new question replaces an unanswered one
    return new Promise<boolean>((resolve) => {
      this.pending.set({
        request: {
          title: options.title,
          message: options.message,
          confirmLabel: options.confirmLabel ?? 'Confirm',
          cancelLabel: options.cancelLabel ?? 'Cancel',
          danger: options.danger ?? false,
        },
        resolve,
      });
    });
  }

  answer(result: boolean): void {
    const current = this.pending();
    if (!current) return;
    this.pending.set(null);
    current.resolve(result);
  }
}