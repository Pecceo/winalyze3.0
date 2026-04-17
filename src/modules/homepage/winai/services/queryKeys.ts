export const winAiQueryKeys = {
  all: ['homepage', 'winai'] as const,
  dashboard: () => ['homepage', 'winai', 'dashboard'] as const,
  valuebets: (outcomeFilter: string) => ['homepage', 'winai', 'valuebets', outcomeFilter] as const,
} as const;
