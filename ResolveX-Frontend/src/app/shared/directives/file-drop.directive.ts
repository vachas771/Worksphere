import { Directive, EventEmitter, HostBinding, HostListener, Output, signal } from '@angular/core';

@Directive({ selector: '[rxFileDrop]' }) // usage: <div rxFileDrop (filesDropped)="...">
export class FileDropDirective {
  // A directive can have outputs, just like a component.
  @Output() filesDropped = new EventEmitter<File[]>();

  private readonly over = signal(false);

  // @HostBinding sets a property or class ON THE HOST ELEMENT that carries the directive.
  @HostBinding('class.is-dragging')
  get isDragging(): boolean {
    return this.over();
  }

  // @HostListener listens to DOM events on the host element.
  // Cancelling `dragover` is REQUIRED: without it the browser refuses the drop.
  @HostListener('dragover', ['$event'])
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.over.set(true);
  }

  // `dragleave` also fires when the pointer moves onto a CHILD element, which
  // would make the highlight flicker, so we ignore those.
  @HostListener('dragleave', ['$event'])
  onDragLeave(event: DragEvent): void {
    const stillInside =
      event.relatedTarget instanceof Node && (event.currentTarget as Node).contains(event.relatedTarget);
    if (!stillInside) this.over.set(false);
  }

  @HostListener('drop', ['$event'])
  onDrop(event: DragEvent): void {
    event.preventDefault(); // otherwise the browser would open the file in the tab
    this.over.set(false);
    const files = Array.from(event.dataTransfer?.files ?? []); // FileList -> real array
    if (files.length > 0) this.filesDropped.emit(files);
  }
}