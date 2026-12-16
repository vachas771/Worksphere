import { Component, ElementRef, Injector, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-confirm-button',
  templateUrl: './confirm-button.html',
  styleUrl: './confirm-button.scss',
})
export class ConfirmButton {
  private readonly injector = inject(Injector);

  label = input.required<string>();
  target = input(''); // who or what the action is about, e.g. "Kavya Iyer"
  confirmText = input('Are you sure?');
  danger = input(false);
  busy = input(false);
  disabled = input(false);

  confirmed = output<void>();

  readonly asking = signal(false);
  readonly fullLabel = computed(() => (this.target() ? `${this.label()} ${this.target()}` : this.label()));

  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly confirmBtn = viewChild<ElementRef<HTMLButtonElement>>('confirmBtn');

  // When a button disappears, keyboard focus is lost. So we MOVE focus: into
  // the question on ask(), and back to the trigger on cancel(). The new
  // element only exists after Angular renders, hence afterNextRender.
  ask(): void {
    this.asking.set(true);
    afterNextRender(() => this.confirmBtn()?.nativeElement.focus(), { injector: this.injector });
  }

  cancel(): void {
    this.asking.set(false);
    afterNextRender(() => this.trigger()?.nativeElement.focus(), { injector: this.injector });
  }

  confirm(): void {
    this.asking.set(false);
    this.confirmed.emit();
  }
}