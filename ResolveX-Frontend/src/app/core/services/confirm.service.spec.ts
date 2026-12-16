import { TestBed } from '@angular/core/testing';
import { ConfirmService } from './confirm.service';

describe('ConfirmService', () => {
  let service: ConfirmService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConfirmService);
  });

  it('has no question until someone asks', () => {
    expect(service.request()).toBeNull();
  });

  it('fills in default labels', () => {
    void service.ask({ title: 'T', message: 'M' });
    expect(service.request()).toEqual({ title: 'T', message: 'M', confirmLabel: 'Confirm', cancelLabel: 'Cancel', danger: false });
  });

  it('resolves with the answer and clears the question', async () => {
    const yes = service.ask({ title: 'T', message: 'M' });
    service.answer(true);
    expect(await yes).toBe(true);
    expect(service.request()).toBeNull();

    const no = service.ask({ title: 'T', message: 'M' });
    service.answer(false);
    expect(await no).toBe(false);
  });

  it('answers the old question with "no" when a new one replaces it', async () => {
    const first = service.ask({ title: 'First', message: 'M' });
    const second = service.ask({ title: 'Second', message: 'M' });
    expect(await first).toBe(false);
    expect(service.request()?.title).toBe('Second');

    service.answer(true);
    expect(await second).toBe(true);
  });

  it('ignores an answer when nothing is being asked', () => {
    expect(() => service.answer(true)).not.toThrow();
  });
});