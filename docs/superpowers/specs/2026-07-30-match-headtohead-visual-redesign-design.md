# Testa a testa — ridisegno visivo delle sei card

Data: 2026-07-30
Modulo: `src/modules/match/upcoming/headtohead`
Contratto precedente: [2026-07-28-match-headtohead-design.md](2026-07-28-match-headtohead-design.md)
Stato: approvato dall'utente ("Questo è lo stile winalyze! Procediamo così!")

Questo documento **non cambia nessun calcolo**. Il motore delle costanti, la baseline, la
continuità rose, il timing dei gol e le medie restano esattamente come sono: 318 test verdi
li descrivono e nessuno di quei test deve cambiare per un motivo diverso da un rename di
label i18n. Cambia solo cosa arriva a schermo e come.

---

## 1. Il problema

La tab funziona ed è sbagliata. L'utente, che è anche l'autore dell'idea, ha guardato il
risultato e ha scritto: _"seconda card delle costanti, onestamente non capisco niente nemmeno
io che l'ho ideata, figurati un utente nuovo"_. Sei rilievi:

1. nessuna immagine, nemmeno un logo
2. ogni card, chip e badge deve avere sfondo trasparente
3. card 1 troppo statica, non somiglia alle altre tab "molto colorate e vive"
4. card 2 incomprensibile e da rifare interamente
5. card 3 piatta e incomprensibile: _"cosa significano i due numeri, quello bianco e quello
   affianco grigio?"_
6. card 4 carina ma piatta; il grafico a minuti piace, unica modifica i gol dentro le barre
7. card 5 "MOLTO ma MOLTO piatta. un semplice testo?"
8. card 6 piatta, senza loghi, senza colore; la percentuale non si capisce; modellarla su
   `src/modules/team/matches`

### La diagnosi

I punti 4 e 5 hanno **una sola causa**, non due. Sia `ConstantCard` sia `AveragesSection`
mostrano due numeri accostati senza dire quale sia quale, e in entrambi i casi **il numero
che conta non è scritto da nessuna parte**.

`Real segna 2+ · 6/6 · 100% · forma attuale 80%` sta provando a dire: _nelle sei sfide il
Real ha sempre segnato almeno due gol; ma il Real in casa segna due gol l'80% delle volte
comunque; quindi è una costante di questa sfida, ma solo venti punti sopra la sua normalità._
Il motore esiste per impedire all'utente di esaltarsi per un numero che è solo la normalità
delle due squadre. Il valore blu è "cosa succede in questa sfida", il grigio è "cosa
succederebbe comunque", e **l'unica cosa che conta è la distanza fra i due**. Quella distanza
è già calcolata (`EvaluatedCandidate.delta`) e non veniva renderizzata.

Da qui il principio che governa tutto il ridisegno:

> **La card deve dire la frase, non far assemblare la frase all'utente.**

---

## 2. Decisioni approvate

| #   | Decisione                                                                                                                                                                | Motivo                                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | I contenitori delle card perdono ogni riempimento: solo bordo hairline `theme.colors.border`. Chip e badge piccoli tengono una tinta al 18% del proprio colore semantico | Richiesta esplicita dell'utente, e coerente con la convenzione `league-surface-polish` già in uso. Il 18% è esattamente quello che fa `MatchItem` via `withAlpha(accentColor, 0.18)` |
| D2  | Sezione costanti ibrida: la costante con lo scarto più grande prende il trattamento completo, le altre tre diventano righe compatte divergenti                           | _"Il modo in cui un giornale mette l'apertura e i richiami."_ Una gerarchia dice all'utente cosa guardare per primo                                                                  |
| D3  | Intestazione: i due loghi grandi che si guardano, e in mezzo una barra proporzionale a tre segmenti — verde vittorie casa, grigio pari, rosso vittorie fuori             | Si vede se la sfida è squilibrata prima di leggere una cifra                                                                                                                         |
| D4  | Risultati ripetuti: pillole grandi con il punteggio, un badge conteggio e le date sotto                                                                                  | Tre righe di testo non comunicano "questo risultato è uscito tre volte"                                                                                                              |
| D5  | La barra delle costanti mostra **solo il sorpasso**: traccia 0–100%, tacca bianca sulla normalità, riempimento colorato limitato al tratto fra normalità e valore reale  | Due barre in gara costringono a fare la sottrazione a occhio. Una sola barra la mostra già fatta                                                                                     |

