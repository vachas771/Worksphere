import { TestBed } from '@angular/core/testing';
import { THEME_STORAGE_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  // A fake "does the OS prefer dark?" query that tests can flip.
  const fakeOs = (matches: boolean) => {
    const listeners: ((event: { matches: boolean }) => void)[] = [];
    spyOn(window, 'matchMedia').and.returnValue({
      matches,
      addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => listeners.push(listener),
      removeEventListener: () => undefined,
    } as unknown as MediaQueryList);
    return (now: boolean) => listeners.forEach((listener) => listener({ matches: now }));
  };
  const attribute = () => document.documentElement.getAttribute('data-bs-theme');

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-bs-theme');
  });

  it('follows the operating system when nothing is stored', () => {
    fakeOs(true);
    const service = TestBed.inject(ThemeService);
    expect(service.preference()).toBe('system');
    expect(service.resolved()).toBe('dark');
    expect(attribute()).toBe('dark');
  });

  it('lets a stored choice beat the operating system', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    fakeOs(true);
    expect(TestBed.inject(ThemeService).resolved()).toBe('light');
  });

  it('ignores a garbage stored value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    fakeOs(false);
    expect(TestBed.inject(ThemeService).preference()).toBe('system');
  });

  it('saves a choice and applies it to the page', () => {
    fakeOs(false);
    const service = TestBed.inject(ThemeService);
    service.set('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(attribute()).toBe('dark');
  });

  it('toggles between light and dark', () => {
    fakeOs(false);
    const service = TestBed.inject(ThemeService);
    service.set('light');
    service.toggle();
    expect(service.resolved()).toBe('dark');
    service.toggle();
    expect(attribute()).toBe('light');
  });

  it('follows an operating-system change only while the choice is "system"', () => {
    const fire = fakeOs(false);
    const service = TestBed.inject(ThemeService);
    fire(true);
    expect(service.resolved()).toBe('dark');

    service.set('light');
    fire(true);
    expect(service.resolved()).toBe('light'); // an explicit choice is not overridden
  });
});