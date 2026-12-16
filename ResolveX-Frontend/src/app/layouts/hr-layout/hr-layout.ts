import { Component } from '@angular/core';
import { AppShell } from '../app-shell/app-shell';
import { HR_NAV } from '../nav-config';

@Component({
  selector: 'app-hr-layout',
  imports: [AppShell],
  template: `<app-shell portalName="HR and Admin Portal" [navItems]="navItems" />`,
})
export class HrLayout {
  readonly navItems = HR_NAV;
}