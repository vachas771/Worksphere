import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Chart } from 'chart.js';
import { throwError } from 'rxjs';
import { FileDownloader } from '../../../core/services/file-downloader';
import { AnalyticsService } from '../../../services/analytics.service';
import { mockApiProviders, sleep } from '../../../testing/test-utils';
import { Reports } from './reports';

describe('Reports', () => {
  let fixture: ComponentFixture<Reports>;
  let component: Reports;
  let el: HTMLElement;

  // Spies on services must be installed BEFORE create(): loading starts at once.
  const create = () => {
    fixture = TestBed.createComponent(Reports);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  };

  // 1) flush effects (the signal -> stream bridge), 2) let the mock "network" answer, 3) render, repeat once.
  const settle = async () => {
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
    await sleep();
    fixture.detectChanges();
  };

  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');
  const charts = () => Array.from(el.querySelectorAll('canvas')).map((c) => Chart.getChart(c));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Reports],
      providers: mockApiProviders,
    }).compileComponents();
  });

  it('shows the loader first, then five key figures and five charts', async () => {
    create();
    expect(el.querySelector('app-loader')).not.toBeNull();

    await settle();
    expect(el.querySelectorAll('app-stat-card').length).toBe(5);
    expect(el.querySelectorAll('canvas').length).toBe(5);
  });

  it('draws every chart with Chart.js, of the right kind', async () => {
    create();
    await settle();
    expect(charts().map((c) => (c?.config as { type?: string } | undefined)?.type)).toEqual(['line', 'bar', 'doughnut', 'bar', 'bar']);
    expect(charts()[1]?.options.indexAxis).toBe('y'); // departments: horizontal bars
  });

  it('feeds the charts from the report', async () => {
    create();
    await settle();
    expect(charts()[1]?.data.labels).toContain('Information Technology');
    expect(charts()[2]?.data.labels).toEqual(['Critical', 'High', 'Medium', 'Low']);
    expect(charts()[4]?.data.datasets.map((d) => d.label)).toEqual(['Average hours', 'SLA target (hours)']);
  });

  it('announces the update for screen readers', async () => {
    create();
    await settle();
    expect(el.querySelector('p.visually-hidden[role="status"]')?.textContent).toContain('Report updated:');
  });

  it('narrows the report when a shorter period is chosen, updating the same charts', async () => {
    create();
    await settle();
    const all = component.lastReport()!.kpis.total;
    const trend = charts()[0];

    component.form.controls.preset.setValue('7d');
    await settle();

    const week = component.lastReport()!.kpis.total;
    expect(week).toBeGreaterThan(0);
    expect(week).toBeLessThan(all);
    expect(charts()[0]).toBe(trend); // ngOnChanges updated it in place
  });

  it('shows about a year of months for all time', async () => {
    create();
    await settle();
    component.form.controls.preset.setValue('all');
    await settle();
    expect((charts()[0]?.data.labels as string[]).length).toBeGreaterThanOrEqual(12);
  });

  it('enables the date inputs only for a custom range, and clears them again', async () => {
    create();
    await settle();
    const { preset, from, to } = component.form.controls;
    expect(from.disabled).toBe(true);

    preset.setValue('custom');
    expect(from.enabled).toBe(true);
    expect(to.enabled).toBe(true);

    from.setValue('2026-03-01');
    preset.setValue('30d');
    expect(from.disabled).toBe(true);
    expect(from.value).toBe('');
  });

  it('refuses a custom range that ends before it starts, and keeps the last good one', async () => {
    create();
    await settle();
    component.form.controls.preset.setValue('custom');
    const before = component.range();

    component.form.patchValue({ from: '2026-03-10', to: '2026-03-01' });
    fixture.detectChanges();
    expect(component.form.hasError('dateRangeOrder')).toBe(true);
    expect(text()).toContain('The start date must be on or before the end date.');
    expect(component.range()).toBe(before);

    component.form.patchValue({ from: '2026-03-01', to: '2026-03-10' });
    expect(component.range().from).toBe(new Date(2026, 2, 1).getTime());
    expect(component.range().to).toBe(new Date(2026, 2, 10, 23, 59, 59, 999).getTime());
  });

  it('exports the tickets in the period as a CSV file', async () => {
    const save = spyOn(TestBed.inject(FileDownloader), 'save');
    create();
    await settle();

    component.exportCsv();
    fixture.detectChanges(); // render the notice that exportCsv() just set
    expect(save).toHaveBeenCalledTimes(1);

    const [filename, content, mime] = save.calls.mostRecent().args;
    expect(filename).toMatch(/^resolvex-tickets-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(mime).toBe('text/csv');
    expect(content.startsWith('\uFEFFID,Title,Team')).toBe(true);
    expect(content.split('\r\n').length).toBe(component.lastReport()!.rows.length + 1);
    expect(el.querySelector('.alert-success')?.textContent).toContain('Exported');
  });

  it('lets a chart be read as a table', async () => {
    create();
    await settle();
    (el.querySelector('.rx-chart__toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('app-chart-card table')).not.toBeNull();
  });

  it('shows an error with a retry button when loading fails', async () => {
    spyOn(TestBed.inject(AnalyticsService), 'getReport').and.returnValue(throwError(() => new Error('Server down')));
    create();
    await settle();
    expect(el.querySelector('.alert-danger')?.textContent).toContain('Server down');
    expect(el.querySelector('.alert-danger button')).not.toBeNull();
  });
});