import { Directive, ElementRef, HostListener, Injector, afterNextRender, effect, inject, input } from '@angular/core';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// <aside [rxFocusTrap]="open()">
// While active: focus moves into the element, Tab and Shift+Tab cycle inside it, and when it
// deactivates focus returns to whatever opened it.
@Directive({ selector: '[rxFocusTrap]' })
export class FocusTrapDirective {
  // `alias` lets the property be called `active` while the attribute is `rxFocusTrap`.
  readonly active = input(false, { alias: 'rxFocusTrap' });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private opener: HTMLElement | null = null;
  private wasActive = false;

  constructor() {
    effect(() => {
      const active = this.active();

      if (active && !this.wasActive) {
        this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; // remember who opened us
        afterNextRender(() => this.focusables()[0]?.focus(), { injector: this.injector }); // the content exists only after rendering
      }
      if (!active && this.wasActive) {
        const opener = this.opener;
        this.opener = null;
        afterNextRender(() => { if (opener?.isConnected) opener.focus(); }, { injector: this.injector });
      }
      this.wasActive = active;
    });
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.active() || event.key !== 'Tab') return;

    const items = this.focusables();
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private focusables(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (element) => element.getClientRects().length > 0, // skip anything not displayed
    );
  }
}