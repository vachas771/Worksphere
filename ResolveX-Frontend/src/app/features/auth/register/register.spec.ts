import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MOCK_DEPARTMENTS } from '../../../mock-data/mock-departments';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Register } from './register';

describe('Register', () => {
  let fixture: ComponentFixture<Register>;
  let component: Register;
  let router: Router;
  let el: HTMLElement;

  const validValues = {
    fullName: 'Kabir Singh',
    email: 'kabir@resolvex.dev',
    departmentId: 4 as number | null,
    password: 'Str0ng!Pass',
    confirmPassword: 'Str0ng!Pass',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([{ path: 'login', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('is invalid when empty', () => {
    expect(component.form.invalid).toBe(true);
  });

  it('flags mismatched passwords at the group level', () => {
    component.form.patchValue({ password: 'Str0ng!Pass', confirmPassword: 'different' });
    expect(component.form.hasError('passwordMismatch')).toBe(true);

    component.form.patchValue({ confirmPassword: 'Str0ng!Pass' });
    expect(component.form.hasError('passwordMismatch')).toBe(false);
  });

  it('flags a weak password and explains why', () => {
    component.form.controls.password.setValue('abc');
    expect(component.form.controls.password.hasError('strongPassword')).toBe(true);
    expect(component.passwordHint()).toContain('a number');
  });

  it('updates the strength meter as the password changes', () => {
    component.form.controls.password.setValue('abc');
    expect(component.strength().label).toBe('Weak');

    component.form.controls.password.setValue('Str0ng!Pass');
    expect(component.strength().label).toBe('Strong');
  });

  it('loads departments into the dropdown', async () => {
    await sleep();
    fixture.detectChanges();
    // +1 for the placeholder option
    expect(el.querySelectorAll('select option').length).toBe(MOCK_DEPARTMENTS.length + 1);
  });

  it('registers and redirects to login with a success flag', async () => {
    component.form.setValue(validValues);
    expect(component.form.valid).toBe(true);

    component.onSubmit();
    await sleep();
    expect(router.url).toBe('/login?registered=true');
  });

  it('shows an error when the email is already registered', async () => {
    component.form.setValue({ ...validValues, email: 'employee@resolvex.dev' });
    component.onSubmit();
    await sleep();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('already exists');
  });
});