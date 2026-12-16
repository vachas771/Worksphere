import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './page-header.html',
  styleUrl: './page-header.scss',
})
export class PageHeader {
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() actionLabel = ''; // no label means no button
  @Input() actionIcon = ''; // e.g. 'bi-plus-lg'

  // The parent listens with (action)="doSomething()"
  @Output() action = new EventEmitter<void>();
}