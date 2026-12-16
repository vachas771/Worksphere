import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../services/user.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { ManageUsers } from './manage-users';

describe('ManageUsers', () => {
  let fixture: ComponentFixture<ManageUsers>;
  let component: ManageUsers;
  let el: HTMLElement;

  // Spies on services must be installed BEFORE create(): loading starts at once.
  const create = () => {
    fixture = TestBed.createComponent(ManageUsers);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };

  // 1) flush effects (the signal -> stream bridge), 2) let the mock "network" answer, 3) render, repeat once.
  const settle = async () => {
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
  };

  const rows = () => el.querySelectorAll('tbody tr');
  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');
  const byLabel = (label: string) => el.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement | null;
  const confirmButton = () => el.querySelector('button[aria-label^="Confirm"]') as HTMLButtonElement;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ManageUsers],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first, then the first page sorted by name', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();

    await settle();
    expect(rows().length).toBe(5);
    expect(rows()[0].textContent).toContain('Aarav Sharma');
    expect(text()).toContain('Showing 1–5 of 11');
  });

  it('filters by role straight away', async () => {
    create();
    await settle();
    component.filters.controls.role.setValue('hr');
    await settle();
    expect(rows().length).toBe(3);
  });

  it('waits for the user to stop typing before searching', async () => {
    create();
    await settle();

    component.filters.controls.search.setValue('sales');
    await sleep(100);
    expect(component.criteria().search).toBe(''); // still inside the 300 ms window

    await sleep(300);
    await settle();
    expect(component.criteria().search).toBe('sales');
    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('Kavya Iyer');
  });

  it('sorts by a column and announces it with aria-sort', async () => {
    create();
    await settle();
    const header = Array.from(el.querySelectorAll<HTMLButtonElement>('th button')).find((b) => b.textContent?.includes('Role'))!;
    header.click();
    await settle();
    expect(header.closest('th')?.getAttribute('aria-sort')).toBe('descending');
    expect(rows()[0].textContent).toContain('Neha Verma'); // admin comes first when descending
  });

  it('adds a user through the form', async () => {
    create();
    await settle();

    component.openAdd();
    fixture.detectChanges();
    expect(el.querySelector('#user-form-title')?.textContent).toContain('Add user');

    component.form.setValue({ fullName: 'Divya Menon', email: 'divya@resolvex.dev', role: 'support', departmentId: 1 });
    component.onSubmit();
    await settle();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Divya Menon was added.');
    expect(el.querySelector('#user-form-title')).toBeNull(); // the form closes
    expect(text()).toContain('Showing 1–5 of 12');
  });

  it('does not submit an invalid form and shows the problems', async () => {
    create();
    await settle();
    component.openAdd();
    fixture.detectChanges();

    component.onSubmit();
    fixture.detectChanges();
    expect(text()).toContain('Enter a name of 2 to 60 characters.');
    expect(text()).toContain('Enter a valid email address.');
    expect(text()).toContain('Please select a department.');
  });

  it('shows a server-side error (duplicate email) inside the form', async () => {
    create();
    await settle();
    component.openAdd();
    component.form.setValue({ fullName: 'Copy Cat', email: 'hr@resolvex.dev', role: 'employee', departmentId: 1 });
    component.onSubmit();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('already exists');
  });

  it('asks before deactivating, then deactivates', async () => {
    create();
    await settle();

    byLabel('Deactivate Kavya Iyer')!.click();
    fixture.detectChanges();
    expect(text()).toContain('Deactivate this account?');
    expect(el.querySelector('.rx-state--inactive')).toBeNull(); // nothing happened yet

    confirmButton().click();
    await settle();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Kavya Iyer was deactivated.');
    expect(el.querySelector('.rx-state--inactive')).not.toBeNull();
    expect(byLabel('Activate Kavya Iyer')).not.toBeNull();
  });

  it('reactivates a deactivated user', async () => {
    create();
    await settle();
    byLabel('Deactivate Kavya Iyer')!.click();
    fixture.detectChanges();
    confirmButton().click();
    await settle();

    byLabel('Activate Kavya Iyer')!.click();
    await settle();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Kavya Iyer was activated.');
  });

  it('protects the signed-in admin: no deactivate button and a locked role', async () => {
    create();
    await settle();
    component.filters.controls.role.setValue('admin');
    await settle();

    expect(rows().length).toBe(1);
    expect(rows()[0].textContent).toContain('You');
    expect(byLabel('Deactivate Neha Verma')).toBeNull();

    byLabel('Edit Neha Verma')!.click();
    fixture.detectChanges();
    expect((el.querySelector('#user-role') as HTMLSelectElement).disabled).toBe(true);
    expect(text()).toContain('You cannot change your own role.');
  });

  it('edits an existing user', async () => {
    create();
    await settle();
    byLabel('Edit Kavya Iyer')!.click();
    fixture.detectChanges();
    expect((el.querySelector('#user-name') as HTMLInputElement).value).toBe('Kavya Iyer');

    component.form.patchValue({ role: 'support', departmentId: 1 });
    component.onSubmit();
    await settle();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Kavya Iyer was updated.');
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(UserService), 'queryUsers').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});