---

## 3. Regole globali

Valgono per ogni componente toccato da questo lavoro.

**Superfici.** Nessun `backgroundColor` sui contenitori: `theme.colors.transparent` +
`borderWidth: 1` + `borderColor: theme.colors.border`. Vietato `surfaceElevated` come
riempimento di card (è la ragione per cui la tab sembra "spenta" oggi).

**Tinte.** Un nuovo `utils/color.ts` locale al modulo con `withAlpha(color, alpha)`, copia
verbatim di [src/modules/team/matches/utils/color.ts](../../../src/modules/team/matches/utils/color.ts).
Non si importa quello di `team/matches`: `no-restricted-imports` vieta gli internals di un
altro modulo, e non esiste una versione in `shared` (`withAlpha` è già duplicata cinque volte
in `src/app-lib/**`). La copia gestisce sia `#RRGGBB` sia `rgba()`, il che è necessario perché
`textMuted` e `textSecondary` del tema sono stringhe `rgba()`.

**Palette semantica.** Un solo mapping in tutto il modulo:

```
esito favorevole alla squadra di casa  → theme.colors.success   (#22C55E)
esito favorevole alla squadra ospite   → theme.colors.danger    (#EF4444)
pareggio / neutro                      → theme.colors.textMuted
scarto positivo (sopra la norma)       → theme.colors.accent    (#18C36B)
scarto negativo (sotto la norma)       → theme.colors.danger
dato descrittivo, non valutativo       → theme.colors.info      (#60A5FA)
```

Il verde `accent` e il verde `success` sono due colori diversi e restano separati: `success`
dice "ha vinto", `accent` dice "più del solito".

**Le tre regole di lint che governano questo lavoro** sono attive a livello di repo
([.eslintrc.cjs:70-72](../../../.eslintrc.cjs)), non per override di modulo, e sono spente
solo dentro `__tests__`:

- `react-native/no-color-literals: error` — zero letterali colore, tutto dai token
- `react-native/no-inline-styles: error` — flagga gli oggetti stile con valori **letterali**;
  `style={[styles.fill, { width: computed }]}` resta lecito ed è già il pattern del modulo
  ([ConstantCard.tsx:74](../../../src/modules/match/upcoming/headtohead/components/ConstantCard.tsx))
- `react-native/no-unused-styles: error` — una entry di `StyleSheet` mai usata è un errore. È
  l'unico caso in cui il lint intercetta da solo la classe di bug che ha dominato la review
  finale, "valore calcolato e mai renderizzato": se un implementatore prepara lo stile di un
  elemento e poi dimentica di renderizzarlo, qui il lint lo ferma.

**Icone.** Solo asset esistenti in [src/shared/assets/images.ts](../../../src/shared/assets/images.ts).
Nessun asset nuovo. Mappatura fissa:

| Contesto                      | Asset                                 |
| ----------------------------- | ------------------------------------- |
| gol, over, gol/gol, marcatori | `GOAL_ICON`                           |
| corner                        | `COMPARE_CORNERS_ICON`                |
| cartellini gialli             | `COMPARE_YELLOW_CARDS_ICON`           |
| espulsione                    | `COMPARE_RED_CARDS_ICON`              |
| falli                         | `COMPARE_FOULS_ICON`                  |
| tiri in porta                 | `COMPARE_SHOTS_ON_TARGET_ICON`        |
| possesso                      | `COMPARE_BALL_POSSESSION_ICON`        |
| campo della sfida             | `HOME_ICON_WHITE` / `AWAY_ICON_WHITE` |

Se un predicato o una metrica non ha corrispondenza, **non si mette icona**: uno spazio vuoto
è meglio di un'icona sbagliata. Il fallback deve essere `null`, non un'icona generica.

**Loghi.** Nessuna query nuova.
[PreMatchHeadToHeadScreen.tsx:26](../../../src/modules/match/upcoming/headtohead/screens/PreMatchHeadToHeadScreen.tsx)
riceve già `homeTeam: { name: string; logo: string }` e `awayTeam: { name: string; logo: string }`
e alle views passa **solo `name`**: i loghi arrivano e vengono buttati. Si sostituisce la
coppia `homeTeamName` / `awayTeamName` con:

