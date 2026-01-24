import { PositionRatingsField } from './PositionRatingsField';

export const meta = {
  title: 'Player/Synopsis/PositionRatingsField',
  component: PositionRatingsField,
};

export const Full = {
  args: {
    positions: {
      '1:1:1': { avg: 6.2, count: 10, row: 1, col: 1, colCount: 1 },
      '2:2:4': { avg: 6.8, count: 12, row: 2, col: 2, colCount: 4 },
      '3:3:3': { avg: 6.7, count: 11, row: 3, col: 3, colCount: 3 },
      '4:1:2': { avg: 6.9, count: 9, row: 4, col: 1, colCount: 2 },
    },
  },
};

export const Empty = {
  args: {
    positions: {},
  },
};

export const ErrorState = {
  args: {
    positions: {},
    error: true,
    onRetry: () => {},
  },
};
