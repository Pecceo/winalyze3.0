import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { persistQueryClient } from '@tanstack/query-persist-client-core';
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

// Abilita persistenza cache (best-effort, non blocca se fallisce o in ambiente test)
try {
  const persister = createAsyncStoragePersister({
    storage: AsyncStorage,
    throttleTime: 1000,
    key: 'rq-cache-v1',
  });

  // maxAge: evita dati troppo vecchi (2 ore)
  const [, restore] = persistQueryClient({
    // cast per evitare mismatch di pacchetto tra react-query e core
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    queryClient: queryClient as unknown as any,
    persister,
    maxAge: 1000 * 60 * 60 * 2,
    buster: 'v1',
  });
  // Ignora eventuali errori di ripristino (es. in test)
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  (restore as Promise<void>).catch(() => {});
  // opzionale: si può usare unsubscribe() su un teardown dell'app se necessario
} catch {
  // ignore
}
