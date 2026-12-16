import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { mockApiProviders, sleep } from '../../testing/test-utils';
import { AssignedTickets } from './assigned-tickets/assigned-tickets';
import { ResolutionHistory } from './resolution-history/resolution-history';
import { TicketQueue } from './ticket-queue/ticket-queue';

const cases: { name: string; component: Type<unknown>; heading: string; firstId: string }[] = [
  { name: 'TicketQueue', component: TicketQueue, heading: 'Ticket Queue', firstId: 'TKT-1041' },
  { name: 'AssignedTickets', component: AssignedTickets, heading: 'Assigned Tickets', firstId: 'TKT-1003' },
  { name: 'ResolutionHistory', component: ResolutionHistory, heading: 'Resolution History', firstId: 'TKT-1032' },
];

describe('support list pages', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: cases.map((c) => c.component),
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'support@resolvex.dev', password: 'x', rememberMe: false }),
    );
  });

  cases.forEach(({ name, component, heading, firstId }) => {
    it(`${name} shows its heading and the right first ticket`, async () => {
      const fixture = TestBed.createComponent(component);
      const el = fixture.nativeElement as HTMLElement;
      fixture.detectChanges();
      for (let i = 0; i < 2; i++) {
        await sleep();
        fixture.detectChanges();
      }
      expect(el.querySelector('h1')?.textContent).toContain(heading);
      expect(el.querySelector('tbody tr')?.textContent).toContain(firstId);
    });
  });
});