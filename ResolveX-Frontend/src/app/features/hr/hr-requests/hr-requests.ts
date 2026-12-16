import { Component, computed, input, linkedSignal } from '@angular/core';
import { HR_SCOPES, HrScope } from '../../../models/hr.model';
import { HrRequestList } from '../../../shared/components/hr-request-list/hr-request-list';
import { PageHeader } from '../../../shared/components/page-header/page-header';

const SUBTITLES: Record<HrScope, string> = {
  new: 'Unassigned requests. The closest SLA deadline comes first.',
  approvals: 'Requests waiting for an approve or reject decision.',
  active: 'Assigned requests that are still open, including on hold.',
  completed: 'Resolved, closed and rejected requests, newest first.',
};

const normalize = (value: string | undefined): HrScope =>
  HR_SCOPES.includes(value as HrScope) ? (value as HrScope) : 'new'; // unknown values fall back to "new"

@Component({
  selector: 'app-hr-requests',
  imports: [PageHeader, HrRequestList],
  templateUrl: './hr-requests.html',
  styleUrl: './hr-requests.scss',
})
export class HrRequests {
  // From /hr/requests?scope=approvals, through withComponentInputBinding().
  scope = input<string>();

  readonly tabs: { value: HrScope; label: string; icon: string }[] = [
    { value: 'new', label: 'New', icon: 'bi-inbox' },
    { value: 'approvals', label: 'Pending approval', icon: 'bi-patch-question' },
    { value: 'active', label: 'In progress', icon: 'bi-gear' },
    { value: 'completed', label: 'Completed', icon: 'bi-check2-circle' },
  ];

  // Follows the URL, but a tab click can overwrite it.
  readonly current = linkedSignal<HrScope>(() => normalize(this.scope()));
  readonly subtitle = computed(() => SUBTITLES[this.current()]);

  select(scope: HrScope): void {
    this.current.set(scope);
  }
}