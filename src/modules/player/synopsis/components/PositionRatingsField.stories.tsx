import { PositionRatingsField } from './PositionRatingsField';

export const meta = {
  title: 'Player/Synopsis/PositionRatingsField',
  component: PositionRatingsField,
};
export const Full = {
  args: {
    ratings: {
      GK: 6.2,
      DEF: 6.8,
      MID: 6.7,
      FWD: 6.9,
    },
    highlight: 'FWD',
  },
};
export const Empty = {
  args: {
    ratings: {},
    highlight: undefined,
  },
};
export const ErrorState = {
  args: {
    ratings: undefined,
    error: true,
    onRetry: () => {},
  },
};
