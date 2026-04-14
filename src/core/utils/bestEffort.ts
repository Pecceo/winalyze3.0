type BestEffortFailureHandler = (error: unknown) => void;

type BestEffortFallbackOptions<T> = {
  fallback: T;
  onFailure?: BestEffortFailureHandler;
};

// Centralizza i percorsi intentionally best-effort per evitare catch/no-op sparsi.
export async function withBestEffortFallback<T>(
  operation: () => Promise<T> | T,
  options: BestEffortFallbackOptions<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    options.onFailure?.(error);
    return options.fallback;
  }
}

export async function runBestEffort(
  operation: () => Promise<void> | void,
  onFailure?: BestEffortFailureHandler,
): Promise<void> {
  try {
    await operation();
  } catch (error) {
    onFailure?.(error);
  }
}
