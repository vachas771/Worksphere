import { Signal, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, combineLatest, Observable, switchMap, tap } from 'rxjs';
import { LoadState } from '../../models/load-state.model';
import { Page } from '../../models/ticket-query.model';
import { withLoadState } from './load-state';

export interface PagedList<T> {
  state: Signal<LoadState<Page<T>>>;
  lastPage: Signal<Page<T> | null>; // stays on screen (dimmed) while the next page loads
  refresh: () => void; // run the same query again
}

// Must be called in an injection context: a field initializer or constructor.
//
//   readonly list = createPagedList(this.criteria, (q) => this.service.query(q));
//
// toObservable turns the query SIGNAL into a stream, and switchMap cancels the
// request still in flight whenever the query changes. Because of that, a slow
// old answer can never overwrite a newer one.
export function createPagedList<Q, T>(query: Signal<Q>, fetch: (query: Q) => Observable<Page<T>>): PagedList<T> {
  const lastPage = signal<Page<T> | null>(null);
  const refresh$ = new BehaviorSubject<void>(undefined);

  const state = toSignal(
    combineLatest([toObservable(query), refresh$]).pipe(
      switchMap(([q]) =>
        fetch(q).pipe(
          tap((page) => lastPage.set(page)),
          withLoadState(),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as LoadState<Page<T>> },
  );

  return { state, lastPage: lastPage.asReadonly(), refresh: () => refresh$.next() };
}