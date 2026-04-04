export type MatchCompletedQueryStatus = 'success' | 'empty' | 'error';

export type MatchCompletedQueryResult<T> =
  | { status: 'success'; data: T[] }
  | { status: 'empty'; data: [] }
  | { status: 'error'; error: Error; errorCode: string };

export function normalizeMatchCompletedError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(typeof error === 'string' ? error : String(error));
}

export function createMatchCompletedEmptyResult<T>(): MatchCompletedQueryResult<T> {
  return { status: 'empty', data: [] };
}

export function createMatchCompletedSuccessResult<T>(data: T[]): MatchCompletedQueryResult<T> {
  if (data.length === 0) {
    return createMatchCompletedEmptyResult<T>();
  }

  return { status: 'success', data };
}

export function createMatchCompletedErrorResult<T>(
  error: unknown,
  errorCode: string,
): MatchCompletedQueryResult<T> {
  return {
    status: 'error',
    error: normalizeMatchCompletedError(error),
    errorCode,
  };
}
