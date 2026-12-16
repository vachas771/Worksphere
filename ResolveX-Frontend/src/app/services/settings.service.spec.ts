import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MOCK_USERS } from '../mock-data/mock-users';
import { DEFAULT_SLA_TARGETS } from '../models/settings.model';
import { errorOf, mockApiProviders } from '../testing/test-utils';
import { AdminService } from './admin.service';
import { SettingsService } from './settings.service';
import { SupportService } from './support.service';

describe('SettingsService', () => {
  let service: SettingsService;
  const priya = MOCK_USERS[1];
  const neha = MOCK_USERS[3];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: mockApiProviders });
    service = TestBed.inject(SettingsService);
  });

  it('starts with the default targets', async () => {
    expect(await firstValueFrom(service.getSlaTargets())).toEqual(DEFAULT_SLA_TARGETS);
  });

  it('saves new targets and returns them on the next read', async () => {
    const saved = await firstValueFrom(service.saveSlaTargets({ critical: 2, high: 6, medium: 20, low: 60 }, neha));
    expect(saved.critical).toBe(2);
    expect((await firstValueFrom(service.getSlaTargets())).low).toBe(60);
  });

  it('refuses non-admins', async () => {
    expect((await errorOf(service.saveSlaTargets(DEFAULT_SLA_TARGETS, priya)))?.message).toContain('Only administrators');
  });

  it('refuses decimals and targets that are out of order, and keeps the old values', async () => {
    expect((await errorOf(service.saveSlaTargets({ ...DEFAULT_SLA_TARGETS, high: 2.5 }, neha)))?.message).toContain('whole number');
    expect((await errorOf(service.saveSlaTargets({ ...DEFAULT_SLA_TARGETS, critical: 10 }, neha)))?.message).toBe(
      'Critical must have a shorter target than High.',
    );
    expect(await firstValueFrom(service.getSlaTargets())).toEqual(DEFAULT_SLA_TARGETS);
  });

  it('changes what the dashboards report, immediately', async () => {
    const admin = TestBed.inject(AdminService);
    const support = TestBed.inject(SupportService);

    const before = await firstValueFrom(admin.getDashboard());
    expect(before.stats.slaBreached).toBe(4);
    expect(before.stats.slaAtRisk).toBe(5);

    // Generous targets: only the 900-hour-old TKT-1003 is still late.
    await firstValueFrom(service.saveSlaTargets({ critical: 700, high: 710, medium: 715, low: 720 }, neha));

    const after = await firstValueFrom(admin.getDashboard());
    expect(after.stats.slaBreached).toBe(1);
    expect(after.stats.slaAtRisk).toBe(0);

    const itView = await firstValueFrom(support.getDashboard('Priya Nair'));
    expect(itView.stats.slaBreached).toBe(1);
    expect(itView.stats.slaApproaching).toBe(0);
  });
});