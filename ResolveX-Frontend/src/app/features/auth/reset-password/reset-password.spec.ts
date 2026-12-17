import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthApi } from '../../../core/services/auth-api';
import { mockApiProviders } from '../../../testing/test-utils';
import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  let fixture: ComponentFixture<ResetPassword>;
  let component: ResetPassword;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResetPassword],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();
    fixture = TestBed.createComponent(ResetPassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('explains when the link has no email or token', () => {
    component.onSubmit();
    fixture.detectChanges();

    expect(component.validLink).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('This reset link is missing information');
    expect(spyOn(TestBed.inject(AuthApi), 'resetPassword')).not.toHaveBeenCalled();
  });
});
