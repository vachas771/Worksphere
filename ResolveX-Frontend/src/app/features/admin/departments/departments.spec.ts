import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DepartmentService } from '../../../services/department.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Departments } from './departments';

describe('Departments', () => {
  let fixture: ComponentFixture<Departments>;
  let component: Departments;
  let el: HTMLElement;

  // Spies on services must be installed BEFORE create(): loading starts at once.
  const create = () => {
    fixture = TestBed.createComponent(Departments);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };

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
  const rowFor = (name: string) => component.lastRows()!.find((r) => r.name === name)!;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Departments],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first, then every department with its counts', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();

    await settle();
    expect(rows().length).toBe(8);
    const cells = rows()[0].querySelectorAll('td');
    expect(cells[0].textContent).toContain('Information Technology');
    expect(cells[1].textContent?.trim()).toBe('3');
    expect(cells[2].textContent?.trim()).toBe('6');
  });

  it('explains why a department in use cannot be deactivated', async () => {
    create();
    await settle();
    expect(text()).toContain('still has 3 active users and 6 active categories');
    expect(byLabel('Deactivate Information Technology')).toBeNull();
  });

  it('asks before deactivating an unused department, then deactivates it', async () => {
    create();
    await settle();

    byLabel('Deactivate Legal')!.click();
    fixture.detectChanges();
    expect(text()).toContain('Deactivate this department?');
    expect(el.querySelector('.rx-state--inactive')).toBeNull(); // nothing happened yet

    confirmButton().click();
    await settle();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Legal was deactivated.');
    expect(el.querySelector('.rx-state--inactive')).not.toBeNull();
    expect(byLabel('Activate Legal')).not.toBeNull();
  });

  it('adds a department with notification emails (FormArray)', async () => {
    create();
    await settle();

    component.openAdd();
    fixture.detectChanges();
    component.addEmail();
    fixture.detectChanges();
    expect(el.querySelectorAll('input[type="email"]').length).toBe(1);

    component.form.controls.name.setValue('Research');
    component.form.controls.emails.at(0).setValue('Research@ResolveX.dev');
    component.onSubmit();
    await settle();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Research was added.');
    expect(el.querySelector('#dept-form-title')).toBeNull(); // the form closes
    expect(rows().length).toBe(9);
  });

  it('adds and removes email rows, up to the limit', async () => {
    create();
    await settle();
    component.openAdd();
    fixture.detectChanges();

    for (let i = 0; i < 6; i++) component.addEmail(); // the sixth is ignored
    fixture.detectChanges();
    expect(component.form.controls.emails.length).toBe(5);
    expect((el.querySelector('button[aria-describedby="emails-help"]') as HTMLButtonElement).disabled).toBe(true);

    byLabel('Remove notification email 5')!.click();
    fixture.detectChanges();
    expect(component.form.controls.emails.length).toBe(4);
  });

  it('flags duplicate emails and badly formed ones', async () => {
    create();
    await settle();
    component.openAdd();
    component.addEmail();
    component.addEmail();
    component.form.controls.name.setValue('Research');
    component.form.controls.emails.at(0).setValue('a@x.com');
    component.form.controls.emails.at(1).setValue('A@x.com');
    expect(component.form.controls.emails.hasError('duplicateValues')).toBe(true);

    component.form.controls.emails.at(1).setValue('nope');
    expect(component.form.controls.emails.at(1).hasError('strictEmail')).toBe(true);

    component.onSubmit();
    fixture.detectChanges();
    expect(text()).toContain('Enter a valid email address.');
    expect(rows().length).toBe(8); // nothing was saved
  });

  it('refuses a name that is already taken, but not a department\'s own name', async () => {
    create();
    await settle();

    component.openAdd();
    component.form.controls.name.setValue('finance');
    expect(component.form.controls.name.hasError('uniqueName')).toBe(true);
    component.onSubmit();
    fixture.detectChanges();
    expect(text()).toContain('A department with this name already exists.');

    component.openEdit(rowFor('Finance'));
    expect(component.form.controls.name.value).toBe('Finance');
    expect(component.form.controls.name.valid).toBe(true);
  });

  it('fills the form with the existing emails when editing', async () => {
    create();
    await settle();
    component.openEdit(rowFor('Human Resources'));
    fixture.detectChanges();
    expect(el.querySelectorAll('input[type="email"]').length).toBe(2);
    expect((el.querySelector('#dept-name') as HTMLInputElement).value).toBe('Human Resources');
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(DepartmentService), 'getDepartmentRows').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});