```ts
export type H2HTeamIdentity = { name: string; logo: string | null };
export type HeadToHeadViewProps = {
  model: HeadToHeadModel;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};
```

Rendering con `expo-image` esattamente come `MatchItem`: `contentFit="contain"`,
`cachePolicy="memory-disk"`. Fallback quando `logo` è nullo o stringa vuota: quadrato
`withAlpha(theme.colors.white, 0.08)` con la prima lettera del nome in maiuscolo — stesso
pattern di `MatchItem.logoFallback`, che usa `theme.colors.border` come fondo.

**Accessibilità.** Ogni elemento interattivo nuovo o toccato prende `accessibilityRole`,
`accessibilityLabel` e, se è un toggle, `accessibilityState`. Ogni cluster di numeri senza
testo adiacente (le righe divergenti, le righe medie, le barre) prende un
`accessibilityLabel` che legge la frase per intero. Oggi il modulo non ha una singola prop di
accessibilità: il ridisegno riscrive comunque questi componenti, quindi è il momento di
metterle e non un lavoro a parte.

**Numeri a schermo.** Ogni numero passa da `Math.round` o `toFixed`. Le percentuali sono
interi. Gli scarti hanno sempre il segno esplicito, `+` compreso.

---

## 4. Card 1 — intestazione

**Componente:** `components/H2HHeaderCard.tsx` (riscritto)
**Dati:** `H2HSummary` — nessun campo nuovo

Oggi: `backgroundColor: surfaceElevated`, il bilancio come stringa `3-2-1` che non dice chi è
chi, i pallini con fondo pieno saturo, tre righe di testo grigio centrato, due bottoni.

Diventa, dall'alto:

1. **Riga confronto.** Logo casa 40×40 a sinistra col nome accanto; logo ospite 40×40 a destra
   col nome accanto; al centro tre numeri con l'etichetta sotto — `3 vittorie` in `success`,
   `2 pari` in `textMuted`, `1 vittorie` in `danger`. Sostituisce `3-2-1`.
2. **Barra bilancio.** Una `View` alta 8, `borderRadius` 4, `overflow: 'hidden'`, tre figli con
   `flex` pari a `homeWins` / `draws` / `awayWins` e i tre colori della palette. Se un conteggio
   è 0 il segmento non viene reso (`flex: 0` lascia artefatti di bordo arrotondato).
3. **Pallini.** Restano, 24×24, `borderRadius` pill, fondo `withAlpha(colore, 0.18)` e lettera
   nel colore pieno. Le lettere passano da `W`/`D`/`L` a **`V`/`P`/`S`**: sono etichette i18n
   nuove (`header.dot.win` / `draw` / `loss`), non lettere hardcoded, perché `ResultDot` resta
   `'W' | 'D' | 'L'` nel dominio. `V`/`P`/`S` non è una scelta di questo documento: è la
   convenzione già in uso nell'app, sia nel bundle
   ([team/matches/i18n/it.json:10-14](../../../src/modules/team/matches/i18n/it.json)) sia nel
   fallback (`getResultLetterFallback` in
   [team/matches/utils/result.ts:37](../../../src/modules/team/matches/utils/result.ts)).
4. **Chip meta.** `6 sfide · 3 stagioni` in tinta `info`; `Rose ancora attuali 62%` in tinta
   `accent`; le strisce aperte una chip ciascuna in tinta neutra. Sostituiscono tre righe di
   testo grigio. La chip continuità si mostra solo se `continuityIndex !== null`.
5. **Filtro campo.** Due pulsanti a bordo, non riempiti: attivo = `borderColor` e `color`
   `accent`, inattivo = `border` e `textMuted`. L'etichetta `header.venueThis` passa da
   `"Solo qui"` a **`"Solo in casa {{team}}"`** con `team` = nome squadra di casa: "qui" non
   dice niente, e il nome della squadra è l'unico dato di sede che il modello possiede
   (`H2HMeeting` non ha campo stadio, quindi il nome dello stadio non si può promettere).

