# APP-02 — ritocchi autorizzati e verifica nativa

Aggiornamento del 24 ottobre 2026. Queste richieste successive dell'utente prevalgono sui soli dettagli corrispondenti della specifica iniziale.

## Modifiche

- Rimossi i fondi bianchi aggiunti dall'interfaccia dietro i loghi in LeagueList e LeagueCard. Asset ufficiali, URL e loro eventuali rettangoli incorporati invariati.
- Nelle sole card preferite A2, rimosso il paese visibile. Nome centrato verticalmente fra hairline e fondo card; paese mantenuto nei dati e nell'etichetta accessibile. Invariati gradienti approvati, facet, bordo, glow e geometria logo. Il nuovo allineamento del testo e intenzionalmente diverso dal kit, su richiesta.
- Dopo il riscontro nativo di scarso contrasto del logo Premier nell'elenco, provato un alone perla/lilla sui loghi scuri. L'utente ha poi richiesto lo stesso trattamento per tutti: nessuna selezione per ID nella versione finale.
- Alone uniforme dietro ogni logo disponibile della lista in modalita scura; in modalita chiara il fondo gia chiaro resta senza alone. SVG statico 64 dp, centrato nello slot esistente da 46 dp; sfumatura radiale fino alla trasparenza, senza bordo o fondo pieno. Nessuna tinta, filtro o gloss sul logo. Nessuna animazione o dipendenza nuova. Il carosello mantiene il proprio renderer A2.
- Cache immagini Home centralizzata: Android `memory` (workaround gia verificato sul Samsung), iOS `memory-disk`. Limiti offline/cold-start ancora da verificare.

## Ispezione

Screenshot nativi della Home reale sul Samsung SM-A105FN / Android 11 / Expo Go 57.0.9. L'alone rende distinguibile il leone Premier e la scritta scura Eredivisie; La Liga, Serie A e i marchi con rettangolo incorporato ricevono ora lo stesso supporto. Nessuna prova HTML sostitutiva. Scrolling reale verificato sulle righe acquisite; nessuna certificazione FPS o accessibilita.

Evidenze in `C:/Users/rikip/Documents/Codex/2026-10-24/app02-premium-a2/`:

- `halo-before.png`: Premier senza supporto, contrasto insufficiente.
- `halo-all-final.png`: trattamento uniforme sulla Home autenticata, senza banner di refresh.
- `halo-scroll.png`: elenco durante il collaudo di scrolling, inclusi Eredivisie e Liga Portugal.
- `home-no-plate-current.png`: titolo preferito centrato e senza paese visibile.
- `home-favorites-restored.png` e `home-favorites-test-state.json`: ripristino dei sette preferiti temporanei del collaudo precedente. Nessun preferito modificato durante il collaudo dell'alone.

## Valutazione visiva circoscritta all'elenco

Punteggi soggettivi diagnostici su scala 0–10, riferiti agli screenshot osservati; non misure WCAG o certificazione del prodotto. La debolezza dominante prima del ritocco era la leggibilita dei marchi scuri. Nessun intervento strutturale necessario per questo problema; il ritocco cosmetico introduce un fondo luminoso diffuso e uniforme.

| Dimensione                            | Prima | Dopo |
| ------------------------------------- | ----: | ---: |
| Concetto                              |     7 |    7 |
| Distintivita                          |     7 |    7 |
| Composizione                          |     7 |    7 |
| Tipografia                            |     7 |    7 |
| Colore e contrasto visivo             |     5 |    7 |
| Ritmo e spaziatura                    |     7 |    7 |
| Cura del dettaglio                    |     6 |    7 |
| Coerenza                              |     7 |    7 |
| Adeguatezza e usabilita               |     5 |    7 |
| Assenza di aspetto sintetico/generico |     7 |    7 |
| Complessivo                           |     6 |    7 |

Il miglioramento osservato riguarda il contrasto, non autorizza una valutazione premium/release dell'intera app. L'alone e visibile anche su marchi piccoli o gia molto chiari: uniformita richiesta dall'utente, intensita uguale per tutti. La risoluzione degli asset e l'occupazione del loro canvas restano quelle originali.

## Verifiche e residui

`npm run module:verify -- homepage-home`: PASS (lint, typecheck modulare, 26 suite / 110 test / 2 snapshot). Suite mirata LeagueList: PASS, inclusi originale non tinto, alone per tutti i loghi disponibili, fallback senza alone e assenza in light. `npm run typecheck` generale: FAIL con le stesse 15 diagnostiche del baseline, confronto esatto in `halo-typecheck-comparison.json`. `git diff --check`: PASS. Log: `halo-module-verify.log`, `halo-focused-test.log`, `halo-typecheck.log`. Il resoconto principale conserva i limiti generali della prima integrazione.

iOS e verifica nativa light del nuovo trattamento PENDING. Il test React verifica l'assenza dell'alone in light, ma non ne certifica la resa nativa. La destinazione nativa della lega resta BLOCKED dopo la schermata bianca osservata nel collaudo precedente. Nessuna pubblicazione o modifica remota eseguita.

File coinvolti nei ritocchi: `components/LeagueList.tsx`, `components/LeagueCard.tsx`, `components/LeagueCardA2.tsx`, `lib/leagueLogo.ts`, le relative tre suite di test e questi due documenti. Registri `a2ApprovedPalettes.json` e `a2VisualTokens.json` invariati.

## 25 ottobre — spazio per il nome nell'elenco

Su richiesta dell'utente, rimossa la freccia e la sua colonna dalla riga di tutti i campionati. Lo spazio recuperato passa al testo, con un piccolo padding di separazione dalle azioni. Info ridotta da 19 a 17 dp e resa meno prominente; stella invariata. Info e preferito conservano due bersagli distinti da 48 x 48 dp, senza sovrapposizione reciproca. Altezza minima della riga, font, paesi, loghi e alone invariati. Il tap sul contenuto mantiene la route precedente.

Modificato solo `components/LeagueList.tsx` oltre a questa nota. Nessun preferito modificato durante il controllo. Evidenze prima/dopo e log delle verifiche in `C:/Users/rikip/Documents/Codex/2026-10-25/app02-list-actions/`. Screenshot della Home reale sul Samsung a 320 dp; iOS resta PENDING. Restano validi i limiti generali e il blocco di navigazione nativa documentati sopra.

Verifica del 25 ottobre: `npm run module:verify -- homepage-home` PASS (lint, typecheck modulare, 26 suite / 110 test / 2 snapshot); `git diff --check` PASS. I test esistenti confermano gli handler indipendenti di riga, info e preferito. Typecheck globale non ripetuto per questo ritocco di layout: l'ultimo esito resta FAIL con le 15 diagnostiche preesistenti documentate.
