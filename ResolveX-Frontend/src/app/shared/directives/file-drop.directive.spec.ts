import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FileDropDirective } from './file-drop.directive';

// A throwaway host component applies the directive, like <ng-content> in Phase 3.
@Component({
  imports: [FileDropDirective],
  template: `<div class="zone" rxFileDrop (filesDropped)="dropped = $event"></div>`,
})
class HostComponent {
  dropped: File[] = [];
}

describe('FileDropDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let zone: HTMLElement;

  const dragEvent = (type: string, files: File[] = []) => {
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    return new DragEvent(type, { dataTransfer: transfer, bubbles: true, cancelable: true });
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    zone = (fixture.nativeElement as HTMLElement).querySelector('.zone') as HTMLElement;
  });

  it('highlights the element while a file is dragged over it', () => {
    zone.dispatchEvent(dragEvent('dragover'));
    fixture.detectChanges();
    expect(zone.classList.contains('is-dragging')).toBe(true);

    zone.dispatchEvent(dragEvent('dragleave'));
    fixture.detectChanges();
    expect(zone.classList.contains('is-dragging')).toBe(false);
  });

  it('emits the dropped files and removes the highlight', () => {
    zone.dispatchEvent(dragEvent('dragover'));
    zone.dispatchEvent(dragEvent('drop', [new File(['x'], 'a.png')]));
    fixture.detectChanges();

    expect(fixture.componentInstance.dropped.map((f) => f.name)).toEqual(['a.png']);
    expect(zone.classList.contains('is-dragging')).toBe(false);
  });

  it('cancels the default action so the browser does not open the file', () => {
    const event = dragEvent('drop', [new File(['x'], 'a.png')]);
    zone.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('emits nothing when no files are dropped', () => {
    zone.dispatchEvent(dragEvent('drop'));
    expect(fixture.componentInstance.dropped).toEqual([]);
  });
});