const REANIMATED_WARN_FRAGMENT = "shared value's .value inside reanimated inline style";

export function installReanimatedWarningPatch() {
  if (!__DEV__) {
    return;
  }

  const globalState = globalThis as { __reanimatedWarnPatched?: boolean };
  if (globalState.__reanimatedWarnPatched) {
    return;
  }

  globalState.__reanimatedWarnPatched = true;
  const originalWarn = console.warn.bind(console);

  console.warn = (...args: unknown[]) => {
    try {
      const first = args[0];
      if (typeof first === 'string' && first.includes(REANIMATED_WARN_FRAGMENT)) {
        const stack = new Error('Reanimated warning stack').stack;
        originalWarn(...args);
        if (stack) {
          originalWarn('Reanimated warning stack:', stack);
        }
        return;
      }
    } catch {
      // noop
    }

    originalWarn(...args);
  };
}
