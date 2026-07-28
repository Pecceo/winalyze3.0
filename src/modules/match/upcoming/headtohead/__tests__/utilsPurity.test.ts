// File: src/modules/match/upcoming/headtohead/__tests__/utilsPurity.test.ts
// Descrizione: Test che impedisce alle utility pure di acquisire dipendenze runtime.
// Responsabilità: Garantire che utils resti testabile senza rete e senza React.
// Utilizzo: Regressione architetturale del modulo.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const UTILS_DIR = join(__dirname, '..', 'utils');
const FORBIDDEN = ['react', '@tanstack/react-query', '@/core/supabase', 'react-native'];

describe('utils del modulo headtohead', () => {
  it('non importa React, TanStack Query o Supabase', () => {
    const files = readdirSync(UTILS_DIR).filter((name) => name.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const source = readFileSync(join(UTILS_DIR, file), 'utf8');
      for (const forbidden of FORBIDDEN) {
        expect(source).not.toContain(`from '${forbidden}'`);
      }
    }
  });
});
