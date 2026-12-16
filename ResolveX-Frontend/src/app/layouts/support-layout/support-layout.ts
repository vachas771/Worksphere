import { Component } from '@angular/core';
import { AppShell } from '../app-shell/app-shell';
import { SUPPORT_NAV } from '../nav-config';

@Component({
  selector: 'app-support-layout',
  imports: [AppShell],
  template: `<app-shell portalName="IT Support Portal" [navItems]="navItems" />`,
})
export class SupportLayout {
  readonly navItems = SUPPORT_NAV;
}