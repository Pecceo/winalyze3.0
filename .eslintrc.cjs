module.exports = {
  root: true,
  env: {
    es2021: true,
    node: true,
    browser: true,
    'react-native/react-native': true,
  },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
    // Type-aware linting verrà abilitato negli overrides solo per file TS/TSX
  },
  plugins: ['@typescript-eslint', 'react', 'react-hooks', 'import', 'react-native', 'boundaries'],
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-native/all',
    'plugin:@typescript-eslint/recommended',
    'plugin:import/errors',
    'plugin:import/warnings',
    'prettier',
  ],
  settings: {
    react: { version: 'detect', pragma: 'React', fragment: 'Fragment' },
    'import/parsers': {
      '@typescript-eslint/parser': ['.ts', '.tsx'],
    },
    'import/resolver': {
      typescript: {},
      node: { extensions: ['.js', '.jsx', '.ts', '.tsx'] },
    },
    // Architettura a layer: core/shared/feature/domain
    // Definizione gruppi per boundaries
    'boundaries/elements': [
      { type: 'core', pattern: 'src/core/**' },
      { type: 'shared', pattern: 'src/shared/**' },
      { type: 'feature', pattern: 'src/modules/homepage/**' },
      { type: 'domain', pattern: 'src/modules/{match,league,leagues,team,player,quotes}/**' },
    ],
  },
  rules: {
    // general
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'prefer-const': 'error',
    'no-var': 'error',
    eqeqeq: ['error', 'always'],

    // imports
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        pathGroups: [{ pattern: '@/**', group: 'internal', position: 'after' }],
        'newlines-between': 'always',
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
    'import/no-default-export': 'error',

    // react / typescript
    'react/prop-types': 'off',
    'react/react-in-jsx-scope': 'off',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'error',

    // react-native specific
    'react-native/no-inline-styles': 'error',
    'react-native/no-color-literals': 'error',
    'react-native/no-unused-styles': 'error',

    // boundaries rules
    // Boundaries principali: impedisce accoppiamenti errati tra layer
    'boundaries/dependencies': [
      'error',
      {
        default: 'allow',
        policies: [
          // shared è base: non può dipendere da feature/domain
          {
            from: { element: { type: 'shared' } },
            disallow: [
              { to: { element: { type: 'feature' } } },
              { to: { element: { type: 'domain' } } },
            ],
          },
          // domain non può dipendere da feature
          {
            from: { element: { type: 'domain' } },
            disallow: { to: { element: { type: 'feature' } } },
          },
          // feature può dipendere da shared, core e domain
          {
            from: { element: { type: 'feature' } },
            allow: [
              { to: { element: { type: 'domain' } } },
              { to: { element: { type: 'shared' } } },
              { to: { element: { type: 'core' } } },
              { to: { element: { type: 'feature' } } },
            ],
          },
          // core non dipende da feature/domain (solo eccezioni puntuali via override)
          {
            from: { element: { type: 'core' } },
            disallow: [
              { to: { element: { type: 'feature' } } },
              { to: { element: { type: 'domain' } } },
            ],
          },
        ],
      },
    ],
    // Evita import deep tra moduli: usare barrel/public API o alias @/
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['../../**', '../../../**', '../../../../**'],
            message: 'Evita import relativi profondi: usa alias @/ o API pubbliche.',
          },
          {
            group: ['src/modules/*/**', '!src/modules/**/index.ts', '!src/modules/**/index.tsx'],
            message: 'Non importare file interni di altri moduli: usa i loro barrel (index.ts).',
          },
        ],
      },
    ],
  },
  overrides: [
    // Abilita type-aware linting solo per sorgenti TS/TSX (evita errore su file config .cjs)
    {
      files: ['**/*.ts', '**/*.tsx'],
      parserOptions: {
        project: ['./tsconfig.json'],
      },
    },
    // I declaration files sono stub/ambient e spesso non fanno parte del progetto TS usato da ESLint.
    // Evitiamo il type-aware lint qui per prevenire errori del tipo:
    // "tsconfig does not include this file".
    {
      files: ['**/*.d.ts'],
      parserOptions: {
        project: null,
      },
      rules: {
        'import/no-default-export': 'off',
      },
    },
    // Test del modulo leagues/matchday: disabilitiamo il project TS per evitare errori di scope
    // quando il runner per-modulo usa tsconfig dedicati.
    {
      files: ['src/modules/leagues/matchday/__tests__/**/*.{ts,tsx}'],
      parserOptions: {
        project: null,
      },
    },
    // EX-001: Boundaries lint (scoped) per modulo homepage/home
    // Evita import diretti da altri moduli via percorsi profondi; usare le loro public API
    {
      files: ['src/modules/homepage/home/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['@/modules/*/**', '@/src/modules/*/**'],
                message:
                  'Non importare altri moduli direttamente: usa le loro public API (barrel) o servizi condivisi.',
              },
            ],
          },
        ],
      },
    },
    // Restrizioni import per modulo leagues/quotes: vietati import deep da altri moduli domain
    {
      files: ['src/modules/leagues/quotes/**/*.{ts,tsx}'],
      excludedFiles: ['src/modules/leagues/quotes/**/__tests__/**'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: [
                  'src/modules/*/**',
                  '!src/modules/leagues/quotes/**',
                  '@/modules/*/**',
                  '!@/modules/leagues/quotes/**',
                ],
                message:
                  'Non importare altri moduli domain direttamente: usa public API condivise (shared/core) o servizi dedicati.',
              },
            ],
          },
        ],
      },
    },
    // Strict override per modulo homepage/duels (ex compare-teams)
    {
      files: ['src/modules/homepage/duels/**/*.{ts,tsx}'],
      excludedFiles: ['src/modules/homepage/duels/**/__tests__/**'],
      parserOptions: {
        project: ['./tsconfig.module-homepage-duels.json'],
      },
      rules: {
        'react-native/no-inline-styles': 'error',
        'react-native/no-color-literals': 'error',
        'react-native/no-unused-styles': 'error',
        '@typescript-eslint/no-explicit-any': 'error',
      },
    },
    // Strict override per modulo leagues/performance (LP-006)
    {
      files: ['src/modules/leagues/performance/**/*.{ts,tsx}'],
      excludedFiles: ['src/modules/leagues/performance/**/__tests__/**'],
      rules: {
        'react-native/no-inline-styles': 'error',
        'react-native/no-color-literals': 'error',
        'react-native/no-unused-styles': 'error',
        '@typescript-eslint/no-explicit-any': 'error',
      },
    },
    {
      files: ['app/**/*.{ts,tsx}'],
      rules: { 'import/no-default-export': 'off' },
    },
    // Boundaries: modulo leagues/statistics — impedire import deep da altri moduli
    {
      files: ['src/modules/leagues/statistics/**/*.{ts,tsx}'],
      excludedFiles: ['src/modules/leagues/statistics/**/__tests__/**'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: [
                  'src/modules/*/**',
                  '!src/modules/leagues/statistics/**',
                  '@/modules/*/**',
                  '!@/modules/leagues/statistics/**',
                ],
                message:
                  'leagues/statistics: non importare internals di altri moduli; usa shared/core o le loro public API.',
              },
            ],
          },
        ],
      },
    },
    {
      files: ['**/*.ts', '**/*.tsx'],
      rules: { 'no-undef': 'off' },
    },
    // Consenti import relativi profondi nei test durante la migrazione (evita blocchi su pre-commit)
    {
      files: ['**/__tests__/**/*.{ts,tsx,js,jsx}', '**/tests/**/*.{ts,tsx,js,jsx}'],
      rules: {
        'no-restricted-imports': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        'react-native/no-inline-styles': 'off',
        'react-native/no-color-literals': 'off',
        'react-native/no-unused-styles': 'off',
      },
    },
    // Permetti l'uso di @ts-nocheck solo nel route match detail (temporaneo, da rimuovere post-refactor)
    {
      files: ['app/match/[id].tsx'],
      rules: {
        '@typescript-eslint/ban-ts-comment': 'off',
      },
    },
  ],
};
