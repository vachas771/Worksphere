import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { mockApiProviders } from '../../testing/test-utils';
import { AppShell } from './app-shell';

describe('AppShell behaviour', () => {
  // A fake media query we can fire ourselves.
  const fakeWindow = () => {
    const listeners: ((event: { matches: boolean }) => void)[] = [];
    spyOn(window, 'matchMedia').and.returnValue({
      matches: false,
      addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => listeners.push(listener),
      removeEventListener: () => undefined,
    } as unknown as MediaQueryList);
    return (matches: boolean) => listeners.forEach((listener) => listener({ matches }));
  };

  const create = async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({ imports: [AppShell], providers: [provideRouter([]), ...mockApiProviders] }).compileComponents();
    const fixture = TestBed.createComponent(AppShell);
    fixture.componentRef.setInput('navItems', [{ label: 'Dashboard', icon: 'bi-speedometer2', route: '/a' }]);
    fixture.componentRef.setInput('portalName', 'Test Portal');
    fixture.detectChanges();
    return fixture;
  };

  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('makes the page behind the mobile menu inert, and restores it on close', async () => {
    const fixture = await create();
    const body = (fixture.nativeElement as HTMLElement).querySelector('.rx-shell__body') as HTMLElement;
    expect(body.hasAttribute('inert')).toBe(false);

    fixture.componentInstance.toggleSidebar();
    fixture.detectChanges();
    expect(body.hasAttribute('inert')).toBe(true);

    fixture.componentInstance.closeSidebar();
    fixture.detectChanges();
    expect(body.hasAttribute('inert')).toBe(false);
  });

  it('closes the mobile menu when the window grows to desktop width', async () => {
    const fire = fakeWindow();
    const fixture = await create();
    fixture.componentInstance.toggleSidebar();

    fire(false); // still narrow: nothing happens
    expect(fixture.componentInstance.sidebarOpen()).toBe(true);

    fire(true); // now wide
    expect(fixture.componentInstance.sidebarOpen()).toBe(false);
  });

  it('has a polite live region for page-change announcements', async () => {
    const fixture = await create();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"][aria-live="polite"]')).not.toBeNull();
  });
});