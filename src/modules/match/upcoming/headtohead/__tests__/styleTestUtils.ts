// File: src/modules/match/upcoming/headtohead/lib/styleTestUtils.ts
// Descrizione: Utilità per accedere agli stili nei test.
// Responsabilità: Appiattire e leggere gli stili da testID senza duplicazione fra file di test.
// Utilizzo: Importare in `DeltaBar.test.tsx`, `SurplusBar.test.tsx`, e test futuri.

import { screen } from '@testing-library/react-native';
import type { ViewStyle } from 'react-native';

export const flat = (style: unknown): ViewStyle[] =>
  Array.isArray(style) ? style.flatMap(flat) : style ? [style as ViewStyle] : [];

export const styleOf = (testID: string): ViewStyle =>
  Object.assign({}, ...flat(screen.getByTestId(testID).props.style)) as ViewStyle;
