import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild, effect, inject, signal } from '@angular/core';
import { Chart, ChartConfiguration } from 'chart.js';
import { ThemeService } from '../../../core/services/theme.service';
import { CHART_PALETTE, cssVar, registerChartComponents } from '../../utils/chart-setup';

export type ChartKind = 'bar' | 'line' | 'doughnut';

// OUR small description of a data series. Pages only ever see this type,
// never Chart.js's very large generic types.
export interface ChartSeries {
  label: string;
  data: number[];
  color?: string | string[]; // one colour, or one per bar or slice
}

let nextChartId = 0; // each card gets unique element ids

@Component({
  selector: 'app-chart-card',
  templateUrl: './chart-card.html',
  styleUrl: './chart-card.scss',
})
export class ChartCard implements AfterViewInit, OnChanges, OnDestroy {
  // `heading`, not `title`: a static title="..." on a component tag would also become a browser tooltip.
  @Input({ required: true }) heading = '';
  @Input({ required: true }) type: ChartKind = 'bar';
  @Input({ required: true }) labels: string[] = [];
  @Input({ required: true }) series: ChartSeries[] = [];
  @Input() summary = ''; // visible text alternative
  @Input() valueTitle = ''; // axis title, e.g. "Hours"
  @Input() categoryLabel = 'Category'; // first column of the data table
  @Input() horizontal = false; // horizontal bars suit long labels

  // The <canvas> only exists after the view is created, which is why the chart is built in ngAfterViewInit.
  @ViewChild('canvas') private canvas!: ElementRef<HTMLCanvasElement>;

  readonly uid = `rx-chart-${nextChartId++}`;
  readonly showTable = signal(false);
  private chart: Chart | null = null;
  private readonly theme = inject(ThemeService);

  constructor() {
    registerChartComponents();
    // An effect re-runs when a signal it READS changes. When the theme flips, rebuild with the new colours.
    // (The first run happens before the canvas exists, so `this.chart` is still null and it does nothing.)
    effect(() => {
      this.theme.resolved();
      if (this.chart) this.render();
    });
  }

  // ---- Lifecycle hooks ----
  ngAfterViewInit(): void {
    this.render();
  }

  // The FIRST call comes before the view exists, so there is nothing to update yet.
  ngOnChanges(changes: SimpleChanges): void {
    if (!this.chart) return;
    if (changes['type'] || changes['horizontal'] || changes['valueTitle']) {
      this.render(); // a different kind of chart: rebuild
    } else {
      this.refresh(); // same chart, new numbers: update in place
    }
  }

  // Without this the chart (and its resize observer) would leak when the page closes.
  ngOnDestroy(): void {
    this.chart?.destroy();
    this.chart = null;
  }

  // ---- Template helpers ----
  get isEmpty(): boolean {
    return this.labels.length === 0 || this.series.every((s) => s.data.every((v) => v === 0));
  }

  get tableRows(): { label: string; values: number[] }[] {
    return this.labels.map((label, i) => ({ label, values: this.series.map((s) => s.data[i] ?? 0) }));
  }

  toggleTable(): void {
    this.showTable.update((open) => !open);
  }

  // ---- Chart.js ----
  private render(): void {
    Chart.defaults.color = cssVar('--rx-text-soft', '#475569');
    Chart.defaults.borderColor = cssVar('--rx-border', 'rgba(0, 0, 0, 0.1)');
    this.chart?.destroy();
    this.chart = new Chart(this.canvas.nativeElement, this.buildConfig());
  }

  private refresh(): void {
    const config = this.buildConfig();
    this.chart!.data = config.data;
    this.chart!.options = config.options ?? {};
    this.chart!.update();
  }

  // Chart.js's generic types are very broad, so we cast ONCE here, at the boundary.
  private buildConfig(): ChartConfiguration {
    return {
      type: this.type,
      data: { labels: [...this.labels], datasets: this.datasets() },
      options: this.options(),
    } as unknown as ChartConfiguration;
  }

  private datasets(): Record<string, unknown>[] {
    return this.series.map((s, i) => {
      const single = typeof s.color === 'string' ? s.color : CHART_PALETTE[i % CHART_PALETTE.length];
      switch (this.type) {
        case 'line':
          return { label: s.label, data: [...s.data], borderColor: single, backgroundColor: single, tension: 0.3, pointRadius: 3, borderWidth: 2 };
        case 'doughnut': {
          const slices = Array.isArray(s.color) ? s.color : this.labels.map((_, n) => CHART_PALETTE[n % CHART_PALETTE.length]);
          return { label: s.label, data: [...s.data], backgroundColor: slices, borderColor: cssVar('--rx-surface', '#ffffff'), borderWidth: 2 };
        }
        default:
          return { label: s.label, data: [...s.data], backgroundColor: Array.isArray(s.color) ? s.color : single, borderRadius: 4, maxBarThickness: 48 };
      }
    });
  }

  private options(): Record<string, unknown> {
    // Respect the operating-system setting for people who dislike motion.
    const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const base = {
      responsive: true,
      maintainAspectRatio: false, // the card's CSS height decides the size
      animation: reduceMotion ? false : { duration: 400 },
      plugins: {
        legend: {
          display: this.type === 'doughnut' || this.series.length > 1, // one series needs no legend
          position: this.type === 'doughnut' ? 'bottom' : 'top',
        },
      },
    };
    if (this.type === 'doughnut') return { ...base, cutout: '60%' };

    const valueAxis = { beginAtZero: true, ticks: { precision: 0 }, title: { display: this.valueTitle !== '', text: this.valueTitle } };
    const categoryAxis = { grid: { display: false } };
    return {
      ...base,
      indexAxis: this.horizontal ? 'y' : 'x',
      scales: this.horizontal ? { x: valueAxis, y: categoryAxis } : { x: categoryAxis, y: valueAxis },
    };
  }
}