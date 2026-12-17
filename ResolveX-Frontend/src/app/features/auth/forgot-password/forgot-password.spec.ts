import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthApi } from '../../../core/services/auth-api';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
  let fixture: ComponentFixture<ForgotPassword>;
  let component: ForgotPassword;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPassword],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();
    fixture = TestBed.createComponent(ForgotPassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('does not send when the email is invalid', () => {
    component.form.controls.email.setValue('nope');
    component.onSubmit();
    expect(component.sent()).toBe(false);
    expect(component.form.controls.email.touched).toBe(true);
  });

  it('shows the confirmation after a valid submit', async () => {
    component.form.controls.email.setValue('employee@resolvex.dev');
    component.onSubmit();
    await sleep();
    fixture.detectChanges();
    expect(component.sent()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('reset instructions are on their way');
  });

  it('shows a useful error when the reset request fails', async () => {
    spyOn(TestBed.inject(AuthApi), 'requestPasswordReset').and.returnValue(throwError(() => new Error('Try again later.')));
    component.form.controls.email.setValue('employee@resolvex.dev');
    component.onSubmit();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Try again later.');
    expect(component.submitting()).toBe(false);
  });
});