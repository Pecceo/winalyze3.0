## Supabase: piani (Price)

Questa app usa una tabella `public.plans` per esporre i piani prezzo.

### Schema sintetico

- id (text, PK) — slug stabile (es. `free`, `silver`, `gold`)
- name, description, button_text (text)
- features (text[])
- popular (boolean)
- color (text)
- checkout_enabled (boolean)
- price_cents (integer), currency (text), interval (`month`|`year`), rank (integer)
- price, period (text) — compatibilità UI legacy
- created_at, updated_at (timestamptz)

RLS abilitata con policy di sola lettura per `anon` e `authenticated`.

### Migrazioni locali

1. Installare la CLI: https://supabase.com/docs/guides/cli
2. Effettuare il login ed associare il progetto (`supabase link`)
3. Applicare migrazioni e seed:

```powershell
supabase db reset
```

Oppure:

```powershell
supabase db push
```

Le migrazioni rilevanti:

- `20251109_0001_create_plans.sql`
- `20251109_0002_seed_plans.sql`

### Note

- L'app legge direttamente dalla tabella `public.plans` via Supabase JS.
- In assenza di backend o in caso di errore, il modulo fa fallback su dati locali validati con Zod.
