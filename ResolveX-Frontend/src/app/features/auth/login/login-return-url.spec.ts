import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Login } from './login';

describe('Login return address', () => {
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([
          { path: 'login', children: [] },
          { path: 'employee/dashboard', children: [] },
          { path: 'employee/tickets', children: [] },
          { path: 'support/dashboard', children: [] },
          { path: 'admin/dashboard', children: [] },
          { path: 'admin/users', children: [] },
        ]),
        ...mockApiProviders,
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
  });

  // Opens /login with the given query, then signs in as `email`.
  const signInFrom = async (query: string, email: string): Promise<{ fixture: ComponentFixture<Login>; url: string }> => {
    await router.navigateByUrl(`/login${query}`);
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    fixture.componentInstance.form.setValue({ email, password: 'anything', rememberMe: false });
    fixture.componentInstance.onSubmit();
    await sleep();
    return { fixture, url: router.url };
  };

  it('goes back to the page the user wanted, when their role may open it', async () => {
    const { url } = await signInFrom('?returnUrl=%2Femployee%2Ftickets', 'employee@resolvex.dev');
    expect(url).toBe('/employee/tickets');
  });

  it('lets an admin continue to an admin page', async () => {
    const { url } = await signInFrom('?returnUrl=%2Fadmin%2Fusers', 'admin@resolvex.dev');
    expect(url).toBe('/admin/users');
  });

  it('goes to the dashboard instead when the role may not open that area', async () => {
    const { url } = await signInFrom('?returnUrl=%2Fadmin%2Fusers', 'support@resolvex.dev');
    expect(url).toBe('/support/dashboard');
  });

  it('ignores an address that points to another website', async () => {
    const { url } = await signInFrom('?returnUrl=%2F%2Fevil.com', 'employee@resolvex.dev');
    expect(url).toBe('/employee/dashboard');
  });

  it('goes to the dashboard when there is no returnUrl', async () => {
    const { url } = await signInFrom('', 'admin@resolvex.dev');
    expect(url).toBe('/admin/dashboard');
  });

  it('tells the user when their session expired', async () => {
    await router.navigateByUrl('/login?expired=true');
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Your session has expired.');
  });
});