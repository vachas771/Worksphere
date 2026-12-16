import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChatMessage } from '../../../models/assistant.model';

@Component({
  selector: 'app-chat-bubble',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink],
  templateUrl: './chat-bubble.html',
  styleUrl: './chat-bubble.scss',
})
export class ChatBubble {
  message = input.required<ChatMessage>();
  showSuggestions = input(false); // the page turns these on for the latest reply only
  suggestionPicked = output<string>();

  readonly isUser = computed(() => this.message().role === 'user');
  // Said aloud by screen readers, so people know who is speaking.
  readonly speaker = computed(() => (this.isUser() ? 'You' : 'ResolveX Assistant'));
}