`testID` conservati: `headtohead.header`, `headtohead.header.dot.{index}`,
`headtohead.header.continuity`, `headtohead.header.streaks`,
`headtohead.header.streak.{kind}`, `headtohead.header.venue.all`,
`headtohead.header.venue.this`. Nuovi: `headtohead.header.balanceBar`,
`headtohead.header.logo.home`, `headtohead.header.logo.away`.

---

## 5. Card 2 — cosa si ripete

**Componenti:** `ConstantsSection.tsx` (riscritto), `ConstantCard.tsx` → diventa
`ConstantHeroCard.tsx`, più `ConstantDeltaRow.tsx` (nuovo)
**Dati:** `ConstantsResult` — nessun campo nuovo, `delta` e `label` già presenti e finora
parzialmente ignorati

### Il titolo spiega il meccanismo

Sotto `constants.title` va una riga di spiegazione nuova, `constants.explainer`:

> "Quanto spesso succede in questa sfida, contro quanto succede di solito alle due squadre.
> Conta la differenza."

Senza questa frase la card resta incomprensibile per quanto bella sia: è la risposta diretta
al _"non capisco niente nemmeno io che l'ho ideata"_.

### L'apertura: `ConstantHeroCard`

Prende `result.constants[0]` — già ordinato per scarto assoluto decrescente dal motore, quindi
la scelta dell'apertura **non è una decisione della vista**, è già nei dati. Contenuto:

1. Riga icona + titolo predicato + badge affidabilità (`clearSignal` → tinta `accent`,
   `unconfirmed` → tinta `warning`). Il badge si rende **sempre** che `candidate.label` non sia
   nullo, non solo quando la baseline manca — quello era il bug D1 già chiuso in `0d9c566` e
   qui va preservato.
2. Una frase in chiaro: `constants.heroSentence` = `"Si è verificato in {{hits}} sfide su {{sample}}"`.
   Sostituisce la frazione `6/6` messa in un angolo.
3. **La barra del sorpasso.** Traccia larga tutta la card, alta 10, `borderRadius` 5, fondo
   `withAlpha(theme.colors.white, 0.08)`. Sopra:
   - una tacca verticale larga 2 in `theme.colors.white`, che sporge 4 sopra e 4 sotto, a
     `left: baselineRate * 100%`;
   - un riempimento che copre **solo** l'intervallo tra `baselineRate` e `weightedRate`: se
     `delta > 0` parte dalla tacca e va a destra in `accent`; se `delta < 0` finisce alla tacca
     e va a sinistra in `danger`.
   - Sotto la barra tre etichette: `0%`, `{{value}}% di solito` centrato sulla tacca, `100%`.
4. Due numeri grandi con l'etichetta sotto, che è il punto di tutto il ridisegno:
   - `83%` / `constants.inThisFixture` = `"in questa sfida"`
   - `+28` / `constants.pointsOverNorm` = `"punti sopra la norma"` (e
     `constants.pointsUnderNorm` = `"punti sotto la norma"` quando `delta < 0`)

   Lo scarto è in **punti percentuali**, cioè `Math.round(delta * 100)` con segno esplicito.
   "Punti" e non "%" perché la differenza fra due percentuali non è una percentuale.

Se `baselineRate === null` la barra del sorpasso non è disegnabile: si rende la sola barra del
tasso pesato senza tacca, si omettono i numeri dello scarto e si mostra
`constants.baselineUnavailable` = `"Forma recente non disponibile per il confronto"`. Un
candidato ammesso ha sempre una baseline, ma il tipo la ammette nulla e il componente non deve
esplodere se un giorno cambia il criterio di ammissione.

### I richiami: `ConstantDeltaRow`

`result.constants.slice(1)` — al massimo tre, il cap è `THRESHOLDS.displayCap = 4`. Una riga
ciascuno, in un contenitore condiviso con divisori hairline:

```
[icona]  Over 2.5  5/6          ─┼──▓▓▓        +22
```

- icona 17, o niente
- etichetta predicato + frazione `hits/sample` in `textMuted`
- una mini barra divergente larga 90: due metà con un asse verticale da 1px in
  `withAlpha(white, 0.28)` al centro; scarto positivo riempie la metà destra da sinistra in
  `accent`, negativo riempie la metà sinistra da destra in `danger`. La larghezza è
  `min(1, |delta| / 0.5) * 100%` della semi-barra — 0.5 come fondo scala perché uno scarto di
  50 punti percentuali è già enorme e oltre non serve risoluzione.
