import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ASSISTANT_TOPICS } from '../../../mock-data/mock-assistant-topics';
import { ChatAction } from '../../../models/assistant.model';
import { PageHeader } from '../../../shared/components/page-header/page-header';

export interface Article {
  id: string;
  title: string;
  text: string;
  action?: ChatAction;
}

const TITLES: Record<string, string> = {
  vpn: 'Connect to the company VPN',
  'outlook-password': 'Reset your Outlook password',
  software: 'Request new software',
  'slow-laptop': 'Fix a slow laptop',
  network: 'Wi-Fi and network problems',
  printer: 'Printer problems',
  'id-card': 'Get an employee ID card',
  access: 'Request access to a folder or system',
  workplace: 'Office and workplace issues',
  ticket: 'Raise a ticket',
};

// Greetings and "thank you" are conversation, not articles.
export const ARTICLES: Article[] = ASSISTANT_TOPICS.filter((topic) => topic.id in TITLES).map((topic) => ({
  id: topic.id,
  title: TITLES[topic.id],
  text: topic.reply.text,
  action: topic.reply.action,
}));

@Component({
  selector: 'app-knowledge-base',
  imports: [RouterLink, PageHeader],
  templateUrl: './knowledge-base.html',
  styleUrl: './knowledge-base.scss',
})
export class KnowledgeBase {
  readonly query = signal('');

  // Recalculates whenever the search text changes.
  readonly results = computed(() => {
    const needle = this.query().trim().toLowerCase();
    return needle ? ARTICLES.filter((a) => `${a.title} ${a.text}`.toLowerCase().includes(needle)) : ARTICLES;
  });

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}