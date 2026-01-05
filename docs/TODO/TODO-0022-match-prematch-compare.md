# Refactor — Extra / Follow‑Up

**Modulo / Area:** match/upcoming/compare (PreMatch Compare)
**Refactor principale:** `docs/SUMMARY/SUMM-0022-match-prematch-compare.md`
**Data:** 2025‑11‑01
**Autore/i:** WinAlyze Engineering

---

## 🎯 Scopo del documento

Backlog di attività post‑refactor per consolidare il modulo e preparare riusi futuri, senza modificare la UI/logic esterna.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria            | Descrizione sintetica                                                                                                                                                                | Priorità | Stato       | Assegnato a |
| ------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----------- | ----------- |
| EX‑001 | Architecture         | Creare cartelle shared: `src/modules/match/shared`, `match/upcoming/shared`, `match/completed/shared` (vuote, preparatorie)                                                          | ⬆️ Media | ✅ Fatto    | —           |
| EX‑002 | Feature Flags        | Aggiungere guard/flag (kill‑switch) sulla Screen di Compare per disabilitare runtime se necessario                                                                                   | 🔼 Alta  | ✅ Fatto    | —           |
| EX‑003 | Architecture         | Valutare convergenza futura a queryKeys di dominio se emergono invalidazioni cross‑modulo (confermata scelta locale, nota in ADR)                                                    | 🔽 Bassa | ✅ Fatto    | —           |
| EX‑004 | Orchestrator         | (Opzionale) Usare `useCompareStatsQuery` direttamente nello Screen, lasciando hook di orchestrazione come util                                                                       | ⬆️ Media | ✅ Fatto    | —           |
| EX‑005 | Docs                 | Aggiungere ADR qualora in futuro si passasse a chiavi di dominio (sostituisce ADR‑0022)                                                                                              | 🔽 Bassa | ✅ Fatto    | —           |
| EX‑006 | CI                   | Rivedere workflow `ci-match-upcoming-compare.yml` per assicurare scope aggiornato post refactor                                                                                      | ⬆️ Media | ✅ Fatto    | —           |
| EX‑007 | Performance / React  | **usePreMatchCompare** — wrappare `onChangeFilter` in `useCallback` per mantenere riferimento stabile ed evitare re-render inutili nei componenti figli.                             | ⬆️ Media | ✅ Fatto    | —           |
| EX‑008 | Analytics / Hygiene  | **usePreMatchCompare** — rendere l’effetto `Opened` idempotente (es. `useRef` guard) invece di usare `eslint-disable`, prevenendo doppi eventi in StrictMode/dev.                    | ⬆️ Media | ✅ Fatto    | —           |
| EX‑009 | Validation / Safety  | **usePreMatchCompare** — garantire valori numerici coerenti in `homeStats`/`awayStats` (via validazione/normalizzazione, es. Zod) per evitare `NaN`/valori sporchi nelle card.       | 🔼 Alta  | ✅ Fatto    | —           |
| EX‑010 | Logic / Safety       | **usePreMatchCompare** — assicurare che `expected()` e `summaryRows` gestiscano input non validi (fallback a 0) evitando propagazione di `NaN` nei calcoli attesi.                   | ⬆️ Media | ✅ Fatto    | —           |
| EX‑011 | Domain / Consistency | **usePreMatchCompare** — consolidare struttura `TeamStats` e chiavi `avg_*` come contratto di dominio documentato (ADR) per prevenire drift tra backend e mapping delle card.        | ⬆️ Media | ✅ Fatto    | —           |
| EX‑012 | UX / Ergonomics      | **usePreMatchCompare** — esporre flag derivati (`hasStats`, `isEmpty`) per semplificare la gestione di stati “no data” nello screen senza duplicare logica.                          | ⬆️ Media | ✅ Fatto    | —           |
| EX‑013 | Query / Cross-Hook   | **usePreMatchCompare** — allineare `useCompareStatsQuery` agli standard (enabled guard, AbortSignal, cache adeguata, validazione payload) per garantire solidità dell’intero flusso. | ⬆️ Media | ✅ Fatto    | —           |
| EX‑014 | Validation / Safety  | **useCompareFilters** — validare `setFilter('filterMode', value)` usando `options.filterMode.options` (se presenti), ignorando valori non ammessi per evitare stati invalidi.        | ⬆️ Media | ✅ Fatto    | —           |
| EX‑015 | Logic / Consistency  | **useCompareFilters** — riallineare il valore di `mode` quando cambiano `defaultValue`/`options` (es. reset al nuovo default o clamp al primo valore valido).                        | ⬆️ Media | ✅ Fatto    | —           |
| EX‑016 | API / Ergonomics     | **useCompareFilters** — esporre helper `setFilterMode` come alias tipizzato di `setMode` per uso diretto nei consumer mantenendo compatibilità con `setFilter`.                      | ⬆️ Media | ✅ Fatto    | —           |
| EX‑017 | Code Quality         | **useCompareFilters** — rimuovere il cast superfluo `as FilterMode` in `filters` e mantenere typings puliti basati sullo stato `mode`.                                               | ⬆️ Media | ✅ Fatto    | —           |

---

## 🧭 Criteri di Priorità

- 🔼 **Alta:** controllo runtime/affidabilità (flag) o blocchi a catena.
- ⬆️ **Media:** migliorano riuso/manutenzione (shared, semplificazione orchestratore).
- 🔽 **Bassa:** decisioni differibili/documentali.

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                       |
| -------- | ---------------- | -------------------------- |
| EX‑002   | 2025‑11‑15       | Kill‑switch utile in Alpha |

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0022-match-prematch-compare.md`
- **ADR:** `docs/ADR/ADR-0022-match-prematch-compare.md`

---

## 🪶 Note aggiuntive

- Nessun impatto UI previsto. Tutte le attività sono additive o di wiring.

---

## 📈 Stato generale

**Completamento complessivo:** 100%  
**Ultimo aggiornamento:** 2025‑12‑14
