## WinAlyze Supabase workspace

Questa cartella contiene il workspace Supabase supportato dal repo:

- `config.toml` per il bootstrap locale della CLI
- `migrations/` come source of truth dello schema tracciato
- `functions/delete-account` come unica edge function attiva nel workspace
- `functions/_shared` per helper condivisi tra funzioni

Gli stub `clerk-*` non fanno più parte del surface attivo: l'auth runtime del progetto è Supabase-only.

## Prerequisiti

1. Docker attivo in locale
2. Supabase CLI disponibile (`npx supabase --version` oppure installazione globale)

## Workflow locale supportato

Bootstrap del workspace locale:

```powershell
npx supabase start
```

Ricreazione del database locale dai file tracciati:

```powershell
npx supabase db reset
```

Note importanti:

- questo repo non traccia `supabase/seed.sql`, quindi `db reset` applica solo le migrazioni
- `supabase/config.toml` è la baseline locale supportata; non serve partire da `supabase link` per avviare il workspace in locale
- `supabase db push` non è il flusso consigliato per il bootstrap locale; usalo solo in modo intenzionale contro un progetto remoto già collegato

## Edge functions

Per lavorare sulla funzione tracciata nel repo:

```powershell
npx supabase functions serve delete-account
```

La funzione usa `_shared/cors.ts` e dipende dalle env che la CLI Supabase espone durante l'esecuzione locale.

## Tipi Supabase

Gli script del repo per i tipi sono separati dal bootstrap locale:

```powershell
npm run supabase:types
npm run verify:supabase-types
```

Entrambi richiedono `SUPABASE_PROJECT_ID` e leggono il progetto remoto per generare/verificare `src/types/supabase.ts`.

## Piani prezzo

L'app usa la tabella `public.plans` per esporre i piani prezzo.

Schema sintetico:

- `id` (text, PK) come slug stabile, ad esempio `free`, `silver`, `gold`
- `name`, `description`, `button_text` (text)
- `features` (text[])
- `popular` (boolean)
- `color` (text)
- `checkout_enabled` (boolean)
- `price_cents` (integer), `currency` (text), `interval` (`month`|`year`), `rank` (integer)
- `price`, `period` (text) per compatibilità UI legacy
- `created_at`, `updated_at` (timestamptz)

Migrazioni rilevanti per `plans`:

- `20251109_0001_create_plans.sql`
- `20251109_0002_seed_plans.sql`

RLS è abilitata con policy di sola lettura per `anon` e `authenticated`.
