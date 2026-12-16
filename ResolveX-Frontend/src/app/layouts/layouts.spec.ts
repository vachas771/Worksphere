import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavItem } from '../models/nav.model';
import { mockApiProviders } from '../testing/test-utils';
import { AdminLayout } from './admin-layout/admin-layout';
import { EmployeeLayout } from './employee-layout/employee-layout';
import { HrLayout } from './hr-layout/hr-layout';
import { ADMIN_NAV, EMPLOYEE_NAV, HR_NAV, SUPPORT_NAV } from './nav-config';
import { SupportLayout } from './support-layout/support-layout';

const cases: { name: string; component: Type<unknown>; nav: NavItem[]; portal: string }[] = [
  { name: 'EmployeeLayout', component: EmployeeLayout, nav: EMPLOYEE_NAV, portal: 'Employee Portal' },
  { name: 'SupportLayout', component: SupportLayout, nav: SUPPORT_NAV, portal: 'IT Support Portal' },
  { name: 'HrLayout', component: HrLayout, nav: HR_NAV, portal: 'HR and Admin Portal' },
  { name: 'AdminLayout', component: AdminLayout, nav: ADMIN_NAV, portal: 'Admin Console' },
];

describe('role layouts', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: cases.map((c) => c.component),
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();
  });

  cases.forEach(({ name, component, nav, portal }) => {
    it(`${name} shows its own menu and portal name`, () => {
      const fixture = TestBed.createComponent(component);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      expect(el.querySelectorAll('nav a.rx-sidebar__link').length).toBe(nav.length);
      expect(el.querySelector('.rx-sidebar__portal')?.textContent).toContain(portal);
    });
  });
});