import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { HrRequests } from './hr-requests';

describe('HrRequests', () => {
  let fixture: ComponentFixture<HrRequests>;
  let el: HTMLElement;

  const create = (scope?: string) => {
    fixture = TestBed.createComponent(HrRequests);
    el = fixture.nativeElement as HTMLElement;
    if (scope !== undefined) fixture.componentRef.setInput('scope', scope);
    fixture.detectChanges();
  };

  const settle = async () => {
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
  };

  const tab = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('.rx-segment button')).find((b) => b.textContent?.includes(label))!;
  const firstRow = () => el.querySelector('tbody tr')?.textContent;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HrRequests],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'hr@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('opens on the New tab when the URL gives no scope', async () => {
    create();
    await settle();
    expect(tab('New').getAttribute('aria-pressed')).toBe('true');
    expect(firstRow()).toContain('TKT-1028');
  });

  it('follows the scope from the URL', async () => {
    create('completed');
    await settle();
    expect(tab('Completed').getAttribute('aria-pressed')).toBe('true');
    expect(firstRow()).toContain('TKT-1020');
  });

  it('falls back to New for an unknown scope', async () => {
    create('nonsense');
    await settle();
    expect(tab('New').getAttribute('aria-pressed')).toBe('true');
  });

  it('switches tabs locally and shows that tab\'s requests', async () => {
    create();
    await settle();

    tab('In progress').click();
    await settle();
    expect(tab('In progress').getAttribute('aria-pressed')).toBe('true');
    expect(tab('New').getAttribute('aria-pressed')).toBe('false');
    expect(firstRow()).toContain('TKT-1019');
  });

  it('follows the URL again when the input changes (linkedSignal)', async () => {
    create('approvals');
    await settle();
    tab('Completed').click();
    expect(fixture.componentInstance.current()).toBe('completed');

    fixture.componentRef.setInput('scope', 'active');
    fixture.detectChanges();
    expect(fixture.componentInstance.current()).toBe('active');
  });
});