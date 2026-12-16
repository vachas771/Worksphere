import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
import { mockApiProviders } from '../../../testing/test-utils';
import { Navbar } from './navbar';

describe('Navbar theme toggle', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [Navbar], providers: [provideRouter([]), ...mockApiProviders] }).compileComponents();
  });
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-bs-theme');
  });

  it('switches the whole page between light and dark, and renames itself', () => {
    TestBed.inject(ThemeService).set('light');
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button[aria-label$="theme"]') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Switch to dark theme');

    button.click();
    fixture.detectChanges();
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
    expect(button.getAttribute('aria-label')).toBe('Switch to light theme');
  });
});