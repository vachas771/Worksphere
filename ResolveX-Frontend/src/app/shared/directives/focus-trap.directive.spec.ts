import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FocusTrapDirective } from './focus-trap.directive';

@Component({
  imports: [FocusTrapDirective],
  template: `
    <button id="outside">Outside</button>
    <div id="box" [rxFocusTrap]="open()"><button id="a">A</button><button id="b">B</button></div>
  `,
})
class HostComponent {
  readonly open = signal(false);
}

describe('FocusTrapDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  const get = (id: string) => (fixture.nativeElement as HTMLElement).querySelector(`#${id}`) as HTMLElement;
  const press = (shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
    get('box').dispatchEvent(event);
    return event;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement); // focus needs the element to be in the document
    fixture.detectChanges();
  });

  afterEach(() => fixture.nativeElement.remove());

  const activate = () => {
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
  };

  it('does nothing while inactive', () => {
    get('b').focus();
    expect(press().defaultPrevented).toBe(false);
  });

  it('wraps Tab from the last element to the first', () => {
    activate();
    get('b').focus();
    expect(press().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(get('a'));
  });

  it('wraps Shift + Tab from the first element to the last', () => {
    activate();
    get('a').focus();
    expect(press(true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(get('b'));
  });

  it('lets Tab move normally between elements inside', () => {
    activate();
    get('a').focus();
    expect(press().defaultPrevented).toBe(false);
  });
});