export const winAiQueryKeys = {
  all: ['homepage', 'winai'] as const,
  dashboard: () => ['homepage', 'winai', 'dashboard'] as const,
  valuebets: () => ['homepage', 'winai', 'valuebets'] as const,
} as const;
