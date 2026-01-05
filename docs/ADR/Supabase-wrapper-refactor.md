# ADR: Supabase Wrapper — Refactor di progetto (v1)

## Obiettivo

Centralizzare la creazione e l’uso del client Supabase in un wrapper unico in `@/core/supabase` per:

- Configurazione e lifecycle coerenti (singleton, lazy init, re-init sicuro).
- Tracciamento e logging standard (Analytics + Logger).
- Policy d’errore e messaggistica i18n consistenti.
- Facilità di mocking nei test.
- Ridurre il coupling tra moduli e la libreria Supabase.

## Requisiti chiave

- API unica esportata dal core, nessun modulo deve importare direttamente la libreria Supabase.
- Supporto a: query cancellabili (AbortController), timeout, retry opzionale, mappatura errori Supabase (e.g. `no-rows`, `relation-missing`).
- Tipizzazione forte per rows/queries (TypeScript) + validazione Zod dove necessario.
- Integrazione con Auth (session refresh, token rotazione) senza leakage nei moduli.

## Contratto API (proposta)

- `getSupabaseClient(): Chain | null`
  - Ritorna l’istanza corrente o `null` se non inizializzata.
- `initSupabaseClient(config?: Partial<Config>): Chain`
  - Inizializza il client (idempotente), valida env con Zod, setta listener Auth.
- `resetSupabaseClient(): void`
  - Svuota l’istanza (utile per test o logout hard).
- `withAbort<T>(fn: (client: Chain, signal: AbortSignal) => Promise<T>, opts?: { timeoutMs?: number }): Promise<T>`
  - Esegue una chiamata fornendo `AbortSignal` + timeout; mappa `AbortError` in i18n timeout.
- `mapSupabaseError(err: unknown): { code?: string; message: string }`
  - Converte errori noti (`no-rows`, `relation-missing`, network) in messaggi user-friendly, con fallback generico.

Note: `Chain` = interfaccia minima del client Supabase usata nei moduli (e.g. `from().select().eq()`), definita nel core.

## Gestione Auth

- Listener su `onAuthStateChange` per aggiornare token e re-iniziare client quando necessario.
- Esposizione di `getSession()`/`getUser()` tramite funzioni helper nel core, non direttamente dai moduli.
- Rinnovo token trasparente per le query; in caso di failure, log + evt Analytics.

## Logging & Analytics

- Tutte le funzioni del wrapper tracciano eventi:
  - `Core.Supabase.Init.Success|Error`
  - `Core.Supabase.Query.Start|Success|Empty|Error|Timeout|Abort`
- Logger: `info|warn|error` con scope + payload minimo.

## Errori & i18n

- Messaggi standard:
  - Generico: `t('common.error.generic', 'Servizio non disponibile')`
  - Timeout: `t('common.error.timeout', 'Timeout nel caricamento dei dati')`
  - Auth: `t('common.error.auth', 'Sessione non valida, riprova')`
- I moduli non costruiscono messaggi, consumano quelli del wrapper.

## Migrazione (fasi)

1. Foundation (core):
   - Creare `@/core/supabase` con API proposta.
   - Definire `Chain` + helpers (`withAbort`, `mapSupabaseError`).
   - Zod per env (URL, KEY, timeouts default, flags).
2. Infrastruttura test:
   - Mock factory: `createMockSupabaseChain(overrides?)` in `@/test-utils/supabase`.
   - Jest setup: mock di default del core wrapper per test unit.
3. Moduli “pilota” (roster, compare, analysis):
   - Sostituire import diretti con `getSupabaseClient()`.
   - Usare `withAbort` per chiamate con timeout.
   - Adeguare messaggi di errore alle stringhe i18n del core.
4. Moduli restanti (per dominio):
   - match/completed, player/_, leagues/_, homepage/\*.
   - Uniformare logging/analytics (event names coerenti).
5. Pulizia:
   - Rimuovere duplicati di wrapper locali.
   - Aggiornare documentazione e README.

## Linee guida di implementazione

- Non introdurre breaking changes sugli output dei servizi; mantenere shape e conversioni.
- Dove i test aspettano errori specifici (es. timeout), instradare via `withAbort` per coerenza.
- I servizi devono:
  - Recuperare client con `getSupabaseClient()`.
  - Se `null`, loggare e lanciare errore generico i18n.
  - Eseguire query con `withAbort` quando appropriato.
  - Validare con Zod e gestire fallback (default values) dove definito.

## Edge cases

- Client non inizializzato: errore generico + Analytics.
- Abort/timeout: `AbortError` → messaggio timeout.
- no-rows: fallback di default stats.
- Sessione scaduta: re-init + retry singolo; se fallisce, errore auth.
- Dati vuoti: log `Empty` e ritorno `[]`/default object.

## Test plan

- Unit: wrapper (init/reset, withAbort timeout/abort, error mapping, i18n messages).
- Unit: servizi migrati (happy path, empty, error, timeout, no-rows fallback).
- Integration-lite: moduli con mock client shared.
- Snapshot: invariati; aggiornare dove testano testo i18n.

## Impatti su test esistenti (fix comuni)

- Aggiornare attese messaggi: molte suite si aspettano stringhe hard-coded diverse.
- Mock coerente del core: evitare `TypeError: getSupabaseClient is not a function` tramite export unico.
- Evitare variabili out-of-scope in `jest.mock`: prefissare con `mockRefetch` o spostare dentro factory.

## Worklog suggerito

- PR 1: Aggiunta wrapper core + test + util di mocking.
- PR 2: Migrazione moduli pilot + fix test.
- PR 3+: Migrazione restante per dominio.
- PR finale: cleanup, README, script di validazione.

## Checklist di conformità per ogni servizio

- [ ] Non importa supabase direttamente.
- [ ] usa `getSupabaseClient()` + gestione `null`.
- [ ] timeout/abort via `withAbort` quando sensato.
- [ ] logging/analytics standardizzato.
- [ ] i18n messaggi dal core.
- [ ] zod validate + fallback documentato.
- [ ] test aggiornati (happy + error + timeout).

## Note

Questo ADR è una base v1. In fase di implementazione, si potranno aggiungere:

- Telemetria tempi di query.
- Circuit breaker semplice per failure ripetuti.
- Cache lato client (se TanStack Query non copre i casi specifici).
