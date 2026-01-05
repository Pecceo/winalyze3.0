import { useState, useCallback, useRef } from "react";

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  success: boolean;
}

interface UseAsyncStateOptions<T> {
  initialData?: T | null;
  resetOnNewRequest?: boolean;
}

export function useAsyncState<T = unknown>(options: UseAsyncStateOptions<T> = {}) {
  const { initialData = null, resetOnNewRequest = true } = options;

  const [state, setState] = useState<AsyncState<T>>({
    data: initialData,
    loading: false,
    error: null,
    success: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const execute = useCallback(
    async (asyncFunction: () => Promise<T>) => {
      // Cancel previous request if still running
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create new abort controller
      abortControllerRef.current = new AbortController();
      const currentController = abortControllerRef.current;

      setState((prev) => ({
        ...prev,
        loading: true,
        error: null,
        success: false,
        data: resetOnNewRequest ? null : prev.data,
      }));

      try {
        const result = await asyncFunction();

        // Check if request was aborted
        if (currentController.signal.aborted) {
          return;
        }

        setState({
          data: result,
          loading: false,
          error: null,
          success: true,
        });

        return result;
      } catch (error) {
        // Check if request was aborted
        if (currentController.signal.aborted) {
          return;
        }

        const errorMessage =
          error instanceof Error ? error.message : "Si è verificato un errore";

        setState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
          success: false,
        }));

        throw error;
      }
    },
    [resetOnNewRequest],
  );

  const reset = useCallback(() => {
    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    setState({
      data: initialData,
      loading: false,
      error: null,
      success: false,
    });
  }, [initialData]);

  const setData = useCallback((data: T) => {
    setState((prev) => ({
      ...prev,
      data,
      success: true,
    }));
  }, []);

  const setError = useCallback((error: string) => {
    setState((prev) => ({
      ...prev,
      error,
      loading: false,
      success: false,
    }));
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    setState((prev) => ({
      ...prev,
      loading,
    }));
  }, []);

  // Cleanup on unmount
  const cleanup = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return {
    ...state,
    execute,
    reset,
    setData,
    setError,
    setLoading,
    cleanup,
  };
}
