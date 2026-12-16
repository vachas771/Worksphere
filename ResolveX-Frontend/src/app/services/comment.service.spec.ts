import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_USERS } from '../mock-data/mock-users';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { CommentService } from './comment.service';

describe('CommentService', () => {
  let service: CommentService;
  const aarav = MOCK_USERS[0];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(CommentService);
  });

  it('hides internal notes by default', async () => {
    const comments = await firstValueFrom(service.getComments('TKT-1042'));
    expect(comments.length).toBe(2);
    expect(comments.some((c) => c.internal)).toBe(false);
  });

  it('includes internal notes when asked', async () => {
    const comments = await firstValueFrom(service.getComments('TKT-1042', { includeInternal: true }));
    expect(comments.length).toBe(3);
  });

  it('returns the oldest comment first', async () => {
    const comments = await firstValueFrom(service.getComments('TKT-1038'));
    expect(comments.map((c) => c.authorName)).toEqual(['Priya Nair', 'Aarav Sharma']);
  });

  it('adds a trimmed comment that then appears in the list', async () => {
    const added = await firstValueFrom(service.addComment('TKT-1042', aarav, '  Thanks!  '));
    expect(added.message).toBe('Thanks!');
    expect(added.authorRole).toBe('employee');

    const comments = await firstValueFrom(service.getComments('TKT-1042'));
    expect(comments[comments.length - 1].message).toBe('Thanks!');
  });

  it('rejects empty and over-long comments', async () => {
    expect((await errorOf(service.addComment('TKT-1042', aarav, '   ')))?.message).toContain('empty');
    expect((await errorOf(service.addComment('TKT-1042', aarav, 'x'.repeat(501))))?.message).toContain('500');
  });
});