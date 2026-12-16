import { Component, DestroyRef, HostListener, Injector, afterNextRender, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { NavItem } from '../../models/nav.model';
import { Navbar } from '../../shared/components/navbar/navbar';
import { Sidebar } from '../../shared/components/sidebar/sidebar';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar, Navbar],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell {
  private readonly auth = inject(AuthService);
  private readonly title = inject(Title);
  private readonly injector = inject(Injector);

  navItems = input.required<NavItem[]>();
  portalName = input.required<string>();

  readonly sidebarOpen = signal(false);
  // Read aloud by screen readers after a navigation (a single-page app never reloads, so nothing else says "new page").
  readonly announcement = signal('');
  private lastPath = '';

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.closeSidebar();

        // Announce only when the PAGE changes, not when a filter changes the query string,
        // and not for the very first page (the browser already announces that).
        const path = event.urlAfterRedirects.split(/[?#]/)[0];
        if (path === this.lastPath) return;
        const firstPage = this.lastPath === '';
        this.lastPath = path;
        if (!firstPage) {
          afterNextRender(() => this.announcement.set(`Navigated to ${this.title.getTitle().split('|')[0].trim()}`), {
            injector: this.injector,
          });
        }
      });

    // The mobile menu makes no sense on a wide screen: if the window grows (rotating a tablet,
    // resizing a browser) while it is open, close it so the page is not left inert.
    if (typeof matchMedia === 'function') {
      const wide = matchMedia('(min-width: 992px)');
      const onChange = (event: MediaQueryListEvent) => {
        if (event.matches) this.closeSidebar();
      };
      wide.addEventListener('change', onChange);
      inject(DestroyRef).onDestroy(() => wide.removeEventListener('change', onChange));
    }
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  logout(): void {
    void this.auth.signOut(); // leaves first, so a page with unsaved changes can say "stay"
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeSidebar();
  }

  // An <a href="#main-content"> would make the browser resolve the link against
  // <base href="/"> and jump to the home page, so we move focus ourselves.
  skipToMain(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus();
  }
}