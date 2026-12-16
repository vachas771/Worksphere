import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LoadState } from '../../../models/load-state.model';
import { SupportDashboard } from '../../../models/support.model';
import { SupportService } from '../../../services/support.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { SlaBadge } from '../../../shared/components/sla-badge/sla-badge';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { StatusOverview } from '../../../shared/components/status-overview/status-overview';
import { withLoadState } from '../../../shared/utils/load-state';

const LOADING: LoadState<SupportDashboard> = { status: 'loading' };

@Component({
  selector: 'app-support-dashboard',
  imports: [RouterLink, PageHeader, StatCard, StatusBadge, PriorityBadge, SlaBadge, StatusOverview, Loader],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly support = inject(SupportService);

  readonly quickLinks = [
    { label: 'Ticket Queue', description: 'Pick up unassigned tickets', icon: 'bi-inbox', route: '/support/queue' },
    { label: 'Assigned Tickets', description: 'Work on your open tickets', icon: 'bi-person-check', route: '/support/assigned' },
    { label: 'Resolution History', description: 'Review resolved tickets', icon: 'bi-clock-history', route: '/support/history' },
  ];

  readonly greeting = signal('Welcome back');
  readonly firstName = computed(() => this.auth.currentUser()?.fullName.split(' ')[0] ?? '');

  // Same pattern as the employee dashboard: a stream of "please load" events,
  // switchMap to the request, and toSignal for the template.
  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  readonly state = toSignal(this.refresh$.pipe(switchMap(() => this.load())), { initialValue: LOADING });

  ngOnInit(): void {
    const hour = new Date().getHours();
    this.greeting.set(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
  }

  openQueue(): void {
    void this.router.navigateByUrl('/support/queue');
  }

  retry(): void {
    this.refresh$.next();
  }

  private load(): Observable<LoadState<SupportDashboard>> {
    const user = this.auth.currentUser();
    const source$: Observable<SupportDashboard> = user
      ? this.support.getDashboard(user.fullName)
      : throwError(() => new Error('You need to sign in to view the dashboard.'));
    return source$.pipe(withLoadState());
  }
}