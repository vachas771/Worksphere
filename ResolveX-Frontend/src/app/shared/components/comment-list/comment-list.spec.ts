import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketComment } from '../../../models/ticket-activity.model';
import { CommentList } from './comment-list';

const make = (overrides: Partial<TicketComment>): TicketComment => ({
  id: 1, ticketId: 'TKT-1', authorId: 1, authorName: 'Aarav Sharma', authorRole: 'employee',
  message: 'Hello', internal: false, createdAt: new Date().toISOString(), ...overrides,
});

describe('CommentList', () => {
  let fixture: ComponentFixture<CommentList>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CommentList] }).compileComponents();
    fixture = TestBed.createComponent(CommentList);
    el = fixture.nativeElement as HTMLElement;
  });

  it('shows an empty message when there are no comments', () => {
    fixture.componentRef.setInput('comments', []);
    fixture.detectChanges();
    expect(el.textContent).toContain('No comments yet');
  });

  it('shows a role badge for staff but not for employees', () => {
    fixture.componentRef.setInput('comments', [
      make({ id: 1 }),
      make({ id: 2, authorId: 2, authorName: 'Priya Nair', authorRole: 'support' }),
    ]);
    fixture.detectChanges();
    const badges = el.querySelectorAll('.badge');
    expect(badges.length).toBe(1);
    expect(badges[0].textContent).toContain('IT Support');
  });

  it('highlights the signed-in user\'s own comments', () => {
    fixture.componentRef.setInput('comments', [make({ id: 1 }), make({ id: 2, authorId: 2 })]);
    fixture.componentRef.setInput('currentUserId', 1);
    fixture.detectChanges();
    expect(el.querySelectorAll('.rx-comment.is-mine').length).toBe(1);
  });

  it('shows HTML in a message as harmless text', () => {
    fixture.componentRef.setInput('comments', [make({ message: '<img src=x onerror=alert(1)>' })]);
    fixture.detectChanges();
    expect(el.querySelector('.rx-comment__text img')).toBeNull();
    expect(el.querySelector('.rx-comment__text')?.textContent).toContain('<img');
  });
});