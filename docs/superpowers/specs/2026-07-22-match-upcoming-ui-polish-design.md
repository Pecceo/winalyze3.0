# Match Upcoming — UI polish + bug navigazione Today

**Data:** 2026-07-22
**Moduli:** `match/upcoming/combined-formations`, `match/upcoming/analysis`, `match/upcoming/compare`, `homepage/today`
**Tipo:** rifinitura UI/UX (trasparenze, leggibilità, grafica categorie) + 1 fix funzionale (persistenza data) + 1 gate dati (prima giornata) + 1 fix wiring (media lega gialli in compare) + 1 fix asset (icona rossi).

---

## 1. Obiettivi

Batch di rifiniture sulle superfici pre-match e un bugfix di navigazione, raccolte dal feedback utente:

1. `combined-formations`: card più leggibili e coerenti (trasparenze, no troncamenti, categorie chiare).
2. `analysis`: chip media-lega trasparente, grafica 1X2 sensata (non barre), icona rossi corretta, gate "prima giornata".
3. `compare`: icona rossi corretta, media lega per i gialli, gate "prima giornata".
4. `today`: tornando da un match si resta sul giorno selezionato (oggi il giorno si resetta a "oggi").

## 2. Scope

**In scope**

- Trasparenze card (referee, player panel, migliori spunti, chip media lega analysis).
- Relabel pill metrica duello + propagazione nelle frasi del player panel.
- Leggibilità titoli "migliori spunti" (no troncamento).
- Card arbitro: entrambe le medie mostrate per intero (no dati extra).
- Redesign grafica 1X2 in analysis (badge risultato al posto della barra).
- Fix icona categoria "Cartellini Rossi" (analysis + compare) → `red_cards.png`.
- Media lega gialli in compare (wiring `leagueKey: 'cards'`).
- Gate "prima giornata" (`fixtures.round === '1'`) con messaggio dedicato in analysis + compare.
- Persistenza `selectedDate` in `today`.
- i18n + test associati.

