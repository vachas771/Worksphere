import { Component } from '@angular/core';
import { AppShell } from '../app-shell/app-shell';
import { ADMIN_NAV } from '../nav-config';

@Component({
  selector: 'app-admin-layout',
  imports: [AppShell],
  template: `<app-shell portalName="Admin Console" [navItems]="navItems" />`,
})
export class AdminLayout {
  readonly navItems = ADMIN_NAV;
}