import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NavItem } from '../../models/nav.model';
import { mockApiProviders } from '../../testing/test-utils';
import { AppShell } from './app-shell';

const ITEMS: NavItem[] = [{ label: 'Dashboard', icon: 'bi-speedometer2', route: '/a' }];

describe('AppShell', () => {
  let fixture: ComponentFixture<AppShell>;
  let component: AppShell;
  let el: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppShell],
      providers: [provideRouter([{ path: 'a', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(AppShell);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('navItems', ITEMS);
    fixture.componentRef.setInput('portalName', 'Test Portal');
    fixture.detectChanges();
  });

  it('opens the mobile menu from the hamburger', () => {
    expect(component.sidebarOpen()).toBe(false);
    (el.querySelector('.rx-nav__menu-btn') as HTMLButtonElement).click();
    expect(component.sidebarOpen()).toBe(true);
  });

  it('closes the mobile menu on Escape', () => {
    component.toggleSidebar();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(component.sidebarOpen()).toBe(false);
  });

  it('closes the mobile menu after a navigation', async () => {
    component.toggleSidebar();
    expect(component.sidebarOpen()).toBe(true);
    await TestBed.inject(Router).navigateByUrl('/a');
    expect(component.sidebarOpen()).toBe(false);
  });
});