- lo scarto in punti, con segno, colorato

Il denominatore `constants.denominator` resta dov'è, come testo `textMuted` in fondo.

### Il caso "hai appena filtrato"

Con `onlyUpcomingVenue` attivo il campione tipicamente scende sotto `minMeetings` e la sezione
si sopprime: oggi la nota dice _"Servono almeno 4 sfide"_, che confonde "non c'è storia" con
"hai appena filtrato". `ConstantsSection` riceve una prop `filtered: boolean` e sceglie fra:

- `constants.sampleTooSmall` (invariata) quando `filtered === false`
- `constants.sampleTooSmallFiltered` = `"Solo {{count}} sfide in casa {{team}}: troppo poche per cercare andamenti. Torna a Tutte per vederli."` quando `filtered === true`

`testID` conservati: `headtohead.constants`, `headtohead.constants.none`,
`headtohead.constants.denominator`, `headtohead.constant.{predicateId}`,
`headtohead.constant.label.{predicateId}`. `headtohead.constant.baseline.{predicateId}` resta e
identifica la tacca. Nuovi: `headtohead.constants.explainer`, `headtohead.constant.hero`,
`headtohead.constant.delta.{predicateId}`, `headtohead.constants.sampleNote.filtered`.

---

## 6. Card 3 — medie a confronto

**Componente:** `AveragesSection.tsx` (riscritto)
**Dati:** `AverageComputation[]` — nessun campo nuovo, `unit` e `decimals` già presenti

Stessa malattia, stessa cura, più una riga di intestazione che **nomina le colonne**. È la
risposta letterale a _"cosa significano i due numeri, quello bianco e quello affianco grigio?"_:

```
                          in questa sfida   di solito   differenza
[icona] Gol totali              3.20            2.40    ──▓▓  +0.80
```

- intestazione colonne in `textMuted` a 10, `averages.colValue` / `averages.colBaseline` /
  `averages.colDelta`
- il valore in `textPrimary` a 15; la baseline in `textMuted` a 12; nessuno dei due cambia
  formattazione — `formatAverage` esiste già in `HeadToHeadView.tsx:33` e va spostato in
  `utils/format.ts` per essere condiviso, non duplicato
- la differenza è `value - baseline`, formattata **secondo la stessa unit della metrica**:
  `count` → `toFixed(decimals)` con segno; `percent` → punti percentuali interi con segno. Una
  metrica `percent` come `over_2_5_rate` deve leggere `+22` e mai `+0.22`.
- mini barra divergente identica a quella dei richiami, fondo scala `|delta| / max(|delta|)`
  fra le righe visibili — qui la scala è relativa perché le metriche hanno unità diverse e non
  esiste un fondo scala assoluto sensato
- se `baseline === null` la riga mostra il solo valore, niente colonna baseline, niente barra,
  e un `—` nella colonna differenza

Una `View` con bordo hairline avvolge le righe, che restano divise da `borderBottomWidth: 1`
tranne l'ultima.

`testID` conservati: `headtohead.averages`, `headtohead.average.{id}`,
`headtohead.averages.sampleNote`. Nuovi: `headtohead.averages.header`,
`headtohead.average.delta.{id}`.

---

## 7. Card 4 — quando si sblocca

**Componenti:** `GoalTimingCard.tsx` (riscritto), `MinuteRing.tsx` (nuovo)
**Dati:** `GoalTimingSummary` — nessun campo nuovo. `GoalTimingBand.goals` **esiste già**
(goalTiming.ts:13), quindi la modifica chiesta dall'utente non richiede alcun calcolo nuovo.

1. **L'anello.** `MinuteRing` locale al modulo: `react-native-svg`, un `Circle` di traccia in
   `withAlpha(white, 0.08)` e un `Circle` di progresso in `info` con `strokeDasharray` pari a
   `firstGoalMinute / 90`, al centro il minuto e sotto `timing.firstGoal`. Un minuto su
   novanta è naturalmente una frazione di cerchio: è il posto giusto per un anello.

   **Non si sposta `ExpectedRing` di `compare` in `shared`.** È usato in 15 punti su 2 file di
   una tab in produzione, ha un'API molto più larga di quanto serva qui (segments,
   valueFormatter, animazioni, caption, labelPosition) e spostarlo introduce rischio di
   regressione in un modulo che questo lavoro non deve toccare. La duplicazione è consapevole
   e va registrata come debito.

