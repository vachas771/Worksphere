import { Component, input } from '@angular/core';
import { PageHeader } from '../page-header/page-header';

@Component({
  selector: 'app-placeholder-page',
  imports: [PageHeader],
  templateUrl: './placeholder-page.html',
  styleUrl: './placeholder-page.scss',
})
export class PlaceholderPage {
  // These are filled from the route's `data` object, because app.config.ts
  // enables withComponentInputBinding(). The router sets EVERY input of a
  // routed component, and any key missing from `data` becomes undefined, so
  // the template uses `??` fallbacks instead of relying on default values.
  heading = input<string>();
  description = input<string>();
  icon = input<string>();
  phase = input<number>();
}