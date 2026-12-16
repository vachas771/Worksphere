import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { mockApiProviders } from '../../testing/test-utils';
import { AssistantApi } from './assistant-api';

describe('MockAssistantApi', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: mockApiProviders }));

  it('answers from the help list', async () => {
    const reply = await firstValueFrom(TestBed.inject(AssistantApi).ask('My printer is jammed'));
    expect(reply.text).toContain('printer');
  });

  it('falls back politely when it does not know', async () => {
    const reply = await firstValueFrom(TestBed.inject(AssistantApi).ask('qwerty zxcvb'));
    expect(reply.text).toContain('not sure');
  });
});