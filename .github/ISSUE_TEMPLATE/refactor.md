---
name: Refactor module
about: Template per pianificare un refactor modulo-per-modulo
title: 'Refactor: <module> - breve descrizione'
labels: refactor
assignees: ''
---

## Riassunto

<!-- Breve sommario del refactor -->

## Ambito (scope)

- Modulo/i interessati (es. homepage/leagues)
- File/Cartelle da spostare

## Passaggi previsti

1. Creare struttura in `src/modules/<module>/` (components, hooks, services, types, utils)
2. Spostare file, aggiungere header comment e barrel `index.ts`
3. Tipizzare i nuovi file (Zod/TS)
4. Aggiungere test base (component + hook)
5. Eseguire lint, typecheck, test
6. Aprire PR secondo `.github/PULL_REQUEST_TEMPLATE.md`

## Criteri di accettazione

- Tutti i test passano
- `npm run typecheck` senza errori
- `npm run lint -- --ext .ts,.tsx --max-warnings=0` senza warning/error
- PR approvata dai reviewers assegnati

## Stima

- Tempo stimato: [x] giorni

## Rischi/Note

- Dipendenze incrociate con altri moduli (descrivere)
- File con default exports (se presenti) devono essere convertiti a named export

## Passaggi di verifica in CI

- CI deve eseguire: typecheck, lint, test
