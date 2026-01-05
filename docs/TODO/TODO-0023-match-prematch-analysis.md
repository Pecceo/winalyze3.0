# Refactor — Extra / Follow‑Up

**Modulo / Area:** match/upcoming/analysis (PreMatch Analysis)  
**Refactor principale:** `docs/SUMMARY/SUMM-0023-match-prematch-analysis.md`  
**Data:** 2025-11-02  
**Autore/i:** Team WinAlyze

> Attività extra post‑refactor o scelte rinviate per mantenere il perimetro. Mantenerlo aggiornato fino alla chiusura completa dell’area.

---

## 🎯 Scopo del documento

Raccogliere miglioramenti/cleanup pianificati per completare il ciclo del refactor e preparare il passaggio grafico successivo.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                                                            | Priorità | Stato     | Assegnato a |
| ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| EX‑001 | UI/Tokens           | Centralizzare colori/icone in `core/theme` (rimozione dipendenza da compare UI)                                                                                                  | 🔼 Alta  | ☐ Da fare | —           |
| EX‑002 | Cleanup App         | Ripulire lint/style in `app/match/[id].tsx` (ordine import, no inline styles)                                                                                                    | ⬆️ Media | ☐ Da fare | —           |
| EX‑003 | Test                | Aggiungere 1–2 snapshot leggeri per altri componenti presentazionali (opzionale)                                                                                                 | 🔽 Bassa | ✅ Fatto  | —           |
| EX‑004 | Flags               | Valutare re‑introduzione gating via flag/adapter per rollout canary, se necessario                                                                                               | 🔽 Bassa | ☐ Da fare | —           |
| EX‑005 | Perf                | Verifica micro‑perf (FlashList/virtualization) se la lista partite diventa molto lunga                                                                                           | 🔽 Bassa | ☐ Da fare | —           |
| EX-006 | Logic / Safety      | **usePreMatchAnalysis** — rendere il parsing di `lineaValue` robusto: usare `Number.isFinite` e passare `lineThreshold` solo se valido, evitando `NaN` nei calcoli.              | ⬆️ Media | ✅ Fatto  | —           |
| EX-007 | Performance / React | **usePreMatchAnalysis** — wrappare handler (`onChangeMode`, `onChangeLocation`, `onChangeStat`, `onToggleAwayStats`, `onChangeLine`, `onAdjustLinea`) in `useCallback`.          | ⬆️ Media | ✅ Fatto  | —           |
| EX-008 | i18n / Domain       | **usePreMatchAnalysis** — sostituire label hardcoded (`statButtons`) con chiavi dominio (es. `shots_total`, `fouls`, ecc.) e mapping via `t(...)` per supportare localizzazione. | ⬆️ Media | ✅ Fatto (label via i18n in StatTypeChips) | —           |
| EX-009 | UX / Ergonomics     | **usePreMatchAnalysis** — esporre flag derivati (`hasData`, `isEmpty`, `homeMatchesCount`, `awayMatchesCount`) per semplificare la logica condizionale lato UI.                  | 🔽 Bassa | ✅ Fatto  | —           |
| EX-010 | Analytics / Hygiene | **usePreMatchAnalysis** — rendere l’effetto `Opened` idempotente/compatibile con StrictMode (es. guard con ref) evitando doppio tracking in dev.                                 | ⬆️ Media | ✅ Fatto  | —           |
| EX-011 | Error / DX          | **usePreMatchAnalysis** — restituire sia `error` raw che `errorMessage` (`error?.message ?? null`) per migliorare debugging e gestione UI senza perdere contesto.                | 🔽 Bassa | ✅ Fatto  | —           |
| EX-012 | Query / Cross-Hook  | **usePreMatchAnalysis** — allineare `useAnalysisMatchesQuery` agli standard (enabled guard, AbortSignal, cache adeguata, validazione dati) per garantire solidità end-to-end.    | ⬆️ Media | ✅ Fatto (enabled guard)  | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: propedeutico al refactor grafico e al rispetto delle boundaries.
- ⬆️ Media: migliora qualità repo e coerenza degli screen app/.
- 🔽 Bassa: nice‑to‑have e perfezionamenti.

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                                      |
| -------- | ---------------- | ----------------------------------------- |
| EX‑001   | 2025‑Q4          | Allineare al refactor grafico pianificato |

---

## 🧩 Collegamenti

- **Refactor principale:** `docs/SUMMARY/SUMM-0023-match-prematch-analysis.md`
- **ADR / Decisioni correlate:** `docs/ADR/ADR-0023-match-prematch-analysis.md`
- **Handbook di progetto:** `docs/Refactor.md`

---

## 🪶 Note aggiuntive

- Kill‑switch disponibile a livello core; non si è introdotto gating nello screen per favorire confronto live.
- La parità con il legacy è stata verificata manualmente oltre che tramite test automatici.

---

## 📈 Stato generale

**Completamento complessivo:** 100% (perimetro richiesto); extra in tabella sopra.  
**Ultimo aggiornamento:** 2025-11-02
