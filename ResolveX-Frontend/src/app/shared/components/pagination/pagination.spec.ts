import { ComponentFixture, TestBed } from '@angular/core/testing';
import { buildPageList, Pagination } from './pagination';

describe('buildPageList', () => {
  it('lists every page when there are few', () => {
    expect(buildPageList(1, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('adds an ellipsis near the start', () => {
    expect(buildPageList(1, 10)).toEqual([1, 2, null, 10]);
  });

  it('adds ellipses on both sides in the middle', () => {
    expect(buildPageList(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
  });

  it('adds an ellipsis near the end', () => {
    expect(buildPageList(10, 10)).toEqual([1, null, 9, 10]);
  });
});

describe('Pagination', () => {
  let fixture: ComponentFixture<Pagination>;
  let el: HTMLElement;

  const text = () => (el.textContent ?? '').replace(/\s+/g, ' ');
  const pageButton = (n: number) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button.page-link')).find((b) => b.textContent?.trim() === String(n));
  const arrow = (label: string) => el.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Pagination] }).compileComponents();
    fixture = TestBed.createComponent(Pagination);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('page', 1);
    fixture.componentRef.setInput('pageSize', 5);
    fixture.componentRef.setInput('total', 12);
    fixture.detectChanges();
  });

  it('shows the range summary', () => {
    expect(text()).toContain('Showing 1–5 of 12');
  });

  it('shows a shorter range on the last page', () => {
    fixture.componentRef.setInput('page', 3);
    fixture.detectChanges();
    expect(text()).toContain('Showing 11–12 of 12');
  });

  it('says so when there are no results', () => {
    fixture.componentRef.setInput('total', 0);
    fixture.detectChanges();
    expect(text()).toContain('No results');
  });

  it('disables Previous on the first page and Next on the last', () => {
    expect(arrow('Previous page').disabled).toBe(true);
    expect(arrow('Next page').disabled).toBe(false);

    fixture.componentRef.setInput('page', 3);
    fixture.detectChanges();
    expect(arrow('Next page').disabled).toBe(true);
  });

  it('marks the current page for screen readers', () => {
    expect(pageButton(1)?.getAttribute('aria-current')).toBe('page');
    expect(pageButton(2)?.getAttribute('aria-current')).toBeNull();
  });

  it('emits pageChange when another page is chosen', () => {
    const pages: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => pages.push(p));
    pageButton(2)!.click();
    expect(pages).toEqual([2]);
  });

  it('does not emit when the current page is clicked', () => {
    const pages: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => pages.push(p));
    pageButton(1)!.click();
    expect(pages).toEqual([]);
  });

  it('emits the new page size as a number', () => {
    const sizes: number[] = [];
    fixture.componentInstance.pageSizeChange.subscribe((s) => sizes.push(s));

    const select = el.querySelector('select') as HTMLSelectElement;
    select.value = '10';
    select.dispatchEvent(new Event('change'));
    expect(sizes).toEqual([10]);
  });
});