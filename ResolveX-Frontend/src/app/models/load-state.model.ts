// A "discriminated union": the `status` field tells TypeScript which other
// fields exist. Inside `if (s.status === 'ready')`, TypeScript knows `s.data`
// is available, and in the 'error' branch it knows `s.message` is.
export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };