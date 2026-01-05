import { fireEvent, render } from '@testing-library/react-native';

import { TeamFilterChips } from '../components/TeamFilterChips';
import { bc } from '../i18n/register';

jest.mock('expo-image', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const React = require('react');
  const MockImage = (props: Record<string, unknown>) => React.createElement('mock-image', props);
  return { Image: MockImage };
});

describe('TeamFilterChips', () => {
  it('attiva il filtro corretto e invoca onChange quando viene premuto l’altro chip', () => {
    const handleChange = jest.fn();

    const { getByText } = render(
      <TeamFilterChips filter="home" onChange={handleChange} homeLogo={null} awayLogo={null} />,
    );

    const awayChip = getByText(bc('filters.away'));
    fireEvent.press(awayChip);

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('away');
  });

  it('mostra i loghi se forniti', () => {
    const { toJSON } = render(
      <TeamFilterChips
        filter="home"
        onChange={jest.fn()}
        homeLogo="https://home/logo.png"
        awayLogo="https://away/logo.png"
      />,
    );

    const snapshot = JSON.stringify(toJSON());
    expect(snapshot).toContain('https://home/logo.png');
    expect(snapshot).toContain('https://away/logo.png');
  });
});
