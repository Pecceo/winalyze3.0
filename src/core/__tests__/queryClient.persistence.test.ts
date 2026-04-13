const mockPersistQueryClient = jest.fn();
const mockCreateSyncStoragePersister = jest.fn();
const mockSecureStoreGetItemAsync = jest.fn();
const mockSecureStoreSetItemAsync = jest.fn();
const mockMMKVConstructor = jest.fn();
const mockLoggerWarn = jest.fn();

jest.mock('@tanstack/query-persist-client-core', () => ({
  persistQueryClient: (...args: unknown[]) => mockPersistQueryClient(...args),
}));

jest.mock('@tanstack/query-sync-storage-persister', () => ({
  createSyncStoragePersister: (...args: unknown[]) => mockCreateSyncStoragePersister(...args),
}));

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'after-first-unlock',
  getItemAsync: (...args: unknown[]) => mockSecureStoreGetItemAsync(...args),
  setItemAsync: (...args: unknown[]) => mockSecureStoreSetItemAsync(...args),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    warn: (...args: unknown[]) => mockLoggerWarn(...args),
  },
}));

import {
  __resetQueryClientPersistenceForTests,
  __setQueryClientMMKVLoaderForTests,
  initQueryClientPersistence,
  isQueryClientPersistenceReady,
} from '../queryClient';

describe('query client persistence', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const storage = {
    delete: jest.fn(),
    getString: jest.fn(() => null),
    set: jest.fn(),
  };

  beforeEach(() => {
    process.env.NODE_ENV = 'development';
    __resetQueryClientPersistenceForTests();

    mockPersistQueryClient.mockReset();
    mockCreateSyncStoragePersister.mockReset();
    mockSecureStoreGetItemAsync.mockReset();
    mockSecureStoreSetItemAsync.mockReset();
    mockMMKVConstructor.mockReset();
    mockLoggerWarn.mockReset();
    storage.delete.mockClear();
    storage.getString.mockClear();
    storage.set.mockClear();

    mockSecureStoreGetItemAsync.mockResolvedValue('existing-key');
    mockSecureStoreSetItemAsync.mockResolvedValue(undefined);
    mockMMKVConstructor.mockReturnValue(storage);
    mockCreateSyncStoragePersister.mockReturnValue({ kind: 'persister' });
    __setQueryClientMMKVLoaderForTests(async () => ({
      MMKV: mockMMKVConstructor as unknown as new (options: {
        id: string;
        encryptionKey?: string;
      }) => typeof storage,
    }));
  });

  afterAll(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('marks persistence ready only after restore resolves successfully', async () => {
    let resolveRestore: (() => void) | undefined;
    const restore = new Promise<void>((resolve) => {
      resolveRestore = resolve;
    });

    mockPersistQueryClient.mockReturnValue([jest.fn(), restore]);

    const initPromise = initQueryClientPersistence();

    expect(isQueryClientPersistenceReady()).toBe(false);

    resolveRestore?.();
    await expect(initPromise).resolves.toBe(true);

    expect(isQueryClientPersistenceReady()).toBe(true);
    expect(mockPersistQueryClient).toHaveBeenCalledTimes(1);
  });

  it('logs restore failures and retries cleanly on a later init attempt', async () => {
    let rejectRestore: ((error?: unknown) => void) | undefined;
    const failedRestore = new Promise<void>((_, reject) => {
      rejectRestore = reject;
    });

    mockPersistQueryClient
      .mockReturnValueOnce([jest.fn(), failedRestore])
      .mockReturnValueOnce([jest.fn(), Promise.resolve()]);

    const firstInitPromise = initQueryClientPersistence();
    await Promise.resolve();
    rejectRestore?.(new Error('restore failed'));

    await expect(firstInitPromise).resolves.toBe(false);

    expect(isQueryClientPersistenceReady()).toBe(false);
    expect(mockLoggerWarn).toHaveBeenCalledWith('query.persistence.init_failed', {
      error: expect.any(Error),
    });

    await expect(initQueryClientPersistence()).resolves.toBe(true);

    expect(isQueryClientPersistenceReady()).toBe(true);
    expect(mockPersistQueryClient).toHaveBeenCalledTimes(2);
  });
});