2. **Chi sblocca.** Barra a due segmenti alta 22 con i numeri **dentro**: `flex` pari a
   `openedByHome` / `openedByAway`, tinte `success` e `danger` al 18%, testo nel colore pieno.
   Sostituisce la tile `4/6`.

3. **Gol per tempo.** Barra gemella, `firstHalfGoals` / `secondHalfGoals`, due intensità di
   `info` (18% e 35%). Sostituisce la riga `timing.halves`, che resta come `accessibilityLabel`
   della barra così il dato non si perde per chi usa uno screen reader.

4. **0-0 all'intervallo.** Diventa una chip in tinta neutra: `"0-0 all'intervallo {{count}}/{{sample}}"`.
   Non spariva ma era una tile: perde importanza rispetto alle due barre, che è corretto.

5. **Il grafico a fasce.** Resta. Le uniche modifiche:
   - **i gol dentro ogni barra verticale**, in alto, `band.goals`, omesso se 0
   - l'opacità del riempimento sale col valore: `0.25 + 0.55 * (band.share / maxShare)` in
     `info`. La barra col picco diventa quasi opaca e si riconosce senza contare. Il testo
     dentro la barra più intensa passa a `theme.colors.background` per contrasto.
   - altezza minima 2 conservata, così una fascia a zero gol resta visibile come traccia

`timing.coverage` resta invariata in fondo. `testID` conservati: `headtohead.timing`,
`headtohead.timing.halves`, `headtohead.timing.band.{from}`, `headtohead.timing.coverage`.
Nuovi: `headtohead.timing.ring`, `headtohead.timing.opener`, `headtohead.timing.goalless`,
`headtohead.timing.band.count.{from}`.

---

## 8. Card 5 — risultati ripetuti

**Componente:** `RepeatedScorelinesCard.tsx` (nuovo — oggi il blocco è inline in
`ClassicHeadToHeadView.tsx:44-56`)
**Dati:** `RepeatedScoreline` **va estesa** — è l'unica modifica a un util di calcolo in tutto
questo documento.

Il mockup approvato mostra le date sotto ogni pillola e `RepeatedScoreline` oggi porta solo
`{ scoreline, count }`. Si aggiunge:

```ts
export type RepeatedScoreline = {
  scoreline: string;
  count: number;
  /** Date ISO delle sfide finite con questo punteggio, dalla più recente. */
  dates: string[];
};
```

In `computeSummary` la `Map<string, number>` diventa `Map<string, string[]>` che accumula
`meeting.date`; `oriented` è già ordinato per data decrescente, quindi le date arrivano già
nell'ordine giusto e `count` diventa `dates.length`. Il comparatore di ordinamento non cambia.
I test esistenti su `repeatedScorelines` vanno estesi per pinnare le date e il loro ordine,
non riscritti.

Rendering: fino a tre pillole affiancate (`flex: 1` ciascuna), bordo hairline, punteggio a 24
centrato, il conteggio come chip in tinta neutra (`scorelines.times` = `"{{count}} volte"`), le
date sotto a 10 in `textMuted` formattate `mmm yyyy`. La pillola con il conteggio più alto
prende `borderColor: withAlpha(theme.colors.accent, 0.35)` e il punteggio in `accent`. Oltre
tre risultati ripetuti si mostrano i primi tre: la quarta pillola sarebbe illeggibile su un
telefono e il dato è già ordinato per frequenza.

`testID`: `headtohead.scorelines` conservato, `headtohead.scoreline.{scoreline}` nuovo.

---

## 9. Card 6 — le sfide

**Componente:** `MeetingRow.tsx` (riscritto sul modello di
[MatchItem.tsx](../../../src/modules/team/matches/components/MatchItem.tsx))
**Dati:** `OrientedMeeting` — nessun campo nuovo

Struttura, ripresa da `MatchItem` uno a uno:

1. `TouchableRipple` → `router.push(`/match/${meeting.fixtureId}`)`, come fa `MatchItem`. Le
   sfide passate sono partite concluse e la scheda partita esiste: la riga deve essere
   navigabile.
