import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { THEME_STORAGE_KEY } from '../../core/services/theme.service';
import { mockApiProviders } from '../../testing/test-utils';
import { Profile } from './profile';

describe('Profile', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({ imports: [Profile], providers: [provideRouter([]), ...mockApiProviders] }).compileComponents();
    await firstValueFrom(TestBed.inject(AuthService).login({ email: 'hr@resolvex.dev', password: 'x', rememberMe: false }));
  });
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-bs-theme');
  });

  const render = () => {
    const fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  };

  it('shows the signed-in person\'s details', () => {
    const { el } = render();
    const text = (el.textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain('Rohan Mehta');
    expect(text).toContain('hr@resolvex.dev');
    expect(text).toContain('HR / Administration');
    expect(text).toContain('Human Resources');
    expect(el.querySelector('.rx-profile__avatar')?.textContent?.trim()).toBe('RM');
  });

  it('applies and saves the chosen theme', () => {
    const { fixture, el } = render();
    (el.querySelector('#theme-dark') as HTMLInputElement).click();
    fixture.detectChanges();

    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect((el.querySelector('#theme-dark') as HTMLInputElement).checked).toBe(true);
  });

  it('signs out through AuthService.signOut', () => {
    const signOut = spyOn(TestBed.inject(AuthService), 'signOut').and.resolveTo();
    const { el } = render();
    (el.querySelector('button.btn-outline-danger') as HTMLButtonElement).click();
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});