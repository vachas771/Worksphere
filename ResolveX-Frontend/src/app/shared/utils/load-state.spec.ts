import { of, throwError } from 'rxjs';
import { LoadState } from '../../models/load-state.model';
import { withLoadState } from './load-state';

describe('withLoadState', () => {
  it('emits loading and then ready with the data', () => {
    const states: LoadState<number>[] = [];
    of(5).pipe(withLoadState()).subscribe((s) => states.push(s));

    expect(states.map((s) => s.status)).toEqual(['loading', 'ready']);
    expect(states[1]).toEqual({ status: 'ready', data: 5 });
  });

  it('turns an error into an error state instead of failing', () => {
    const states: LoadState<number>[] = [];
    throwError(() => new Error('boom'))
      .pipe(withLoadState())
      .subscribe((s) => states.push(s as LoadState<number>));

    expect(states.map((s) => s.status)).toEqual(['loading', 'error']);
    expect(states[1]).toEqual({ status: 'error', message: 'boom' });
  });
});