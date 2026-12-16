import { Component, ElementRef, HostListener, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NOTIFICATION_ICONS } from '../../../models/notification.model';
import { USER_ROLE_LABELS } from '../../../models/user.model';
import { TimeAgoPipe } from '../../pipes/time-ago-pipe';
import { ThemeService } from '../../../core/services/theme.service';

type MenuName = 'notifications' | 'user';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, TimeAgoPipe],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  private readonly auth = inject(AuthService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly notifications = inject(NotificationService);
  readonly theme = inject(ThemeService);

  sidebarOpen = input(false); // used for aria-expanded on the hamburger
  menuToggle = output<void>();
  logoutClicked = output<void>();

  readonly iconFor = NOTIFICATION_ICONS;
  readonly user = this.auth.currentUser;

  // Only ONE dropdown can be open at a time, so one signal holds the state.
  readonly openMenu = signal<MenuName | null>(null);

  readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? USER_ROLE_LABELS[role] : '';
  });

  readonly initials = computed(() => {
    const name = this.user()?.fullName ?? '';
    const letters = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
    return letters || '?';
  });

  // Our route prefixes (employee, support, hr, admin) match the role values,
  // so '/' + role + '/profile' is the right profile page for every role.
  readonly profileRoute = computed(() => {
    const role = this.user()?.role;
    return role ? `/${role}/profile` : '/login';
  });

  toggleMenu(menu: MenuName): void {
    this.openMenu.update((current) => (current === menu ? null : menu));
  }

  closeMenus(): void {
    this.openMenu.set(null);
  }

  onLogout(): void {
    this.closeMenus();
    this.logoutClicked.emit();
  }

  // @HostListener attaches a DOM event listener from inside the class.
  // 'document:click' listens on the whole page, so we can detect clicks OUTSIDE.
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.closeMenus();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenus();
  }
}