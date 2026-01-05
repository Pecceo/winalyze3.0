# Pulizia post‑refactor — Linee guida generali (app thin routes + src modules)

Questo documento definisce come completare la “pulizia” dopo il refactor modulare: in `app/` rimane solo la navigazione (thin routes); tutta UI/UX e logica vivono in `src/`. È generico e applicabile a tutti i moduli (homepage, leagues, match, team, player, …).

## Obiettivi

- app = solo routing (Expo Router) e wiring minimale
- src = schermi, componenti, hooks, servizi, layout di dominio
- Deep‑link chiari e stabili per ogni sotto‑feature (es. `/league/:id/matchday`)
- Refactor incrementale e sicuro: migrare un modulo alla volta senza rompere l’app

## Principi

- Named exports ovunque in `src/`
- Nessuna logica/UI in `app/` oltre a: parsing parametri route, fallback minimi, redirect
- Ogni feature ha la propria route reale (no “monoschermo” con tabs interne che non cambiano URL, salvo scelta consapevole)
- Layout/shell comuni vivono in `src` e vengono montati in `app` tramite `_layout.tsx` “thin”
- Il file di route generale del dominio (es. `app/league/[id].tsx`) non importa mai le Screen da `src` direttamente: orchestra importando i sotto‑index di `app` (es. `./[id]/matchday`) che a loro volta delegano alle Screen di `src`

## Struttura cartelle — scheletro

```text
app/
  homepage/
    index.tsx                    # (già esistente) thin route orchestratrice homepage
    ...                          # sottocartelle tab homepage, ognuna con index.tsx

  league/
    [id].tsx                     # thin entry del dominio leagues (guard/orchestratore tabs)
    [id]/
      _layout.tsx                # thin: monta la shell di dominio da src e <Slot />
      matchday/
        index.tsx                # thin: import da src/modules/leagues/matchday
      standings/
        index.tsx                # thin: import da src/modules/leagues/standings
      teams/
        index.tsx                # thin: import da src/modules/leagues/teams
      statistics/
        index.tsx                # thin: import da src/modules/leagues/statistics
      performance/
        index.tsx                # thin: import da src/modules/leagues/performance
      officials/
        index.tsx                # thin: import da src/modules/leagues/officials
      quotes/
        index.tsx                # thin: import da src/modules/leagues/quotes
```

```text
src/
  modules/
    leagues/
      detail/                    # shell/layout e componenti comuni del dominio
        LeagueLayout.tsx         # header/tabbar/toolbar di dominio + {children}
        LeagueHeader.tsx
        LeagueTabs.tsx           # opzionale, se si sceglie UX a tab
        hooks/
          useLeagueData.ts       # fetch/normalize dati lega
        constants/
          tokens.ts              # design tokens locali (in attesa di centralizzazione)
      matchday/
        ... (screen, components, hooks, services, constants, types)
      standings/
        ...
      teams/
        ...
      statistics/
        ...
      performance/
        ...
      officials/
        ...
      quotes/
        ...
```

## Pattern: thin route (per ogni sotto‑feature)

In `app/league/[id]/<feature>/index.tsx`:

- Legge `id` con `useLocalSearchParams()` e lo valida (zod)
- Nessuna logica UI; renderizza la Screen dal modulo `src/modules/leagues/<feature>`
- In caso di `id` mancante/errato: piccolo stato di errore (senza colori hard‑coded)

Esempio (pseudo):

```tsx
// app/league/[id]/matchday/index.tsx (thin)
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { z } from 'zod';
import { MatchdayScreen } from '@/src/modules/leagues/matchday';

const Params = z.object({ id: z.string().min(1) });
export default function Route() {
  const { id } = useLocalSearchParams();
  const p = Params.safeParse({ id: Array.isArray(id) ? id[0] : id ?? '' });
  if (!p.success) return null; // o EmptyState minimale
  return <MatchdayScreen leagueId={p.data.id} />;
}
```

## Pattern: orchestratore del dominio (file generale)

In `app/league/[id].tsx`:

- Non si importano le Screen direttamente da `src`
- Si importano i sotto‑index dalla cartella `app/league/[id]/<feature>` e li si usano per orchestrare le tab o il contenuto (stile `app/homepage/index.tsx`)
- Facoltativamente si supporta `?tab=` per deep‑link della tab attiva

