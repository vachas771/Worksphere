import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<ConfirmDialog>;
  let service: ConfirmService;
  let el: HTMLElement;

  const dialog = () => el.querySelector('dialog') as HTMLDialogElement;
  const button = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes(label))!;
  const ask = () => {
    const answer = service.ask({ title: 'Leave?', message: 'Edits will be lost.', confirmLabel: 'Leave', cancelLabel: 'Stay', danger: true });
    fixture.detectChanges(); // flushes the effect that opens the dialog
    return answer;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ConfirmDialog] }).compileComponents();
    fixture = TestBed.createComponent(ConfirmDialog);
    el = fixture.nativeElement as HTMLElement;
    service = TestBed.inject(ConfirmService);
    fixture.detectChanges();
  });

  it('stays closed until something asks', () => {
    expect(dialog().open).toBe(false);
  });

  it('opens as a modal with the title, message and button labels', async () => {
    const answer = ask();
    expect(dialog().open).toBe(true);
    expect(dialog().matches(':modal')).toBe(true); // a true modal: the page behind is inert
    expect(el.querySelector('#rx-dialog-title')?.textContent).toContain('Leave?');
    expect(el.querySelector('#rx-dialog-message')?.textContent).toContain('Edits will be lost.');
    expect(button('Leave').classList).toContain('btn-danger');
    expect(dialog().getAttribute('aria-labelledby')).toBe('rx-dialog-title');

    button('Stay').click();
    await answer;
  });

  it('answers true and closes when the user confirms', async () => {
    const answer = ask();
    button('Leave').click();
    fixture.detectChanges();
    expect(await answer).toBe(true);
    expect(dialog().open).toBe(false);
  });

  it('answers false and closes when the user chooses to stay', async () => {
    const answer = ask();
    button('Stay').click();
    fixture.detectChanges();
    expect(await answer).toBe(false);
    expect(dialog().open).toBe(false);
  });

  it('treats Escape as "no", and stops the browser closing it by itself', async () => {
    const answer = ask();
    const escape = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(escape);
    fixture.detectChanges();

    expect(escape.defaultPrevented).toBe(true);
    expect(await answer).toBe(false);
    expect(dialog().open).toBe(false);
  });

  it('treats a click on the backdrop as "no", but not a click inside the panel', async () => {
    const answer = ask();

    (el.querySelector('.rx-dialog__panel') as HTMLElement).click();
    fixture.detectChanges();
    expect(dialog().open).toBe(true);

    dialog().click(); // the target is the dialog itself: the backdrop
    fixture.detectChanges();
    expect(await answer).toBe(false);
    expect(dialog().open).toBe(false);
  });

  it('replaces an unanswered question with the new one', async () => {
    const first = ask();
    const second = service.ask({ title: 'Second', message: 'M' });
    fixture.detectChanges();

    expect(await first).toBe(false);
    expect(el.querySelector('#rx-dialog-title')?.textContent).toContain('Second');
    expect(dialog().open).toBe(true);

    button('Confirm').click();
    await second;
  });
});