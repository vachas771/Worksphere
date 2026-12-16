import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { ThemePreference, ThemeService } from '../../core/services/theme.service';
import { USER_ROLE_LABELS } from '../../models/user.model';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { initialsOf } from '../../shared/utils/initials';

@Component({
  selector: 'app-profile',
  imports: [PageHeader],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  private readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);

  readonly user = this.auth.currentUser;
  readonly roleLabels = USER_ROLE_LABELS;
  readonly initials = computed(() => initialsOf(this.user()?.fullName ?? ''));

  readonly options: { value: ThemePreference; label: string; icon: string }[] = [
    { value: 'light', label: 'Light', icon: 'bi-sun' },
    { value: 'dark', label: 'Dark', icon: 'bi-moon-stars' },
    { value: 'system', label: 'Match my device', icon: 'bi-circle-half' },
  ];

  signOut(): void {
    void this.auth.signOut();
  }
}