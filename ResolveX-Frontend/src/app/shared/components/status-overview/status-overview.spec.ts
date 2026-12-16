import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatusCount } from '../../../models/dashboard.model';
import { StatusOverview } from './status-overview';

const COUNTS: StatusCount[] = [
  { status: 'created', count: 2, percent: 50 },
  { status: 'resolved', count: 2, percent: 50 },
];

describe('StatusOverview', () => {
  let fixture: ComponentFixture<StatusOverview>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StatusOverview] }).compileComponents();
    fixture = TestBed.createComponent(StatusOverview);
    el = fixture.nativeElement as HTMLElement;
  });

  it('computes the total in ngOnChanges', () => {
    fixture.componentRef.setInput('counts', COUNTS);
    fixture.detectChanges();
    expect(fixture.componentInstance.total).toBe(4);
  });

  it('renders one row per status with an accessible progress bar', () => {
    fixture.componentRef.setInput('counts', COUNTS);
    fixture.detectChanges();
    expect(el.querySelectorAll('li').length).toBe(2);
    expect(el.querySelector('[role="progressbar"]')?.getAttribute('aria-label')).toContain('Created: 2 of 4');
  });

  it('shows an empty message when there are no tickets', () => {
    fixture.componentRef.setInput('counts', [{ status: 'created', count: 0, percent: 0 }]);
    fixture.detectChanges();
    expect(el.textContent).toContain('No tickets yet.');
    expect(el.querySelector('li')).toBeNull();
  });
});