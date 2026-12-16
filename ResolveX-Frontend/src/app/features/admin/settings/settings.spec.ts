import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { SettingsService } from '../../../services/settings.service';
import { SettingsStore } from '../../../services/settings-store';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Settings } from './settings';

describe('Settings', () => {
  let fixture: ComponentFixture<Settings>;
  let component: Settings;
  let el: HTMLElement;

  const create = () => {
    fixture = TestBed.createComponent(Settings);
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

  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');
  const hours = (i: number) => component.slaRows.at(i).controls.hours;
  const inputValues = () => Array.from(el.querySelectorAll<HTMLInputElement>('input[type="number"]')).map((i) => i.value);

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Settings],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'admin@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  it('shows the loader first, then the four saved targets', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();

    await settle();
    expect(inputValues()).toEqual(['4', '8', '24', '72']);
    expect(text()).toContain('Saved: 4h');
    expect(component.hasChanges()).toBe(false);
  });

  it('notices unsaved changes and can discard them', async () => {
    create();
    await settle();
    expect(text()).not.toContain('unsaved changes');

    hours(0).setValue(2);
    fixture.detectChanges();
    expect(component.hasChanges()).toBe(true);
    expect(text()).toContain('You have unsaved changes.');

    component.discard();
    fixture.detectChanges();
    expect(hours(0).value).toBe(4);
    expect(component.hasChanges()).toBe(false);
  });

  it('warns before the tab closes, but only while there are unsaved changes', async () => {
    create();
    await settle();

    // Call the handler directly. Dispatching a real beforeunload on `window`
    // can make Karma's browser reload the whole test page.
    const quiet = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;
    component.onBeforeUnload(quiet);
    expect(quiet.defaultPrevented).toBe(false);

    hours(1).setValue(7);
    const warned = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;
    component.onBeforeUnload(warned);
    expect(warned.defaultPrevented).toBe(true);
  });
  
  it('flags targets that are out of order (array-level validator)', async () => {
    create();
    await settle();

    hours(1).setValue(3); // High shorter than Critical
    hours(1).markAsDirty();
    fixture.detectChanges();
    expect(component.slaRows.hasError('slaOrder')).toBe(true);
    expect(text()).toContain('Critical must have a shorter target than High.');
  });

  it('flags decimals and blanks on a single row', async () => {
    create();
    await settle();

    hours(2).setValue(2.5);
    expect(hours(2).hasError('wholeNumber')).toBe(true);

    hours(2).setValue(null);
    hours(2).markAsTouched();
    fixture.detectChanges();
    expect(hours(2).hasError('required')).toBe(true);
    expect(text()).toContain('Enter a whole number of hours from 1 to 720.');
  });

  it('does not save an invalid form', async () => {
    create();
    await settle();
    const save = spyOn(TestBed.inject(SettingsService), 'saveSlaTargets');

    hours(1).setValue(3);
    component.onSubmit();
    expect(save).not.toHaveBeenCalled();
    expect(hours(1).touched).toBe(true);
  });

  it('saves valid targets, clears the unsaved notice and updates the store', async () => {
    create();
    await settle();

    hours(0).setValue(3);
    component.onSubmit();
    await settle();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('SLA targets saved');
    expect(component.hasChanges()).toBe(false);
    expect(text()).toContain('Saved: 3h');
    expect(TestBed.inject(SettingsStore).slaTargets().critical).toBe(3);
  });

  it('shows a server-side error without losing the form', async () => {
    create();
    await settle();
    spyOn(TestBed.inject(SettingsService), 'saveSlaTargets').and.returnValue(throwError(() => new Error('Could not save.')));

    hours(0).setValue(3);
    component.onSubmit();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Could not save.');
    expect(component.hasChanges()).toBe(true);
  });

  it('restores the defaults into the form without saving them', async () => {
    create();
    await settle();
    hours(0).setValue(3);
    component.onSubmit();
    await settle(); // saved: critical = 3

    component.restoreDefaults();
    fixture.detectChanges();
    expect(inputValues()).toEqual(['4', '8', '24', '72']);
    expect(component.hasChanges()).toBe(true); // still unsaved
    expect(TestBed.inject(SettingsStore).slaTargets().critical).toBe(3);
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(SettingsService), 'getSlaTargets').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Server down');
    expect(el.querySelector('[role="alert"] button')).not.toBeNull();
  });
});