// Mock module for expo-image used by tests in this folder.
// Jest includes this file via testPathPattern; include a no-op test.
describe('expo-image mock', () => {
  it('noop', () => {
    expect(true).toBe(true);
  });
});

export {};
