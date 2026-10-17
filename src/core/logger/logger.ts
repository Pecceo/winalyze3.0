// File: src/core/logger/logger.ts
// Descrizione: Logger centralizzato con livelli e integrazione Sentry (lazy).
// Note: safe per Expo/RN e per ambienti Node (Jest) grazie al fallback su NODE_ENV.

type SentrySDK = typeof import('@sentry/react-native');

// Expo/RN definisce __DEV__ (boolean). In Node potrebbe non esistere.
export const isProd =
  typeof __DEV__ !== 'undefined' ? !__DEV__ : process.env.NODE_ENV === 'production';

let _sentry: SentrySDK | null | undefined; // undefined = non ancora tentato

async function loadSentry(): Promise<SentrySDK | null> {
  if (_sentry !== undefined) return _sentry ?? null;

  try {
    const sentry = await import('@sentry/react-native');
    _sentry = sentry;
    return sentry;
  } catch (e) {
    _sentry = null;
    if (!isProd) {
      const warn = globalThis.console?.warn;
      if (typeof warn === 'function') {
        warn.call(globalThis.console, '[logger] Sentry not available:', e);
      }
    }
    return null;
  }
}

// Se vuoi vedere console anche in prod, metti true (di default NO).
const allowProdConsole = false;
const suppressedConsoleSnippets = ['leagues.predictions', 'predictionsmatchcard'];

function shouldSuppressConsoleLog(args: unknown[]) {
  for (const arg of args) {
    const raw =
      typeof arg === 'string'
        ? arg
        : arg && typeof arg === 'object'
          ? (() => {
              try {
                return JSON.stringify(arg);
              } catch {
                return '';
              }
            })()
          : '';

    if (!raw) continue;
    const normalized = raw.toLowerCase();
    if (suppressedConsoleSnippets.some((snippet) => normalized.includes(snippet))) {
      return true;
    }
  }

  return false;
}

function safeConsole(level: 'debug' | 'info' | 'warn' | 'error', ...args: unknown[]) {
  if (shouldSuppressConsoleLog(args)) return;
  if (isProd && !allowProdConsole) return;

  const prefix =
    level === 'debug' ? '[D]' : level === 'info' ? '[I]' : level === 'warn' ? '[W]' : '[E]';

  const ts = new Date().toISOString();
  const consoleMethod = globalThis.console?.[level];
  if (typeof consoleMethod === 'function') {
    consoleMethod.call(globalThis.console, prefix, ts, ...args);
  }
}

function toMessage(args: unknown[]): string {
  const first = args[0];
  if (typeof first === 'string') return first;
  if (first instanceof Error) return first.message;
  try {
    return JSON.stringify(first);
  } catch {
    return String(first);
  }
}

function findError(args: unknown[]): Error | undefined {
  return args.find((a) => a instanceof Error) as Error | undefined;
}

export const logger = {
  debug: (...args: unknown[]) => {
    if (!isProd) safeConsole('debug', ...args);
  },

  info: (...args: unknown[]) => {
    if (!isProd) safeConsole('info', ...args);
  },

  warn: (...args: unknown[]) => {
    safeConsole('warn', ...args);

    if (!isProd) return;

    void (async () => {
      const s = await loadSentry();
      if (!s) return;

      s.captureMessage(`[W] ${toMessage(args)}`, { level: 'warning' });
    })();
  },

  error: (...args: unknown[]) => {
    safeConsole('error', ...args);

    if (!isProd) return;

    void (async () => {
      const s = await loadSentry();
      if (!s) return;

      const err = findError(args);
      if (err) {
        s.captureException(err);
      } else {
        s.captureMessage(`[E] ${toMessage(args)}`, { level: 'error' });
      }
    })();
  },

  init: (opts: { dsn?: string; release?: string; environment?: string } = {}) => {
    // Evita di importare Sentry in ambiente dev o se manca la DSN, così da non crashare Expo Go / Metro.
    if (!isProd) return;
    if (!opts.dsn) return;
    const { dsn } = opts;

    void (async () => {
      const s = await loadSentry();
      if (!s) return;

      try {
        const config: Parameters<SentrySDK['init']>[0] = {
          enableNative: true,
          // Mantiene fuori dagli eventi gli identificativi personali raccolti automaticamente.
          sendDefaultPii: false,
          dsn,
        };

        if (opts.release) config.release = opts.release;
        if (opts.environment) config.environment = opts.environment;

        s.init(config);
      } catch (e) {
        if (!isProd) safeConsole('warn', '[logger] Sentry init failed:', e);
      }
    })();
  },

  setUser: (user: { id?: string | number; email?: string } | null) => {
    void (async () => {
      const s = await loadSentry();
      if (!s) return;

      try {
        const sentryUser =
          user && user.id ? { id: user.id, ...(user.email ? { email: user.email } : {}) } : null;
        s.setUser(sentryUser);
      } catch (e) {
        if (!isProd) safeConsole('warn', '[logger] setUser failed:', e);
      }
    })();
  },
};