2. **Bordo esito** a sinistra: `position: 'absolute'`, `width: 3`, `borderRadius: 3`,
   `top: 0`, `bottom: 0`, colore dalla palette secondo l'esito **dal punto di vista della
   squadra di casa della partita in arrivo** — è l'orientamento che tutto il modulo usa già.
3. **Riga meta:** data `dd mmm yyyy` in `textPrimary` a 12, poi
   `{{league}} · {{season}}` in `textMuted` a 10, poi a destra la chip esito 22×22 con
   `V`/`P`/`S` e tinta al 18%. `leagueName` e `seasonName` sono entrambi nullable: se manca la
   lega si mostra la sola stagione, se mancano entrambe la meta si riduce alla data. **Non si
   mostra la giornata**: `H2HMeeting` non ha campo `round` e inventarlo richiederebbe una
   query nuova.
4. **Riga principale:** logo casa 24, nome, **punteggio al centro** a 17 colorato dall'esito,
   nome, logo ospite 24. I nomi e i loghi sono nell'ordine in cui le squadre giocarono
   **quella** partita, non nell'ordine della partita in arrivo: è così che l'utente vede a
   colpo d'occhio chi giocava in casa, ed è l'informazione che il campo
   `playedAtUpcomingVenue` già porta.
   Per la famiglia `statistics` il punteggio centrale resta il risultato in gol, e sotto va una
   riga di tre coppie con le icone: corner, tiri in porta, cartellini. Oggi la vista statistica
   mostra `9-4 5-3 · 6` senza una sola etichetta.
5. **La percentuale spiegata.** Era `74%` senza contesto. Diventa una frase:
   `meetings.continuity` = `"Di quelle rose sono ancora in squadra il {{value}}% dei giocatori"`,
   a 10 in `textMuted`. È la continuità della rosa, il peso che il motore dà a quella sfida: le
   sfide con rose molto cambiate contano meno. La chiave `meetings.relevance` = `"rilevanza"`,
   oggi inutilizzata nel bundle, viene rimossa.

`testID` conservati: `headtohead.meeting.{fixtureId}`,
`headtohead.meeting.relevance.{fixtureId}`. Nuovi: `headtohead.meeting.result.{fixtureId}`,
`headtohead.meeting.logo.home.{fixtureId}`, `headtohead.meeting.logo.away.{fixtureId}`.

---

## 9-bis. Lo stato "prima sfida"

**Componente:** `FirstMeetingState.tsx`

L'utente non l'ha citato perché per vederlo serve una partita fra due squadre che non si sono
mai incontrate — il 23% dei casi secondo la misura nel contratto precedente. Ha però
**esattamente lo stesso difetto** delle card 2 e 3: due righe che accostano il nome di una
squadra e un numero (`Inter · 2.10`) senza dire cosa sia quel numero. Ed è lo stato in cui il
prop plumbing dei loghi passa comunque, perché lo screen cambia firma.

Interventi minimi, coerenti col resto:

- prende `homeTeam` / `awayTeam` come tutti gli altri e mostra i due loghi accanto ai nomi
- una riga di intestazione colonna sopra le due righe: `empty.firstMeeting.column` =
  `"gol fatti in media nelle ultime partite"`, così il `2.10` ha un nome

Nient'altro: non è la card che l'utente ha chiesto di rifare, e allargare qui il perimetro
significherebbe ridisegnare uno stato che nessuno ha visto.

---

## 10. Riepilogo delle modifiche non puramente visive

Sono tre, tutte piccole, tutte necessarie a quello che l'utente ha approvato:

| Modifica                                      | File                                | Perché                                                                                                                          |
| --------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `logo` propagato dallo screen alle views      | `screens/`, `views/`, `components/` | I loghi arrivano già e vengono scartati al confine della vista                                                                  |
| `RepeatedScoreline.dates`                     | `utils/summary.ts`                  | Le date sotto le pillole sono nel mockup approvato e non esistono nel tipo                                                      |
| `formatAverage` spostata in `utils/format.ts` | `views/HeadToHeadView.tsx`          | Serve anche alla colonna differenza; duplicarla è come le due copie di "media delle parti disponibili" già segnalate nel ledger |

Tutto il resto è rendering.

---

## 11. Fuori scope, con il motivo