Esempio (estratto):

```tsx
import MatchdayRoute from './[id]/matchday';
// ... altre importazioni

// dentro il mapping/tab rendering
{ key: 'giornata', label: 'Giornata', render: () => <MatchdayRoute /> }
```

## Pattern: layout/shell di dominio

In `app/league/[id]/_layout.tsx` (thin):

```tsx
import React from 'react';
import { Slot, useLocalSearchParams } from 'expo-router';
import { LeagueLayout } from '@/src/modules/leagues/detail/LeagueLayout';
export default function Layout() {
  const { id } = useLocalSearchParams();
  const leagueId = Array.isArray(id) ? id[0] : id;
  return (
    <LeagueLayout leagueId={leagueId ?? ''}>
      <Slot />
    </LeagueLayout>
  );
}
```

In `src/modules/leagues/detail/LeagueLayout.tsx` (UI/UX completa):

```tsx
export function LeagueLayout({
  leagueId,
  children,
}: {
  leagueId: string;
  children: React.ReactNode;
}) {
  // header lega, tabbar di dominio (se prevista), fetch dati header via hook, ecc.
  return <>{children}</>;
}
```

<!-- Sezione route group rimossa: non utilizziamo più gruppi sperimentali (v2). -->

## Playbook migrazione (per ogni modulo)

1. Audit vs Refactor.md del modulo in `src/modules/...`
2. Implementa thin route `app/.../<feature>/index.tsx`
3. Adegua il file generale del dominio a orchestrare importando i sotto‑index di `app` (non le Screen di `src`)
4. Se serve shell comune, introduce `_layout.tsx` thin + `LeagueLayout` in `src`
5. Test locali (smoke): thin route, orchestratore, deep‑links
6. PR con checklist (lint, typecheck, test)
7. Depreca/elimini rotte compat o codice legacy una volta consolidato

## Testing e qualità

- Lint/typecheck: zero error, warnings “noti” minimizzati
- Jest: smoke test per thin routes (montano senza crash) e per la shell
- Deep‑link: aprire manualmente le route critiche (`/league/:id/matchday`, ecc.)
- Analytics/flags: opzionali, con wrapper in `src/core`

## Naming & convenzioni

- Sottocartelle feature = snake‑case o kebab‑case coerente (es. `matchday`, `standings`)
- Indici thin sempre `index.tsx` in `app/.../<feature>/`
- Layout di dominio in `src/modules/<dominio>/detail/` o `.../shared/`
- Evitare color literals in `app/` (usare tokens in `src` se richiesto)
- Il file generale del dominio in `app/` importa solo i sotto‑index della stessa cartella `app`, non i componenti/screen direttamente da `src`

## Do / Don’t

- Do: thin in `app`, logica/UI in `src`
- Do: route per ogni feature con deep‑link
- Do: layout comune in `src` montato da `_layout.tsx`
- Don’t: riprodurre logica di fetch o UI in `app`
- Don’t: duplicare header/tabbar durante la migrazione (spostare, non copiare)

## Checklist rapida per PR

- [ ] Thin route creata in `app/.../<feature>/index.tsx`
- [ ] Nessuna logica/UI in `app`
- [ ] Layout/shell (se necessario) in `src`, montato da `_layout.tsx`
- [ ] Lint/typecheck OK, test smoke OK
- [ ] Deep‑link testati
- [ ] Note di migrazione (eventuali deprecazioni)

---

Decisioni confermate:

- Shell per la tabbar (layout di dominio in `src`) — Sì
- Migrazione incrementale modulo‑per‑modulo — Sì

Nota: non utilizziamo più route group sperimentali `(v2)`; iteriamo direttamente sulle rotte ufficiali mantenendo compatibilità e deep‑link.

Resta da chiarire (quando affronteremo i prossimi moduli):

- Centralizzazione tokens (quando e dove): da `constants/tokens.ts` di modulo a `src/core/theme` quando verrà affrontato il refactor grafico di ogni dominio/modulo
- Naming definitivo per `detail/` vs `shared/` nel dominio leagues (detail quando condiviso all'interno del modulo. shared quando condiviso all'interno del dominio/in altri dominii)
- Strategia di rimozione rotte “compat” e redirect legacy
