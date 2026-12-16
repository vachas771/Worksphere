import { Injectable, computed, signal } from '@angular/core';

export type ThemePreference = 'light' | 'dark' | 'system';
export const THEME_STORAGE_KEY = 'resolvex.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  // FIELD ORDER: later fields read earlier ones.
  private readonly osQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  readonly preference = signal<ThemePreference>(this.read());
  private readonly osDark = signal(this.osQuery?.matches ?? false);

  // "system" means: follow the operating system. A computed signal derives the real theme.
  readonly resolved = computed<'light' | 'dark'>(() => {
    const preference = this.preference();
    return preference === 'system' ? (this.osDark() ? 'dark' : 'light') : preference;
  });

  constructor() {
    // If the OS switches (sunset, a manual change) while the app is open, follow it.
    this.osQuery?.addEventListener('change', (event) => {
      this.osDark.set(event.matches);
      this.apply();
    });
    this.apply();
  }

  set(preference: ThemePreference): void {
    this.preference.set(preference);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      /* storage blocked: the choice lasts until the page closes */
    }
    this.apply();
  }

  toggle(): void {
    this.set(this.resolved() === 'dark' ? 'light' : 'dark');
  }

  // Bootstrap 5.3 reads data-bs-theme on <html>. Our CSS variables hang off the same attribute.
  private apply(): void {
    document.documentElement.setAttribute('data-bs-theme', this.resolved());
  }

  private read(): ThemePreference {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    } catch {
      return 'system';
    }
  }
}