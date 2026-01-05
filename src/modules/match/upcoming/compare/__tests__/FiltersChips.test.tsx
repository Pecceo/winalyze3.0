// File: src/modules/match/upcoming/compare/__tests__/FiltersChips.test.tsx
// Descrizione: Test UI per il componente FiltersChips.
// Responsabilità: Verificare label e callback di cambio filtro.
// Utilizzo: Garantisce regressione zero sul selettore di filtri.

// Import librerie di base
import { render, fireEvent } from '@testing-library/react-native';

// Import componenti/moduli interni
import { FiltersChips } from '../components/FiltersChips';

describe('FiltersChips', () => {
  it('renders three chips and calls onChange', () => {
    const onChange = jest.fn();

    const { getByText } = render(<FiltersChips filterMode="tutte" onChange={onChange} />);

    // Labels (with i18n fallback)
    const all = getByText(/Tutte/i);
    const last5 = getByText(/Ultime 5/i);
    const last10 = getByText(/Ultime 10/i);

    expect(all).toBeTruthy();
    expect(last5).toBeTruthy();
    expect(last10).toBeTruthy();

    fireEvent.press(last5);
    expect(onChange).toHaveBeenCalledWith('ultime5');
  });
});