**Out of scope (deciso con l'utente)**

- Media lega per **cartellini rossi** e **parate** in compare: i dati non esistono in `ai_stats_league_averages` (vedi §3). Nessun intervento; eventuale pipeline dati è lavoro separato.
- Gate "prima giornata" in `combined-formations` (non richiesto).
- Refactor non correlati.

## 3. Grounding dati (verificato su DB `2025/2026`)

- `ai_stats_league_averages.stat_key` presenti: **`cards, corners, fouls, offsides, shots, shots_on_target, tackles`**.
  → Media lega disponibile per i **gialli** (`cards`); **assente** per rossi e parate.
- `fixtures` ha colonna **`round`** (text: `"1"`, `"2"`, …; null / `"Extra Preliminary Round"` per coppe).
  → "Prima giornata" = `round === '1'`.

## 4. Design per modulo

### 4.1 `combined-formations`

**Trasparenze** — `backgroundColor: theme.colors.surface` → `theme.colors.transparent`, **bordo invariato**:

- `components/RefereeCard.tsx` (`styles.card`, ~riga 104).
- `components/PlayerPropPanel.tsx` (`styles.card`, ~riga 234).
- `components/TopAngles.tsx` (`styles.row`, ~riga 158).

**Card arbitro — mostrare entrambe le medie per intero** (`RefereeCard.tsx`):

- Oggi: singola riga `parts.join(' · ')` con `numberOfLines={1}` → troncamento ("… falli/pa…").
- Nuovo: due elementi affiancati/impilati (pill o due righe), es.
  - `1.0` gialli/partita
  - `19.0` falli/partita
- Nessun dato extra (scelta utente: _solo medie complete_; niente confronto lega né n. partite). Tag severità invariato.
- Rimuovere `numberOfLines={1}` dalla `sub` o ristrutturare in un contenitore che avvolge.

**Pill metrica più chiare** (`components/MetricPills.tsx` → `metricLabel`):
| metric | prima | dopo (it) |
|---|---|---|
| `FALLI_FATTI` | Falli | **Falli fatti** |
| `FALLI_SUBITI` | Subiti | **Falli subiti** |
| `CONTRASTI` | Contrasti | Contrasti |
| `CARTELLINO` | Cartellino | **Ammonizione** |

- Chiavi i18n: `stats.fouls`, `stats.fouled`, `stats.tackles`, `stats.card` (namespace `cf`). Aggiornare tutte le lingue.
- `metricLabel()` è riusato in `PlayerPropPanel` (`"2+ falli fatti"`, `"falli fatti/90"`, ecc.) → la propagazione è voluta e migliora la chiarezza. Verificare che le frasi risultino naturali.
- Nota larghezza: 4 pill `flex:1`; con etichette a due parole consentire wrap su 2 righe o leggera riduzione font se necessario.

**Leggibilità migliori spunti** (`components/TopAngles.tsx`):

- Titolo (`styles.rowTitle`, riga ~110): rimuovere `numberOfLines={1}` → il titolo (es. "H. Heggheim — candidato al giallo") va a capo, nome + etichetta sempre interi.
- La riga "motivo" (`rowSub`) resta sotto; valutare `numberOfLines={2}` sul motivo per equilibrio.

### 4.2 `analysis` (`views/StatisticsAnalysisView.tsx` + `components/MatchCard.tsx`)

**Chip media lega trasparente** (`styles.leagueRef`, ~riga 439):

- `backgroundColor: surfaceAlt` → `transparent`, aggiungere `borderWidth: 1` + `borderColor: theme.colors.border` per mantenere la forma "chip".

**Grafica 1X2** — la barra orizzontale rappresenta una magnitudine, ma 1X2 è categoriale (V/P/S) → in `analysisMode === '1X2'` la barra compatta sembra un puntino.

- Sostituire il rendering della `MatchCard` quando `compactBar`/`1X2` con un **indicatore di risultato**: punteggio `casa–trasferta` (già fornito da `getStatForMatch`) + **badge lettera** colorato dal tono (`getCardTone`: success=V, warning=P, danger=S).
- Riusare il pattern visivo del `SettlementCard` della `ClassicAnalysisView` (logo avversaria + badge risultato) per coerenza.
- Implementazione: aggiungere un ramo dedicato in `MatchCard` (o un piccolo componente `ResultBadge`) attivo quando `compactBar === true`; U/O e altre modalità restano invariate (barra proporzionale).
- **Badge localizzato** via chiavi i18n (non hardcode), vedi §5.

**Icona cartellini rossi** → vedi §4.4 (fix condiviso). In analysis l'icona è mappata in `components/StatTypeChips.tsx` (`iconMap['Cartellini Rossi'] = COMPARE_RED_CARDS_ICON`); il fix è nella costante condivisa, nessuna modifica locale necessaria.

**Gate "prima giornata"** → vedi §4.5.

### 4.3 `compare` (`views/StatisticsCompareView.tsx`)

**Media lega gialli**:

- `STAT_MARKET_META.yellowCards`: aggiungere `leagueKey: 'cards'` (oggi assente → nessun confronto lega).
- `redCards` e `saves` restano senza `leagueKey` (dati assenti). Comportamento invariato: la sezione "Media lega" semplicemente non compare per quelle categorie.

**Icona cartellini rossi** → §4.4 (`CATEGORY_IMAGES.redCards = COMPARE_RED_CARDS_ICON`, fix nella costante).

**Gate "prima giornata"** → §4.5 (compare ha già `fixtureId` nei props).

### 4.4 Fix asset icona rossi (`src/shared/assets/images.ts`)

- Esistono due asset: `red-card.png` (cartellino "evento", singolare) e `red_cards.png` (categoria, plurale, coerente con `yellow_cards.png`).
- Oggi: `COMPARE_RED_CARDS_ICON = redCardIcon` (= `red-card.png`) → categoria mostra l'icona sbagliata.
- Fix: importare `compareRedCardsIcon from '@/assets/images/red_cards.png'` e `export const COMPARE_RED_CARDS_ICON = compareRedCardsIcon;`.
- **Non toccare** `RED_CARD_ICON` (resta `red-card.png`, usato per gli eventi partita).
- Effetto: corregge automaticamente sia analysis (`StatTypeChips`) sia compare (`CATEGORY_IMAGES`).

### 4.5 Gate "prima giornata" (shared → analysis + compare)

- Nuovo micro-servizio `getFixtureRound(fixtureId)` (query minimale `fixtures.round` per id) + hook TanStack (`useFixtureRoundQuery`), collocazione in `match/upcoming/shared` (o modulo esistente equivalente; seguire i pattern query dei moduli).
- Nuovo componente presentazionale `FirstMatchdayNotice` (riusa `AppEmptyState` con icona calendario) con copy da §5.
- **Analysis**: la route `app/match/upcoming/[id]/analysis/index.tsx` ha già `id`; passarlo (`fixtureId`) a `PreMatchAnalysisScreen` → alle view. Quando `round === '1'`, renderizzare `FirstMatchdayNotice` al posto della vista (dopo il caricamento del round).
- **Compare**: `fixtureId` già presente nei props; stesso gate in `StatisticsCompareView`/screen.
- Gate solo per `round === '1'` (stringa). Round non numerici (coppe) → comportamento normale.
- Non bloccante: se il round non è recuperabile, fallback = mostrare la vista normale (nessuna regressione).

### 4.6 `today` — persistenza giorno selezionato (`screens/TodayScreen.tsx`)

- Causa: `selectedDate` è `useState(() => startOfLocalDay(new Date()))` (riga ~128); al ritorno dal match la screen si rimonta e la data torna a oggi.
- Fix (primario): **URL search param** del tab `today`.
  - Leggere `date` da `useLocalSearchParams` all'init: `selectedDate` iniziale = param (se valido `YYYY-MM-DD`) altrimenti oggi.
  - In `selectDate`, oltre a `setSelectedDate`, chiamare `router.setParams({ date: nextDateKey })`.
  - I param vivono nello stato di navigazione → sopravvivono al rimontaggio; bonus: giorno deep-linkabile.
- Verifica in fase implementativa (systematic-debugging): confermare con log che (a) la screen effettivamente si rimonta e (b) i param persistono al ritorno. Se i param non sopravvivessero, fallback: store leggero (module-level/Zustand/context sopra i tab) per `lastSelectedDateKey`.
- Attenzione: mantenere coerenti gli `useEffect` che dipendono da `selectedDateKey` (reset impression/perf) — nessun loop.

## 5. i18n

### 5.1 Metriche (namespace `cf`, chiavi `stats.*`) — tutte le lingue

- `stats.fouls`: it "Falli fatti" · en "Fouls committed" · es "Faltas cometidas" · fr "Fautes commises" · de "Begangene Fouls" · pt "Faltas cometidas"
- `stats.fouled`: it "Falli subiti" · en "Fouls won" · es "Faltas recibidas" · fr "Fautes subies" · de "Erlittene Fouls" · pt "Faltas sofridas"
- `stats.tackles`: invariato (Contrasti/Tackles/…)
- `stats.card`: it "Ammonizione" · en "Booking" · es "Amonestación" · fr "Avertissement" · de "Verwarnung" · pt "Cartão"
- (Wording non-it indicativo; rifinire seguendo lo stile dei file esistenti.)

### 5.2 Badge risultato 1X2 (namespace analysis, nuove chiavi `result.win/draw/loss`, valore = lettera)

| locale | win | draw | loss |
| ------ | --- | ---- | ---- |
| it     | V   | P    | S    |
| en     | W   | D    | L    |
| es     | V   | E    | D    |
| fr     | V   | N    | D    |
| de     | S   | U    | N    |
| pt     | V   | E    | D    |

- Opzionale/coerenza: allineare `SettlementCard` (ClassicAnalysisView) alle stesse chiavi (oggi usa inline `isItalian ? 'V'/'S'/'P' : 'W'/'D'/'L'`). Basso rischio; da valutare in plan.

### 5.3 Copy "prima giornata" (nuove chiavi, es. `firstMatchday.title/subtitle`)

- **it**: "Prima giornata di campionato" / "Le statistiche stagionali non sono ancora disponibili: le predizioni saranno attive dalla 2ª giornata."
- **en**: "First matchday of the season" / "Seasonal statistics aren't available yet: predictions will be active from matchday 2."
- es/fr/de/pt: tradurre seguendo lo stile dei file esistenti.

## 6. Testing (module-first, colocati)

- `combined-formations`: aggiornare test label pill (`components.misc.test.tsx`); assert trasparenza (nessun `surface` sulle card target); titolo spunti non troncato.
- `analysis`: nuovo test badge 1X2 (rende V/P/S per win/draw/loss, no barra); chip media lega trasparente; gate prima giornata (round '1' → notice; altrimenti vista).
- `compare`: test media lega gialli presente (leagueKey 'cards'); rossi/parate assenti; gate prima giornata.
- shared/asset: test/mapping `COMPARE_RED_CARDS_ICON` → `red_cards.png`.
- `today`: test persistenza — cambio giorno aggiorna param; init da param; ritorno mantiene il giorno.
- Gate qualità: `npm run module:verify -- <module>` per ciascun modulo toccato + `npm run verify` finale.

## 7. Rischi / note

- **today remount**: la causa esatta del rimontaggio va confermata in implementazione; l'approccio param è robusto a prescindere, ma va validato che i param sopravvivano (fallback store previsto).
- **Larghezza pill metrica** con etichette più lunghe: gestire wrap/scala font.
- **1X2 badge**: assicurarsi che `getStatForMatch` in 1X2 fornisca il punteggio atteso e `getCardTone` il tono corretto (già usati oggi).
- **i18n non-it**: wording proposto indicativo, da rifinire.

## 8. Ordine di lavoro suggerito

1. Asset icona rossi (§4.4) — sblocca analysis + compare.
2. Trasparenze (§4.1, §4.2 chip) — a basso rischio.
3. Relabel metriche + i18n (§4.1, §5.1).
4. Leggibilità spunti + card arbitro (§4.1).
5. Media lega gialli compare (§4.3).
6. Grafica 1X2 + badge i18n (§4.2, §5.2).
7. Gate prima giornata (§4.5, §5.3).
8. Fix persistenza today (§4.6).
9. Test + verify per modulo.
