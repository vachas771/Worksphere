import { Component, input } from '@angular/core';

@Component({
  selector: 'app-auth-shell',
  templateUrl: './auth-shell.html',
  styleUrl: './auth-shell.scss',
})
export class AuthShell {
  // Named `heading`, not `title`: a static title="..." attribute on a
  // component tag also becomes a native browser tooltip.
  heading = input.required<string>();
  subtitle = input<string>('');
  readonly year = new Date().getFullYear();
}