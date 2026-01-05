// File: src/modules/match/upcoming/compare/__tests__/PossessionCard.test.tsx
// Descrizione: Test UI per PossessionCard.
// Responsabilità: Assicurare rendering di titolo, label e valori percentuali.
// Utilizzo: Copertura minima per il componente di possesso palla.

// Import librerie di base
import { render } from '@testing-library/react-native';

// Import componenti/moduli interni
import { PossessionCard } from '../components/PossessionCard';

describe('PossessionCard', () => {
  it('renders possession values and label', () => {
    const card = { title: 'Possesso Palla', homeValue: 55, awayValue: 45 };

    const { getByText, getAllByText } = render(<PossessionCard card={card} />);

    // Title and center label
    expect(getByText('Possesso Palla')).toBeTruthy();
    expect(getAllByText('Possesso').length).toBeGreaterThan(0);
    expect(getByText(/55/)).toBeTruthy();
    expect(getByText(/45/)).toBeTruthy();
  });
});
