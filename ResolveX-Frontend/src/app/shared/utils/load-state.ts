import { catchError, map, Observable, of, OperatorFunction, startWith } from 'rxjs';
import { LoadState } from '../../models/load-state.model';

// A custom RxJS OPERATOR: a function that takes an Observable and returns another.
//   source$.pipe(withLoadState())
// emits { status: 'loading' } first, then 'ready' with the data, or 'error'.
export function withLoadState<T>(): OperatorFunction<T, LoadState<T>> {
  const loading: LoadState<T> = { status: 'loading' };

  return (source$: Observable<T>) =>
    source$.pipe(
      map((data): LoadState<T> => ({ status: 'ready', data })),
      catchError((error: unknown): Observable<LoadState<T>> =>
        of({
          status: 'error' as const,
          message: error instanceof Error ? error.message : 'Something went wrong.',
        }),
      ),
      startWith(loading), // emitted immediately, before the source answers
    );
}