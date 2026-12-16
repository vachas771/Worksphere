import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

// Returns the page numbers to show; `null` means an ellipsis.
//   current 5 of 10 -> [1, null, 4, 5, 6, null, 10]
// A pure function, exported so it can be tested on its own.
export function buildPageList(current: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  // A Set removes duplicates, such as when `current` is 1 and current - 1 is 0.
  const wanted = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...wanted].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);

  const result: (number | null)[] = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push(null); // a gap: add an ellipsis
    result.push(page);
  });
  return result;
}

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagination.html',
  styleUrl: './pagination.scss',
})
export class Pagination {
  page = input.required<number>();
  pageSize = input.required<number>();
  total = input.required<number>();
  pageSizeOptions = input<number[]>([5, 10, 25]);

  pageChange = output<number>();
  pageSizeChange = output<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly from = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));
  readonly pages = computed(() => buildPageList(this.page(), this.totalPages()));

  // Only emit a real change. The parent never receives a nonsense page number.
  goTo(target: number): void {
    if (target < 1 || target > this.totalPages() || target === this.page()) return;
    this.pageChange.emit(target);
  }

  onPageSizeChange(event: Event): void {
    this.pageSizeChange.emit(Number((event.target as HTMLSelectElement).value));
  }
}