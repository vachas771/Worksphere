import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { mockApiProviders } from '../testing/test-utils';
import { CreateTicket } from './employee/create-ticket/create-ticket';
import { Departments } from './admin/departments/departments';

describe('unsaved-changes contract on forms', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CreateTicket, Departments],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();
  });

  it('Create Ticket: clean until the user types or attaches a file', () => {
    const page = TestBed.createComponent(CreateTicket).componentInstance;
    expect(page.hasChanges()).toBe(false);

    page.form.controls.title.setValue('Laptop broken');
    page.form.controls.title.markAsDirty(); // what a real keystroke does
    expect(page.hasChanges()).toBe(true);
  });

  it('Create Ticket: a chosen file counts as a change', () => {
    const page = TestBed.createComponent(CreateTicket).componentInstance;
    page.addFiles([new File(['x'], 'a.png')]);
    expect(page.hasChanges()).toBe(true);
  });

  it('Departments: only an open, edited form counts', () => {
    const page = TestBed.createComponent(Departments).componentInstance;
    expect(page.hasChanges()).toBe(false);

    page.openAdd();
    expect(page.hasChanges()).toBe(false); // open but untouched

    page.addEmail(); // adding a row marks the form dirty
    expect(page.hasChanges()).toBe(true);

    page.closeForm();
    expect(page.hasChanges()).toBe(false);
  });
});