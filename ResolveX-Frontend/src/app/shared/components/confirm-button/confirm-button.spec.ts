import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmButton } from './confirm-button';

// A throwaway parent so we can test the @Output like a real page would use it.
@Component({
  imports: [ConfirmButton],
  template: `<app-confirm-button label="Deactivate" target="Aarav Sharma" confirmText="Sure?" [danger]="true" (confirmed)="count = count + 1" />`,
})
class HostComponent {
  count = 0;
}

describe('ConfirmButton', () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;

  const trigger = () => el.querySelector('button[aria-label="Deactivate Aarav Sharma"]') as HTMLButtonElement | null;
  const confirmBtn = () => el.querySelector('button[aria-label^="Confirm"]') as HTMLButtonElement | null;
  const click = (button: HTMLButtonElement | null) => {
    button!.click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('names its button after the action and the target', () => {
    expect(trigger()?.textContent).toContain('Deactivate');
  });

  it('asks first, and does nothing until confirmed', () => {
    click(trigger());
    expect(el.textContent).toContain('Sure?');
    expect(fixture.componentInstance.count).toBe(0);
  });

  it('emits once when confirmed and returns to the normal button', () => {
    click(trigger());
    click(confirmBtn());
    expect(fixture.componentInstance.count).toBe(1);
    expect(el.querySelector('[role="group"]')).toBeNull();
    expect(trigger()).not.toBeNull();
  });

  it('cancels without emitting', () => {
    click(trigger());
    click(el.querySelector('.btn-outline-secondary') as HTMLButtonElement);
    expect(fixture.componentInstance.count).toBe(0);
    expect(trigger()).not.toBeNull();
  });

  it('cancels on Escape', () => {
    click(trigger());
    (el.querySelector('[role="group"]') as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(el.querySelector('[role="group"]')).toBeNull();
    expect(fixture.componentInstance.count).toBe(0);
  });
});