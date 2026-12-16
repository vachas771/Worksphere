import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import { AssistantApi } from '../core/services/assistant-api';
import { mockApiProviders, sleep } from '../testing/test-utils';
import { AssistantService } from './assistant.service';

describe('AssistantService', () => {
  let service: AssistantService;
  const roles = () => service.messages().map((m) => m.role);

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(AssistantService);
  });

  it('starts empty and idle', () => {
    expect(service.messages()).toEqual([]);
    expect(service.thinking()).toBe(false);
  });

  it('shows the question at once, then the answer', async () => {
    service.send('How can I connect to the company VPN?');
    expect(roles()).toEqual(['user']);
    expect(service.thinking()).toBe(true);

    await sleep();
    expect(roles()).toEqual(['user', 'assistant']);
    expect(service.messages()[1].text).toContain('VPN');
    expect(service.messages()[1].suggestions?.length).toBeGreaterThan(0);
    expect(service.thinking()).toBe(false);
  });

  it('gives every message a new id and a time', async () => {
    service.send('vpn');
    await sleep();
    const [first, second] = service.messages();
    expect(second.id).toBeGreaterThan(first.id);
    expect(new Date(first.at).getTime()).not.toBeNaN();
  });

  it('trims the question and ignores empty or over-long ones', () => {
    service.send('   ');
    service.send('x'.repeat(501));
    expect(service.messages()).toEqual([]);

    service.send('  vpn  ');
    expect(service.messages()[0].text).toBe('vpn');
  });

  it('ignores a second question while it is still answering', async () => {
    service.send('vpn');
    service.send('printer');
    await sleep();
    expect(roles()).toEqual(['user', 'assistant']);
    expect(service.messages()[0].text).toBe('vpn');
  });

  it('stops a pending reply, says so, and never delivers the late answer', async () => {
    service.send('vpn');
    service.stop();
    expect(service.thinking()).toBe(false);

    await sleep();
    expect(roles()).toEqual(['user', 'assistant']);
    expect(service.messages()[1].text).toContain('I stopped that reply');
  });

  it('can be asked again after stopping', async () => {
    service.send('vpn');
    service.stop();
    service.send('printer');
    await sleep();
    expect(service.messages().at(-1)?.text).toContain('printer');
  });

  it('clears the conversation and cancels a pending reply', async () => {
    service.send('vpn');
    service.clear();
    await sleep();
    expect(service.messages()).toEqual([]);
    expect(service.thinking()).toBe(false);
  });

  describe('when the API fails', () => {
    it('shows an apology with a ticket link, and recovers', () => {
      spyOn(TestBed.inject(AssistantApi), 'ask').and.returnValue(throwError(() => new Error('down')));
      service.send('vpn');

      const reply = service.messages().at(-1)!;
      expect(reply.error).toBe(true);
      expect(reply.text).toContain('could not get an answer');
      expect(reply.action?.route).toBe('/employee/create-ticket');
      expect(service.thinking()).toBe(false);
    });

    it('survives an API that throws instead of returning an Observable', () => {
      spyOn(TestBed.inject(AssistantApi), 'ask').and.throwError('boom');
      service.send('vpn');
      expect(service.messages().at(-1)?.error).toBe(true);
      expect(service.thinking()).toBe(false);
    });

    it('keeps working for the next question after a failure', async () => {
      const spy = spyOn(TestBed.inject(AssistantApi), 'ask').and.throwError('boom');
      service.send('vpn');
      spy.and.callThrough();

      service.send('printer');
      await sleep();
      expect(service.messages().at(-1)?.text).toContain('printer');
    });
  });

  describe('openFor', () => {
    it('keeps the chat for the same user', async () => {
      service.openFor(1);
      service.send('vpn');
      await sleep();

      service.openFor(1);
      expect(service.messages().length).toBe(2);
    });

    it('starts fresh for a different user', async () => {
      service.openFor(1);
      service.send('vpn');
      await sleep();

      service.openFor(2);
      expect(service.messages()).toEqual([]);
    });
  });
});