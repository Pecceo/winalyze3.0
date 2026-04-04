export type HomepageQueryStatus = 'success' | 'empty' | 'error';

export type HomepageQueryResult<T> =
  | { status: 'success'; data: T[] }
  | { status: 'empty'; data: [] }
  | { status: 'error'; error: Error; errorCode: string };

export function normalizeHomepageQueryError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return new Error((error as { message: string }).message);
  }

  return new Error(typeof error === 'string' ? error : String(error));
}

export function createHomepageEmptyResult<T>(): HomepageQueryResult<T> {
  return { status: 'empty', data: [] };
}

export function createHomepageSuccessResult<T>(data: T[]): HomepageQueryResult<T> {
  if (data.length === 0) {
    return createHomepageEmptyResult<T>();
  }

  return { status: 'success', data };
}

export function createHomepageErrorResult<T>(
  error: unknown,
  errorCode: string,
): HomepageQueryResult<T> {
  return {
    status: 'error',
    error: normalizeHomepageQueryError(error),
    errorCode,
  };
}

export function unwrapHomepageQueryResult<T>(result: HomepageQueryResult<T>): T[] {
  if (result.status === 'error') {
    throw result.error;
  }

  return result.data;
}
