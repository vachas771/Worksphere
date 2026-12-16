import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { AdminDashboard, TEAM_LABELS } from '../../../models/admin.model';
import { LoadState } from '../../../models/load-state.model';
import { USER_ROLE_LABELS } from '../../../models/user.model';
import { AdminService } from '../../../services/admin.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PriorityBadge } from '../../../shared/components/priority-badge/priority-badge';
import { SlaBadge } from '../../../shared/components/sla-badge/sla-badge';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { workspaceLink } from '../../../shared/utils/admin-query';
import { withLoadState } from '../../../shared/utils/load-state';

const LOADING: LoadState<AdminDashboard> = { status: 'loading' };

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, PageHeader, StatCard, StatusBadge, PriorityBadge, SlaBadge, Loader],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly admin = inject(AdminService);

  readonly teamLabels = TEAM_LABELS;
  readonly roleLabels = USER_ROLE_LABELS;
  readonly workspaceLink = workspaceLink;

  readonly greeting = signal('Welcome back');
  readonly firstName = computed(() => this.auth.currentUser()?.fullName.split(' ')[0] ?? '');

  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  readonly state = toSignal(this.refresh$.pipe(switchMap(() => this.load())), { initialValue: LOADING });

  ngOnInit(): void {
    const hour = new Date().getHours();
    this.greeting.set(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
  }

  openUsers(): void {
    void this.router.navigateByUrl('/admin/users');
  }

  retry(): void {
    this.refresh$.next();
  }

  private load(): Observable<LoadState<AdminDashboard>> {
    const source$: Observable<AdminDashboard> = this.auth.currentUser()
      ? this.admin.getDashboard()
      : throwError(() => new Error('You need to sign in to view the dashboard.'));
    return source$.pipe(withLoadState());
  }
}