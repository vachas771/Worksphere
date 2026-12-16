import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PageHeader } from './page-header';

describe('PageHeader', () => {
  let fixture: ComponentFixture<PageHeader>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PageHeader] }).compileComponents();
    fixture = TestBed.createComponent(PageHeader);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('title', 'My Tickets');
  });

  it('renders the title', () => {
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain('My Tickets');
  });

  it('hides the button when there is no actionLabel', () => {
    fixture.detectChanges();
    expect(el.querySelector('button')).toBeNull();
  });

  it('emits the action event when the button is clicked', () => {
    fixture.componentRef.setInput('actionLabel', 'Create Ticket');
    fixture.detectChanges();

    let emitted = 0;
    fixture.componentInstance.action.subscribe(() => emitted++);

    el.querySelector('button')!.click();
    expect(emitted).toBe(1);
  });
});