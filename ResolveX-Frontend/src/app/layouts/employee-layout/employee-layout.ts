import { Component } from '@angular/core';
import { AppShell } from '../app-shell/app-shell';
import { EMPLOYEE_NAV } from '../nav-config';

@Component({
  selector: 'app-employee-layout',
  imports: [AppShell],
  template: `<app-shell portalName="Employee Portal" [navItems]="navItems" />`,
})
export class EmployeeLayout {
  readonly navItems = EMPLOYEE_NAV;
}