// File: src/modules/match/upcoming/compare/__tests__/StatCard.test.tsx
// Descrizione: Test UI per StatCard.
// Responsabilità: Verificare la presenza delle label attese e sezione Valori Attesi.
// Utilizzo: Protegge da regressioni sui testi principali della card.

// Import librerie di base
import { render } from '@testing-library/react-native';

// Import componenti/moduli interni
import { StatCard } from '../components/StatCard';

describe('StatCard', () => {
  it('renders with expected values block', () => {
    const card = {
      title: 'Tiri Totali',
      homeFor: 10,
      awayFor: 8,
      homeAgainst: 9,
      awayAgainst: 7,
      forColorLogic: 'higher' as const,
      againstColorLogic: 'lower' as const,
      hasExpectedValues: true,
      forLabel: 'Effettuati',
      againstLabel: 'Subiti',
    };

    const { getByText } = render(<StatCard card={card} />);

    // Title and expected labels
    expect(getByText(/Tiri Totali/i)).toBeTruthy();
    expect(getByText(/Valori Attesi/i)).toBeTruthy();
    expect(getByText(/Casa/i)).toBeTruthy();
    expect(getByText(/Partita/i)).toBeTruthy();
    expect(getByText(/Trasferta/i)).toBeTruthy();
  });
});
