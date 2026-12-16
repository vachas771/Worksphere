import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { TicketService } from '../../../services/ticket.service';
import { ATTACHMENT_RULES } from '../../../shared/validators/file.validators';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { CreateTicket } from './create-ticket';
import { CategoryStore } from '../../../services/category-store';

describe('CreateTicket', () => {
  let fixture: ComponentFixture<CreateTicket>;
  let component: CreateTicket;
  let el: HTMLElement;

  const file = (name: string, bytes = 10) => new File([new Uint8Array(bytes)], name);

  const settle = async () => {
    await sleep();
    fixture.detectChanges();
  };

  const fillValid = () => {
    component.form.patchValue({
      title: 'Laptop will not start',
      description: 'The laptop shows a black screen after the logo appears.',
      department: 'Information Technology',
      priority: 'high',
    });
    component.form.controls.categoryId.setValue(1);
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CreateTicket],
      providers: [provideRouter([{ path: 'employee/tickets', children: [] }]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'employee@resolvex.dev', password: 'x', rememberMe: false }),
    );

    fixture = TestBed.createComponent(CreateTicket);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('starts invalid with the category list disabled', () => {
    expect(component.form.invalid).toBe(true);
    expect(component.form.controls.categoryId.disabled).toBe(true);
  });

  it('builds the department list from the categories', async () => {
    await settle();
    expect(component.departments()).toEqual(['Information Technology', 'Human Resources', 'Administration']);
  });

  it('enables the category list and filters it by department', async () => {
    await settle();
    component.form.controls.department.setValue('Human Resources');
    expect(component.form.controls.categoryId.enabled).toBe(true);
    expect(component.availableCategories().map((c) => c.name)).toEqual(['Employee ID Card']);

    component.form.controls.department.setValue('Administration');
    expect(component.availableCategories().length).toBe(3);
  });

  it('forgets the chosen category when the department changes', () => {
    component.form.controls.department.setValue('Information Technology');
    component.form.controls.categoryId.setValue(1);
    component.form.controls.department.setValue('Human Resources');
    expect(component.form.controls.categoryId.value).toBeNull();
  });

  it('rejects a whitespace-only title', () => {
    component.form.controls.title.setValue('        ');
    expect(component.form.controls.title.hasError('notBlank')).toBe(true);
  });

  it('keeps good files and flags bad ones', () => {
    component.addFiles([file('notes.pdf'), file('setup.exe')]);
    expect(component.attachments.length).toBe(2);
    expect(component.attachments.at(0).valid).toBe(true);
    expect(component.attachments.at(1).hasError('fileType')).toBe(true);

    component.removeFile(1);
    expect(component.attachments.length).toBe(1);
  });

  it('is invalid while a bad file is attached', () => {
    fillValid();
    expect(component.form.valid).toBe(true);

    component.addFiles([file('huge.pdf', ATTACHMENT_RULES.maxBytes + 1)]);
    expect(component.form.invalid).toBe(true);

    component.removeFile(0);
    expect(component.form.valid).toBe(true);
  });

  it('rejects more files than allowed', () => {
    component.addFiles(Array.from({ length: ATTACHMENT_RULES.maxFiles + 1 }, (_, i) => file(`f${i}.png`)));
    expect(component.attachments.hasError('maxItems')).toBe(true);
  });

  it('lists each attached file on the page', () => {
    component.addFiles([file('a.png'), file('b.png')]);
    fixture.detectChanges();
    expect(el.querySelectorAll('.rx-file').length).toBe(2);
  });

  it('does not submit an invalid form', () => {
    const create = spyOn(TestBed.inject(TicketService), 'createTicket');
    component.onSubmit();
    expect(create).not.toHaveBeenCalled();
    expect(component.submitAttempted()).toBe(true);
    expect(component.form.controls.title.touched).toBe(true);
  });

  it('creates the ticket and goes to My Tickets', async () => {
    fillValid();
    component.onSubmit();
    await sleep();
    expect(TestBed.inject(Router).url).toBe('/employee/tickets?created=TKT-1047');
  });
  it('offers only active categories', async () => {
    TestBed.inject(CategoryStore).update(5, { active: false }); // Printers

    // A second form, created AFTER the change, loads the categories again.
    const second = TestBed.createComponent(CreateTicket);
    second.detectChanges();
    await sleep();
    second.componentInstance.form.controls.department.setValue('Information Technology');

    const names = second.componentInstance.availableCategories().map((c) => c.name);
    expect(names).not.toContain('Printers');
    expect(names.length).toBe(5);
  });
});