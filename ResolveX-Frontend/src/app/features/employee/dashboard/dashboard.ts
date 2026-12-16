import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { EmployeeDashboard } from '../../../models/dashboard.model';
import { LoadState } from '../../../models/load-state.model';
import { NOTIFICATION_ICONS } from '../../../models/notification.model';
import { DashboardService } from '../../../services/dashboard.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { StatusOverview } from '../../../shared/components/status-overview/status-overview';
import { TimeAgoPipe } from '../../../shared/pipes/time-ago-pipe';
import { withLoadState } from '../../../shared/utils/load-state';

const LOADING: LoadState<EmployeeDashboard> = { status: 'loading' };

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink, PageHeader, StatCard, StatusBadge, PriorityBadge, StatusOverview, Loader, TimeAgoPipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly dashboards = inject(DashboardService);
  readonly notifications = inject(NotificationService);

  readonly iconFor = NOTIFICATION_ICONS;

  readonly quickActions = [
    { label: 'Create Ticket', description: 'Report an IT or workplace issue', icon: 'bi-plus-circle', route: '/employee/create-ticket' },
    { label: 'My Tickets', description: 'Track the status of your requests', icon: 'bi-ticket-perforated', route: '/employee/tickets' },
    { label: 'AI Assistant', description: 'Get instant answers', icon: 'bi-robot', route: '/employee/assistant' },
    { label: 'Knowledge Base', description: 'Browse help articles', icon: 'bi-book', route: '/employee/knowledge-base' },
  ];

  // ---- Greeting (set in ngOnInit, a lifecycle hook) ----
  readonly greeting = signal('Welcome back');
  readonly firstName = computed(() => this.auth.currentUser()?.fullName.split(' ')[0] ?? '');

  // ---- Notifications: a computed signal over the shared store ----
  readonly recentNotifications = computed(() => this.notifications.notifications().slice(0, 4));

  // ---- Dashboard data: RxJS stream to Signal ----
  // Every time refresh$ emits, switchMap CANCELS any request still running and
  // starts a new one, so a fast double-click on "Try again" can never show
  // stale data. BehaviorSubject emits once immediately, which loads the page.
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  readonly state = toSignal(
    this.refresh$.pipe(switchMap(() => this.load())),
    { initialValue: LOADING },
  );

  ngOnInit(): void {
    const hour = new Date().getHours();
    this.greeting.set(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
  }

  onNewTicket(): void {
    void this.router.navigateByUrl('/employee/create-ticket');
  }

  retry(): void {
    this.refresh$.next();
  }

  private load(): Observable<LoadState<EmployeeDashboard>> {
    const user = this.auth.currentUser();
    const source$: Observable<EmployeeDashboard> = user
      ? this.dashboards.getEmployeeDashboard(user.id)
      : throwError(() => new Error('You need to sign in to view your dashboard.'));
    return source$.pipe(withLoadState());
  }
}