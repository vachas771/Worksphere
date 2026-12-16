import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketHistoryEntry } from '../../../models/ticket-activity.model';
import { HistoryTimeline } from './history-timeline';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const ENTRIES: TicketHistoryEntry[] = [
  { id: 1, ticketId: 'T', action: 'created', actor: 'Aarav Sharma', at: hoursAgo(10), toStatus: 'created' },
  { id: 3, ticketId: 'T', action: 'status-changed', actor: 'Priya Nair', at: hoursAgo(1), fromStatus: 'assigned', toStatus: 'in-progress', note: 'Working on it' },
  { id: 2, ticketId: 'T', action: 'assigned', actor: 'Priya Nair', at: hoursAgo(5), toStatus: 'assigned' },
];

describe('HistoryTimeline', () => {
  let fixture: ComponentFixture<HistoryTimeline>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HistoryTimeline] }).compileComponents();
    fixture = TestBed.createComponent(HistoryTimeline);
    el = fixture.nativeElement as HTMLElement;
  });

  it('lists the newest entry first', () => {
    fixture.componentRef.setInput('entries', ENTRIES);
    fixture.detectChanges();
    const items = el.querySelectorAll('li');
    expect(items.length).toBe(3);
    expect(items[0].textContent).toContain('Status changed');
    expect(items[2].textContent).toContain('Ticket created');
  });

  it('spells out a status change and shows the note', () => {
    fixture.componentRef.setInput('entries', ENTRIES);
    fixture.detectChanges();
    const first = el.querySelector('li')!.textContent!.replace(/\s+/g, ' ');
    expect(first).toContain('from Assigned to In Progress');
    expect(first).toContain('Working on it');
  });

  it('gives each entry a machine-readable time', () => {
    fixture.componentRef.setInput('entries', ENTRIES);
    fixture.detectChanges();
    expect(el.querySelector('time')?.getAttribute('datetime')).toBe(ENTRIES[1].at);
  });

  it('says so when there is no activity', () => {
    fixture.componentRef.setInput('entries', []);
    fixture.detectChanges();
    expect(el.textContent).toContain('No activity recorded yet');
  });
});