import { render } from '@testing-library/react-native';
import React from 'react';
import { Image } from 'react-native';

import { EventIcon } from '../EventIcon';

jest.mock('@/shared/assets/images', () => ({
  ASSIST_ICON: 'assist',
  GOAL_ICON: 'goal',
  MISSED_PENALTY_ICON: 'missed-penalty',
  OWN_GOAL_ICON: 'own-goal',
  PENALTY_ICON: 'penalty',
  RED_CARD_ICON: 'red-card',
  SECOND_YELLOW_ICON: 'second-yellow',
  SUBSTITUTION_ICON: 'substitution',
  VAR_ICON: 'var',
  YELLOW_CARD_ICON: 'yellow-card',
}));

describe('EventIcon', () => {
  it('maps penalty shootout goal to the penalty icon', () => {
    const { UNSAFE_getByType } = render(<EventIcon typeId={23} />);

    expect(UNSAFE_getByType(Image).props.source).toBe('penalty');
  });

  it('maps penalty shootout miss to the missed penalty icon', () => {
    const { UNSAFE_getByType } = render(<EventIcon typeId={22} />);

    expect(UNSAFE_getByType(Image).props.source).toBe('missed-penalty');
  });
});
