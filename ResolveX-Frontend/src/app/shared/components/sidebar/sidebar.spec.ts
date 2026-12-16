import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavItem } from '../../../models/nav.model';
import { Sidebar } from './sidebar';

const ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: 'bi-speedometer2', route: '/a' },
  { label: 'Tickets', icon: 'bi-ticket-perforated', route: '/b' },
];

describe('Sidebar', () => {
  let fixture: ComponentFixture<Sidebar>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Sidebar);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('items', ITEMS);
    fixture.componentRef.setInput('portalName', 'Test Portal');
    fixture.detectChanges();
  });

  it('renders one link per item and the portal name', () => {
    expect(el.querySelectorAll('nav a.rx-sidebar__link').length).toBe(2);
    expect(el.querySelector('.rx-sidebar__portal')?.textContent).toContain('Test Portal');
  });

  it('is closed by default and has no backdrop', () => {
    expect(el.querySelector('.rx-sidebar.is-open')).toBeNull();
    expect(el.querySelector('.rx-backdrop')).toBeNull();
  });

  it('shows the backdrop when open and asks to close when it is clicked', () => {
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    expect(el.querySelector('.rx-sidebar.is-open')).not.toBeNull();

    let closes = 0;
    fixture.componentInstance.closeRequested.subscribe(() => closes++);
    (el.querySelector('.rx-backdrop') as HTMLElement).click();
    expect(closes).toBe(1);
  });

  it('emits logoutClicked when Log out is pressed', () => {
    let logouts = 0;
    fixture.componentInstance.logoutClicked.subscribe(() => logouts++);
    (el.querySelector('.rx-sidebar__logout') as HTMLButtonElement).click();
    expect(logouts).toBe(1);
  });
});