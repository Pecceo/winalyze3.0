import { render } from '@testing-library/react-native';
import React from 'react';

import { FormationField } from '../components/FormationField';

describe('FormationField snapshot', () => {
  test('renders stable layout', () => {
    const { toJSON } = render(<FormationField />);
    expect(toJSON()).toMatchSnapshot();
  });
});
