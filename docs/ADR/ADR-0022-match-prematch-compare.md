# ADR-0022 — Match PreMatch Compare (query orchestration, validazione, chiavi locale)

**Stato:** Accettata  
**Data:** 2025-11-01  
**Autore/i:** WinAlyze Engineering  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0022-match-prematch-compare.md`

---

## 1) Contesto

Il legacy "pre-match compare" (tab di confronto squadre prima della partita) viveva accoppiato agli screen con logica, calcoli, colori e fetching dispersi. Obiettivi del refactor (senza modificare UI/logica esterna):

- Estrarre il modulo in `src/modules/match/upcoming/compare` (screen magri in `app/`).
- Introdurre orchestrazione standard con TanStack Query, validazione runtime (Zod), i18n, tokens UI, logging/analytics, ESLint strict e test.
- Decidere il livello dei `queryKeys` (dominio vs locali al modulo).

## 2) Decisione

- Adottare chiavi TanStack Query locali al modulo (`src/modules/match/upcoming/compare/services/queryKeys.ts`) per l’hook `useCompareStatsQuery`.
- Mantenere il file di chiavi a livello dominio (`src/modules/match/queryKeys.ts`) come opzione futura, ma non vincolante ora.
- Orchestrare il servizio `getCompareStats` tramite `useCompareStatsQuery` (TanStack Query).
- Validare le risposte con `TeamStatsSchema` (Zod) e fallback a `defaultTeamStats` in caso di `no-rows` (nessuna riga) o schema invalid.
- Tracciare analytics minimi (Success/Error/Opened/Filter.Changed) e usare il logger centralizzato.
- Centralizzare colori/costanti in tokens e imporre header/commenti e import order.

## 3) Motivazioni

- Incapsulamento: chiavi locali semplificano l’evoluzione del modulo e riducono il coupling anticipato.
- Coerenza con Refactor.md: Query + Zod + logger + analytics + i18n + tokens + tests.
- Parità di comportamento: mantiene calcoli, formattazioni, colori e fallback legacy.

## 4) Alternative considerate

| Alternativa                                          | Pro                                                     | Contro                                                   | Motivo esclusione                                |
| ---------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------ |
| Chiavi di dominio (`src/modules/match/queryKeys.ts`) | Invalidazioni cross-modulo più semplici; standard unico | Aumenta coupling; costo iniziale senza necessità attuale | Non necessarie ora; potremo convergere in futuro |

## 5) Impatti

- **Tecnici:** hook di query e chiavi locali; validazione runtime; orchestrazione standard; maggiore manutenibilità.
- **Organizzativi:** allineamento al manuale; facile estendere pattern ad altri sotto-moduli match.
- **Sul codice:** import aggiornati a `./queryKeys`; aggiunti schemi Zod, tokens UI, test.
- **Sul processo / CI / QA:** CI modulare già presente; test/lint/typecheck del modulo verdi.

## 6) Conseguenze a lungo termine

- Possibile futura convergenza a chiavi di dominio se emergeranno invalidazioni cross-slice.
- Contratto `TeamStats` formalizzato (campi `avg_*` elencati in `TEAM_STATS_NUMERIC_FIELDS` e sanitizzati a numeri finiti) per prevenire drift col backend.
- Base solida per estrarre shared (macro match, upcoming, completed) senza toccare UI.

## 7) Stato di implementazione

| Fase            | Stato       | Note                                         |
| --------------- | ----------- | -------------------------------------------- |
| Analisi         | ✅ Completa |                                              |
| Implementazione | ✅ Completa | `useCompareStatsQuery` usa chiavi locali     |
| Test            | ✅ Completi | 7 suite verdi sul modulo                     |
| Rollout         | ✅ Pronto   | Dietro struttura modulare, nessun impatto UX |

## 8) Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0022-match-prematch-compare.md`
- **Todo extra:** `docs/TODO/TODO-0022-match-prematch-compare.md`
- **Codice principale:**
  - `src/modules/match/upcoming/compare/services/getCompareStats.ts`
  - `src/modules/match/upcoming/compare/services/queries.ts`
  - `src/modules/match/upcoming/compare/services/queryKeys.ts`
  - `src/modules/match/upcoming/compare/schemas/teamStats.ts`

## 9) Revisione e note finali

La scelta delle chiavi locali è coerente con la preferenza di ridurre il coupling oggi. Verrà rivalutata se nascerà una reale esigenza di invalidazioni cross-modulo.
- 2025-12-14: rivalutazione convergenza key → restano locali; eventuale passaggio a chiavi di dominio richiederà ADR dedicata. Contratto TeamStats e sanitizzazione numerica esplicitati nel codice.

## 10) Storico versioni

| Data       | Autore | Modifica            |
| ---------- | ------ | ------------------- |
| 2025-11-01 | Team   | Creazione documento |
| 2025-12-14 | Team   | Aggiornamento contratto TeamStats e conferma chiavi locali |
