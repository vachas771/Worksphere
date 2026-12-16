import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Chart } from 'chart.js';
import { ChartCard } from './chart-card';
import { ThemeService } from '../../../core/services/theme.service';

describe('ChartCard', () => {
  let fixture: ComponentFixture<ChartCard>;
  let el: HTMLElement;

  const canvas = () => el.querySelector('canvas') as HTMLCanvasElement;
  const chart = () => Chart.getChart(canvas());
  // Chart.js types `config` as a broad union, so we read `type` through a narrow cast.
  const kindOf = () => (chart()?.config as { type?: string } | undefined)?.type;
  const rowCells = () =>
    Array.from(el.querySelectorAll('tbody tr')).map((tr) => Array.from(tr.children).map((c) => c.textContent?.trim()));

  // Inputs are set BEFORE the first detectChanges(), the way a parent template would set them.
  const create = (overrides: Record<string, unknown> = {}) => {
    fixture = TestBed.createComponent(ChartCard);
    el = fixture.nativeElement as HTMLElement;
    const inputs: Record<string, unknown> = {
      type: 'bar',
      heading: 'Tickets by department',
      labels: ['IT', 'HR'],
      series: [{ label: 'Tickets', data: [5, 2], color: '#2563eb' }],
      summary: 'IT: 5, HR: 2.',
      ...overrides,
    };
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ChartCard] }).compileComponents();
  });

  it('draws a real Chart.js chart of the requested type (ngAfterViewInit)', () => {
    create();
    expect(kindOf()).toBe('bar');
    expect(chart()?.data.labels).toEqual(['IT', 'HR']);
    expect(chart()?.data.datasets[0].data).toEqual([5, 2]);
  });

  it('updates the SAME chart when the data changes (ngOnChanges)', () => {
    create();
    const first = chart();

    fixture.componentRef.setInput('labels', ['IT', 'HR', 'Finance']);
    fixture.componentRef.setInput('series', [{ label: 'Tickets', data: [5, 2, 1] }]);
    fixture.detectChanges();

    expect(chart()).toBe(first);
    expect(chart()?.data.labels).toEqual(['IT', 'HR', 'Finance']);
    expect(chart()?.data.datasets[0].data).toEqual([5, 2, 1]);
  });

  it('rebuilds the chart when its type changes', () => {
    create();
    const first = chart();

    fixture.componentRef.setInput('type', 'line');
    fixture.detectChanges();

    expect(chart()).not.toBe(first);
    expect(kindOf()).toBe('line');
  });

  it('destroys the chart with the component (ngOnDestroy)', () => {
    create();
    const element = canvas();
    expect(Chart.getChart(element)).toBeDefined();

    fixture.destroy();
    expect(Chart.getChart(element)).toBeUndefined();
  });

  it('draws horizontal bars when asked', () => {
    create({ horizontal: true });
    expect(chart()?.options.indexAxis).toBe('y');
  });

  it('colours each bar separately when given a list of colours', () => {
    create({ series: [{ label: 'Tickets', data: [5, 2], color: ['#111111', '#222222'] }] });
    expect(chart()?.data.datasets[0].backgroundColor).toEqual(['#111111', '#222222']);
  });

  it('shows the legend only when there is more than one series', () => {
    create();
    expect(chart()?.options.plugins?.legend?.display).toBe(false);

    fixture.componentRef.setInput('series', [
      { label: 'Created', data: [5, 2] },
      { label: 'Resolved', data: [3, 1] },
    ]);
    fixture.detectChanges();
    expect(chart()?.options.plugins?.legend?.display).toBe(true);
  });

  it('describes itself with a label, a visible summary and a link between them', () => {
    create();
    const summary = el.querySelector('.rx-chart__summary') as HTMLElement;
    expect(canvas().getAttribute('role')).toBe('img');
    expect(canvas().getAttribute('aria-label')).toBe('Tickets by department');
    expect(summary.textContent).toContain('IT: 5, HR: 2.');
    expect(canvas().getAttribute('aria-describedby')).toBe(summary.id);
  });

  it('offers the same numbers as a table, and goes back to the chart', () => {
    create();
    const toggle = el.querySelector('.rx-chart__toggle') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('table')).toBeNull();

    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(rowCells()).toEqual([['IT', '5'], ['HR', '2']]);
    expect((el.querySelector('.rx-chart__canvas') as HTMLElement).hidden).toBe(true);

    toggle.click();
    fixture.detectChanges();
    expect(el.querySelector('table')).toBeNull();
    expect((el.querySelector('.rx-chart__canvas') as HTMLElement).hidden).toBe(false);
  });

  it('says so when there is nothing to draw', () => {
    create({ labels: [], series: [] });
    expect(el.textContent).toContain('No data for this period.');
    expect((el.querySelector('.rx-chart__canvas') as HTMLElement).hidden).toBe(true);
  });
  it('rebuilds with the new colours when the theme changes', () => {
    create();
    const theme = TestBed.inject(ThemeService);
    theme.set('light');
    fixture.detectChanges();
    const first = chart();

    theme.set('dark');
    fixture.detectChanges(); // flushes the effect
    expect(chart()).not.toBe(first);

    localStorage.clear();
    document.documentElement.removeAttribute('data-bs-theme');
  });
});