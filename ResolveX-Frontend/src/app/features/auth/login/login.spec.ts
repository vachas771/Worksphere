import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let component: Login;
  let router: Router;
  let el: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([{ path: 'employee/dashboard', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('is invalid when empty', () => {
    expect(component.form.invalid).toBe(true);
  });

  it('shows required messages after a failed submit', () => {
    component.onSubmit();
    fixture.detectChanges();
    expect(el.textContent).toContain('Email is required.');
    expect(el.textContent).toContain('Password is required.');
  });

  it('rejects a badly formatted email', () => {
    component.form.controls.email.setValue('not-an-email');
    expect(component.form.controls.email.hasError('strictEmail')).toBe(true);
  });

  it('toggles password visibility', () => {
    const input = el.querySelector('#password') as HTMLInputElement;
    expect(input.type).toBe('password');

    (el.querySelector('button[aria-pressed]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(input.type).toBe('text');
  });

  it('fills the email from a demo chip', () => {
    component.fillDemo('hr@resolvex.dev');
    expect(component.form.controls.email.value).toBe('hr@resolvex.dev');
  });

  it('navigates to the employee dashboard after a successful login', async () => {
    component.form.setValue({ email: 'employee@resolvex.dev', password: 'anything', rememberMe: false });
    component.onSubmit();
    await sleep();
    expect(router.url).toBe('/employee/dashboard');
  });

  it('shows an error for an unknown account', async () => {
    component.form.setValue({ email: 'nobody@resolvex.dev', password: 'anything', rememberMe: false });
    component.onSubmit();
    await sleep();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Invalid email or password.');
    expect(component.submitting()).toBe(false);
  });

  it('navigates to the employee dashboard after a successful login', async () => {
  component.form.setValue({ email: 'employee@resolvex.dev', password: 'anything', rememberMe: false });
  component.onSubmit();
  await sleep();
  expect(router.url).toBe('/employee/dashboard');
  });
});