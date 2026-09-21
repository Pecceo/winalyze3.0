// File: src/modules/match/upcoming/headtohead/__tests__/utilsPurity.test.ts
// Descrizione: Test che impedisce alle utility pure di acquisire dipendenze runtime.
// Responsabilità: Garantire che utils resti testabile senza rete e senza React.
// Utilizzo: Regressione architetturale del modulo.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const UTILS_DIR = join(__dirname, '..', 'utils');
const FORBIDDEN = ['react', '@tanstack/react-query', '@/core/supabase', 'react-native'];
const SOURCE_EXTENSIONS = ['.ts', '.tsx'];

/** Cammina ricorsivamente `dir` e raccoglie tutti i file `.ts`/`.tsx`, sottocartelle incluse. */
function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (entry.isFile() && SOURCE_EXTENSIONS.some((ext) => entry.name.endsWith(ext))) {
      files.push(fullPath);
    }
  }
  return files;
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Espressione regolare che riconosce un modulo vietato in qualunque forma con cui può comparire
 * nel sorgente: `import ... from 'modulo'`, `import 'modulo'` diretto (side-effect, senza
 * `from`), `require('modulo')`; con un numero qualsiasi di spazi, con apici singoli o doppi, e
 * anche su un sottopercorso (`modulo/altro`) o una variante con trattino (`modulo-altro`, come
 * `react-native-gesture-handler` per la radice `react-native`).
 */
function forbiddenPattern(root: string): RegExp {
  const body = `${escapeRegExp(root)}(?:[/-][^'"]*)?`;
  return new RegExp(
    `\\bfrom\\s+['"]${body}['"]` +
      `|\\bimport\\s+['"]${body}['"]` +
      `|\\brequire\\s*\\(\\s*['"]${body}['"]`,
  );
}

describe('utils del modulo headtohead', () => {
  it('non importa React, TanStack Query o Supabase', () => {
    const files = collectSourceFiles(UTILS_DIR);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const forbidden of FORBIDDEN) {
        expect(source).not.toMatch(forbiddenPattern(forbidden));
      }
    }
  });
});
