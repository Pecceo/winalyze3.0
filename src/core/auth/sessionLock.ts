import { processLock } from '@supabase/supabase-js';

// SDK 2.89 keeps a second promise for each process lock; rejecting the callback
// also rejects that retained promise without a handler. Keep that internal tail
// fulfilled and propagate task failures to the caller outside the lock.
export async function authProcessLock<T>(
  name: string,
  timeout: number,
  task: () => Promise<T>,
): Promise<T> {
  const result = await processLock(name, timeout, async () => {
    try {
      return { ok: true as const, value: await task() };
    } catch (error) {
      return { ok: false as const, error };
    }
  });
  if (!result.ok) throw result.error;
  return result.value;
}
