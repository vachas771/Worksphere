import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { MOCK_USERS } from '../../../mock-data/mock-users';
import { CategoryService } from '../../../services/category.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Categories } from './categories';

describe('Categories', () => {
  let fixture: ComponentFixture<Categories>;
  let component: Categories;
  let el: HTMLElement;

  const create = () => {
    fixture = TestBed.createComponent(Categories);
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
      imports: [Categories],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first, then every category with its ticket count', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();

    await settle();
    expect(rows().length).toBe(10);
    expect(rows()[0].textContent).toContain('Hardware');
    expect(rows()[0].querySelectorAll('td')[4].textContent?.trim()).toBe('4');
  });

  it('shows which categories need approval', async () => {
    create();
    await settle();
    const furniture = Array.from(rows()).find((r) => r.textContent?.includes('Furniture'))!;
    expect(furniture.textContent).toContain('Approval required');
  });

  it('adds a category through the form', async () => {
    create();
    await settle();

    component.openAdd();
    fixture.detectChanges();
    component.form.patchValue({ name: 'Mobile devices', icon: 'bi-phone', team: 'it', department: 'Information Technology' });
    component.onSubmit();
    await settle();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Mobile devices was added.');
    expect(el.querySelector('#cat-form-title')).toBeNull(); // the form closes
    expect(rows().length).toBe(11);
  });

  it('only lets HR categories require approval (the checkbox follows the team)', async () => {
    create();
    await settle();
    component.openAdd();
    fixture.detectChanges();

    const approval = component.form.controls.requiresApproval;
    expect(approval.disabled).toBe(true); // the default team is IT
    expect(text()).toContain('Only HR and Administration categories have an approval step.');

    component.form.controls.team.setValue('hr');
    expect(approval.enabled).toBe(true);

    approval.setValue(true);
    component.form.controls.team.setValue('it');
    expect(approval.disabled).toBe(true);
    expect(approval.value).toBe(false); // switched off with the team
  });

  it('locks the team of a category that already has tickets', async () => {
    create();
    await settle();

    component.openEdit(rowFor('Hardware'));
    fixture.detectChanges();
    expect(component.form.controls.team.disabled).toBe(true);
    expect(text()).toContain('already has 4 ticket(s)');

    component.openAdd();
    expect(component.form.controls.team.enabled).toBe(true);
  });

  it('refuses a name that is already taken, but not a category\'s own name', async () => {
    create();
    await settle();

    component.openAdd();
    component.form.controls.name.setValue('hardware');
    expect(component.form.controls.name.hasError('uniqueName')).toBe(true);

    component.openEdit(rowFor('Hardware'));
    expect(component.form.controls.name.valid).toBe(true);
  });

  it('does not submit an invalid form and shows the problems', async () => {
    create();
    await settle();
    component.openAdd();
    fixture.detectChanges();

    component.onSubmit();
    fixture.detectChanges();
    expect(text()).toContain('Enter a name of 2 to 40 characters.');
    expect(text()).toContain('Please select a department.');
    expect(rows().length).toBe(10);
  });

  it('asks before deactivating, then deactivates', async () => {
    create();
    await settle();

    byLabel('Deactivate Printers')!.click();
    fixture.detectChanges();
    expect(text()).toContain('Hide from new tickets?');
    expect(el.querySelector('.rx-state--inactive')).toBeNull();

    confirmButton().click();
    await settle();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Printers was deactivated.');
    expect(el.querySelector('.rx-state--inactive')).not.toBeNull();
    expect(byLabel('Activate Printers')).not.toBeNull();
  });

  it('explains why the last active category of a team cannot be deactivated', async () => {
    create();
    await settle();
    const neha = MOCK_USERS[3];
    const service = TestBed.inject(CategoryService);
    for (const id of [7, 8, 9]) await firstValueFrom(service.setActive(id, false, neha)); // three of four HR categories

    component.retry();
    await settle();
    expect(text()).toContain('Each team needs at least one active category');
    expect(byLabel('Deactivate Electricity and AC')).toBeNull();
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(CategoryService), 'getRows').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});