| Cosa                                                         | Perché no                                                                                                                                           |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Promuovere `ExpectedRing` in `shared`                        | 15 usi su una tab in produzione, API molto più larga del necessario, rischio di regressione fuori dal perimetro di questo lavoro. Debito registrato |
| Un `withAlpha` condiviso in `src/shared/`                    | Sarebbe la cosa giusta ma tocca `src/app-lib/**` (cinque copie) e `team/matches`. Refactor a sé stante                                              |
| Loghi nelle pillole dei risultati ripetuti                   | Sono sempre le stesse due squadre: il logo non aggiunge informazione e ruba spazio al punteggio                                                     |
| Giornata di campionato nella lista sfide                     | Nessun campo `round` nel modello; servirebbe una colonna in più nella query                                                                         |
| Nome dello stadio nel filtro campo                           | Nessun campo sede nel modello                                                                                                                       |
| Telemetria (`useMatchPerfOpen`)                              | Follow-up aperto già registrato, indipendente dall'aspetto                                                                                          |
| Rendering progressivo al posto dello spinner a schermo pieno | Follow-up aperto già registrato: è un lavoro sull'orchestrazione, non sulla grafica                                                                 |
| `showClassicFallbackNotice` nella vista statistica           | Follow-up aperto già registrato                                                                                                                     |

---

## 12. Casi limite

| Caso                                                                           | Comportamento richiesto                                            |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `logo` nullo o stringa vuota                                                   | Quadrato di fallback con l'iniziale, mai un'immagine rotta         |
| `homeWins`, `draws` o `awayWins` a 0                                           | Il segmento corrispondente non viene reso                          |
| Tutti e tre a 0 (impossibile con `meetings.length > 0`, ma il tipo lo ammette) | La barra bilancio non viene resa                                   |
| `baselineRate === null` sull'apertura                                          | Barra semplice senza tacca, nessun numero di scarto, nota dedicata |
| `delta === null` in una riga divergente                                        | Riga senza barra e senza scarto, solo etichetta e frazione         |
| `baseline === null` in una riga media                                          | Solo valore, `—` nella colonna differenza                          |
| `band.goals === 0`                                                             | Barra alla altezza minima 2, numero omesso                         |
| `firstGoalMinute === null`                                                     | Anello vuoto con `—` al centro                                     |
| `covered === 0`                                                                | La card 4 non si rende, come già oggi                              |
| Un solo risultato ripetuto                                                     | Una pillola sola a larghezza piena                                 |
| Filtro "solo in casa" che azzera il campione                                   | Nota dedicata `sampleTooSmallFiltered`, non quella generica        |
| `leagueName` e `seasonName` entrambi nulli                                     | La meta si riduce alla data                                        |

---

## 13. Verifica

Un `npm run verify` completo, non il solo `module:verify`: il ledger registra che
`module:typecheck` **esclude `**tests**/**`\*\* e che per tredici task di fila i type error nei
test sono passati inosservati.

Per ogni componente riscritto i test esistenti restano il punto di partenza e vanno estesi,
non sostituiti. In particolare devono restare verdi senza modifiche i test di
`constantsEngine`, `baseline`, `continuity`, `predicates`, `goalTiming`, `averages` e
`orient`: se uno di questi si rompe, il ridisegno ha toccato un calcolo e va fermato.

Copertura nuova richiesta:

- la barra bilancio con un conteggio a zero
- il fallback logo su `null` e su stringa vuota, in intestazione e in riga sfida
- il riempimento del sorpasso in entrambe le direzioni, e che la tacca stia a `baselineRate`
- lo scarto reso in punti percentuali e mai come frazione, su una metrica `percent` e su una
  `count`
- il conteggio gol dentro la barra, e la sua omissione a zero
- le date sotto le pillole, presenti e nell'ordine dal più recente
- la navigazione della riga sfida verso `/match/{fixtureId}`
- la nota `sampleTooSmallFiltered` scelta al posto di quella generica quando il filtro è attivo
- un test che rompe se un componente reintroduce un `backgroundColor` di riempimento su un
  contenitore di card

Quest'ultimo è il pin più importante del documento: la regola D1 è la richiesta più esplicita
dell'utente ed è quella che si perde più facilmente al primo componente aggiunto in futuro.
