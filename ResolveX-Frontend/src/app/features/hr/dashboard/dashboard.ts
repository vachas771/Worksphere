import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { HrDashboard } from '../../../models/hr.model';
import { LoadState } from '../../../models/load-state.model';
import { HrService } from '../../../services/hr.service';
import { ApprovalBadge } from '../../../shared/components/approval-badge/approval-badge';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { SlaBadge } from '../../../shared/components/sla-badge/sla-badge';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { withLoadState } from '../../../shared/utils/load-state';

const LOADING: LoadState<HrDashboard> = { status: 'loading' };

@Component({
  selector: 'app-hr-dashboard',
  imports: [RouterLink, PageHeader, StatCard, StatusBadge, PriorityBadge, SlaBadge, ApprovalBadge, Loader],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly hr = inject(HrService);

  readonly greeting = signal('Welcome back');
  readonly firstName = computed(() => this.auth.currentUser()?.fullName.split(' ')[0] ?? '');

  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  readonly state = toSignal(this.refresh$.pipe(switchMap(() => this.load())), { initialValue: LOADING });

  ngOnInit(): void {
    const hour = new Date().getHours();
    this.greeting.set(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
  }

  openApprovals(): void {
    void this.router.navigate(['/hr/requests'], { queryParams: { scope: 'approvals' } });
  }

  retry(): void {
    this.refresh$.next();
  }

  private load(): Observable<LoadState<HrDashboard>> {
    const source$: Observable<HrDashboard> = this.auth.currentUser()
      ? this.hr.getDashboard()
      : throwError(() => new Error('You need to sign in to view the dashboard.'));
    return source$.pipe(withLoadState());
  }
}