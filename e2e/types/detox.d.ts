declare module 'detox' {
  // Minimal stubs to satisfy TS until deps are installed
  export interface DetoxDeviceStub {
    launchApp: (opts?: Record<string, unknown>) => Promise<void>;
  }
  export interface DetoxMatcherStub {
    id: (value: string) => unknown;
    text: (value: string) => unknown;
  }
  export interface DetoxElementStub {
    tap: () => Promise<void>;
  }
  export interface DetoxExpectStub {
    toBeVisible: () => Promise<void>;
  }
  export const device: DetoxDeviceStub;
  export const by: DetoxMatcherStub;
  export function element(match: unknown): DetoxElementStub;
  export function expect(el: DetoxElementStub): DetoxExpectStub;
}
