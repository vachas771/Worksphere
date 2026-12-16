import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { ApiError } from '../../../core/api/api-error';
import { AuthService } from '../../../core/services/auth.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Register } from './register';

describe('Register server errors', () => {
  it('shows the server\'s message under the field, and clears it when the user edits it', async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([{ path: 'login', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    spyOn(TestBed.inject(AuthService), 'register').and.returnValue(
      throwError(() => new ApiError('validation', 400, 'Please correct the highlighted fields.', { email: ['This email domain is not allowed.'] })),
    );

    const fixture = TestBed.createComponent(Register);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.form.setValue({
      fullName: 'Kabir Singh', email: 'kabir@blocked.test', departmentId: 4, password: 'Str0ng!Pass', confirmPassword: 'Str0ng!Pass',
    });
    component.onSubmit();
    await sleep();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.form.controls.email.hasError('server')).toBe(true);
    expect(el.querySelector('#email-error')?.textContent).toContain('This email domain is not allowed.');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Please correct the highlighted fields.');

    component.form.controls.email.setValue('kabir@resolvex.dev');
    expect(component.form.controls.email.hasError('server')).toBe(false);
  });
});