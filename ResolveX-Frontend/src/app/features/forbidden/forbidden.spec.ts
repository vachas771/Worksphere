import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { mockApiProviders } from '../../testing/test-utils';
import { Forbidden } from './forbidden';

describe('Forbidden', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Forbidden],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();
  });

  const render = () => {
    const fixture = TestBed.createComponent(Forbidden);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('sends a visitor to the sign-in page', () => {
    const el = render();
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/login');
    expect(el.textContent).toContain('Sign in with an account');
  });

  it('names the signed-in role and links to that role\'s dashboard', async () => {
    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'support@resolvex.dev', password: 'x', rememberMe: false }),
    );
    const el = render();
    expect(el.textContent).toContain('IT Support');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/support/dashboard');
  });
});