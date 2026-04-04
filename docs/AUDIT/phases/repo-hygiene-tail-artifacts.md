# Repo Hygiene Tail Artifacts

Archivio creato il `2026-04-04` durante `BUNDLE-33`.

## Rimossi dal root/shared surface

- `DATABASE AGGIORNATO AL 26.12.25.txt`
- `InternalBytecode.js`
- `supabase/.temp/cli-latest`
- `.copilot/todo_list.json`

## Classificazione

- `DATABASE AGGIORNATO AL 26.12.25.txt`: export SQL storico e context-only del database, non source of truth per schema o runtime.
- `InternalBytecode.js`: placeholder locale per richieste Metro symbolication, non codice applicativo.
- `supabase/.temp/cli-latest`: file temporaneo locale della Supabase CLI.
- `.copilot/todo_list.json`: task list locale di processo, non artifact condiviso di team.

## Note preservate

- L'unico contenuto con valore storico minimo era il dump SQL datato `2025-12-26`, che rappresentava uno snapshot locale dello schema utile come contesto occasionale ma non adatto a restare nel root del repo.
- La source of truth dello schema resta nelle migration Supabase e negli asset/documenti intenzionali sotto `docs/**`, non in export ad hoc tracciati al root.

## Decisione

Gli artifact locali o temporanei non devono vivere nel root condiviso o in path tracciati del repo. Se in futuro serviranno nuovi export o note di lavoro locali, dovranno restare fuori git oppure essere convertiti esplicitamente in documentazione intenzionale sotto `docs/**`.
