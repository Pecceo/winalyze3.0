import { render } from '@testing-library/react-native';
import React from 'react';

import { FormationRow } from '../components/FormationRow';

const players = [
  { id: 1, name: 'A', number: 1, photo: null, row: 1, col: 0, team_id: 1 },
  { id: 2, name: 'B', number: 2, photo: null, row: 1, col: 1, team_id: 1 },
];

describe('FormationRow snapshot', () => {
  test('renders stable layout with two players', () => {
    const { toJSON } = render(<FormationRow players={players} />);
    expect(toJSON()).toMatchSnapshot();
  });
});
