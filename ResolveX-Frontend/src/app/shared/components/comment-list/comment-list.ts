import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TicketComment } from '../../../models/ticket-activity.model';
import { USER_ROLE_LABELS } from '../../../models/user.model';
import { TimeAgoPipe } from '../../pipes/time-ago-pipe';
import { initialsOf } from '../../utils/initials';

@Component({
  selector: 'app-comment-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TimeAgoPipe],
  templateUrl: './comment-list.html',
  styleUrl: './comment-list.scss',
})
export class CommentList {
  comments = input.required<TicketComment[]>();
  currentUserId = input<number | null>(null);

  readonly roleLabels = USER_ROLE_LABELS;
  readonly initials = initialsOf;

  isMine(comment: TicketComment): boolean {
    return comment.authorId === this.currentUserId();
  }
}