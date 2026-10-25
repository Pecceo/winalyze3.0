# APP-02 Premium A2 — resoconto locale

Stato: implementazione locale in QA, NON approvata per release. Le modifiche grafiche successive autorizzate dall'utente sono descritte in [FOLLOWUP_VISUAL.md](FOLLOWUP_VISUAL.md).

Branch locale `codex/app02-premium-a2`, HEAD di partenza `dbc21454829a445de233eb56697923729d9611cb`.
Nessun commit creato: checkout gia modificato prima di questo task. Nessun push, PR, merge, deploy, build remota o SQL remoto.

## Preflight e conservazione

ZIP originale estratto in directory temporanea. Letti per intero README, prompt vincolante, gerarchia, mappa integrazione, QA e confronto Round 5. Eseguiti script integrita (tutti PASS) e manifest SHA256 completo. Le sette geometrie Round 5 coincidono esattamente con lo studio 30; 30 ID e 60 HEX validi, varianti A 244/85/208 corrette.

I 77 percorsi locali preesistenti (inclusi file cancellati) sono registrati in `baseline-files.json`, patch binaria e archivio `preexisting-files.zip`, con verifica hash dopo copia. Backup ed evidenze sono in:
`C:/Users/rikip/Documents/Codex/2026-10-24/app02-premium-a2/`.
Kit originale, `provvisoria/`, modifiche ricerca/preferiti/Account e cancellazioni preesistenti preservati. Integrazione iniziale: fra i percorsi gia modificati all'avvio, solo `services/schemas.ts` aveva ricevuto aggiunte. I successivi ritocchi autorizzati coinvolgono anche LeagueCard, LeagueList e le relative prove; checkpoint aggiuntivo `before-user-refinement.zip` nella directory evidenze.

## Integrazione

- Il solo `LeagueCarousel` esistente rende `LeagueCardA2`. HomeScreen, ricerca, analytics, logica preferiti e ordering non sono stati modificati. La lista completa ha ricevuto il trattamento logo descritto nel follow-up.
- Mantenuti focus nativo 0.92/1/0.92, snapInterval dinamico, key e testID esistenti, route `leagueEntryHref`.
- Il vecchio LeagueCard resta per il grid preesistente OptimizedHomeGrid e per le sue prove: non esistono due caroselli di produzione.
- Registro palette e file di geometrie sono copie esatte del kit. I 30 ID hanno sempre la coppia approvata, anche davanti a campi DB obsoleti o divergenti; una futura precedenza DB richiede autorizzazione separata. Nessuna etichetta dello studio viene usata per sostituire nomi, paesi o loghi runtime.
- I nuovi campi nullable sono accettati dagli schemi e propagati/normalizzati se presenti. La select attuale resta ESATTAMENTE legacy; non richiede colonne inesistenti. Per ID sconosciuti: coppia esplicita completa, altrimenti legacy/neutro. Nessuna card nascosta.
- Renderer Round 5: glow SVG 22 contorni, facet, scrim firmato, hairline, bordo e ombre logo conservati. Clipping disabilitato e padding riservato per l'intero glow. Non aggiunti gloss, numerini o piastre alle 30 palette.
- SafeImage conserva il boundary CDN; onLoad di sviluppo registra ID, densita, pixel sorgente e slot senza URL/token. Asset mancanti o falliti mantengono la card con fallback iniziali.
- Adattamenti di compatibilita: `StyleSheet.absoluteFill` al posto di `absoluteFillObject` rimosso in RN 0.86; stop SVG numerico `0.5` perche la stringa `.50` viene rifiutata da react-native-svg 15.15.4 e convertita erroneamente a zero. Valori visivi intenzionali invariati.
- Su autorizzazione esplicita dell utente dopo il difetto nativo rilevato a 93 dp, il SOLO carosello applica un minimo di 120 dp e ricalcola snapInterval. Il resto di useHomeTokens e Home resta invariato; massimo corrente 124 phone / 172 tablet. Fixture anche a 140/180 dp.

## Verifiche automatiche

| Controllo                                                              | Esito                                                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------- |
| Script integrita e manifest SHA256 kit                                 | PASS                                                    |
| Registri 30/30, varianti A, digest sette geometrie                     | PASS                                                    |
| `npm run module:verify -- homepage-home`                               | PASS dopo i ritocchi: 26 suite, 110 test, 2 snapshot    |
| `npm run module:lint -- homepage-home` finale                          | PASS                                                    |
| `npm run module:typecheck -- homepage-home` finale                     | PASS                                                    |
| Jest finale 4 suite A2/getLeagues                                      | PASS: 21 test                                           |
| Jest palette dopo aggiunta digest registro e ID sconosciuto `toString` | PASS: 7 test                                            |
| `npm run typecheck` completo                                           | FAIL preesistente: 15 diagnostiche identiche prima/dopo |
| `git diff --check`                                                     | PASS                                                    |

Il typecheck completo rileva due errori applicativi preesistenti: export ambiguo LeagueList in homepage/index.ts e SearchResult della shared search-bar privo di `league` rispetto al servizio gia modificato. Le altre 13 diagnostiche provengono dai prototipi non integrati nella cartella allegata, inclusa nel glob globale TypeScript. Non sono stati esclusi file o corretti altri moduli per produrre un verde artificiale. La comparazione esatta e in `typecheck-comparison.json`.

I test verificano palette congelate, mapping 30/30, varianti A, fallback sconosciuti/malformati, row/schema legacy, campi futuri opzionali, nomi runtime, navigazione, carousel, padding glow, accessibilita e card 120/140/180 dp. Non certificano compositing nativo o performance.

## Supabase

`schema-metadata-readonly.json` contiene i metadati letti dal connettore e la prova REST della view legacy (30 righe, ID esattamente corrispondenti al registro). league_colors contiene id integer con identity, background_color/text_color nullable, PK/FK e RLS attiva. Non sono presenti i tre campi nuovi.

`supabase-proposal.sql` e SOLO una proposta fuori da supabase/migrations. Comprende preflight per view/policy/ACL/dipendenze/snapshot, colonne nullable, backfill 30 coppie con upsert senza sovrascrivere i colori legacy, view con colonne aggiunte in coda/security_invoker, rollback operativo e ROLLBACK di default. Definizione live della view, policy, privilegi e prova DB locale restano PENDING. Nessun SQL e stato eseguito.

Le viste security_invoker devono rispettare le policy delle tabelle sottostanti: riferimento ufficiale https://supabase.com/docs/guides/database/postgres/row-level-security . Nessuna policy o grant modificato.

## Nativo

Samsung SM-A105FN / Android 11 collegato, screenshot fisici 720x1520, PixelRatio 2.25 raccolto nei log onLoad. Expo Go installato inizialmente supportava SDK58, incompatibile con Expo57 del progetto. Utente ha autorizzato SDK57 preservando dati se possibile. APK ufficiale: https://expo.dev/go?sdkVersion=57&platform=android&device=true . Nessun upgrade SDK dell'app.

Fixture esterna: importa i componenti reali, usa le 30 righe originali lette dalla view, offre 120/140/180 dp e dark/light. E separata dalla verifica della Home autenticata. Acquisiti 30/30 ID a 140 dp dark, Premier a 120/140/180 dp in dark/light e primo/ultimo carosello light; 37 screenshot unici verificati tramite label UI. Video di scroll reale di 30 secondi disponibile. Nessun file di fixture aggiunto alle route dell'app.

iOS PENDING: XcodeBuildMCP `list_sims` fallisce con `spawn xcrun ENOENT`; nessun simulatore o dispositivo iOS accessibile.

## Procedura iOS ancora necessaria

1. Su Mac con Xcode, usare questo branch e un runtime Expo Go SDK57 compatibile o un development client locale; nessun EAS/build remoto autorizzato.
2. Aprire l'app autenticata, Leghe: verificare aggiunta/rimozione preferiti, ordering, ricerca, tap alla lega, ritorno e scroll/snap prima/ultima card.
3. Eseguire la fixture nativa con i componenti dello stesso checkout a 120/140/180 dp, dark/light: screenshot delle sette principali e 244/85/208, almeno un titolo lungo e un logo multicolore fra le 23.
4. Raccogliere log onLoad width/height/PixelRatio e confrontare col fabbisogno dello slot; verificare sia ombra sfocata tintColor+blurRadius sia ombra nitida.
5. Controllare glow esterno/bordi, cuciture facet, scrim/hairline, nome centrato nella fascia inferiore (paese visibile rimosso su richiesta successiva), testo lungo e Dynamic Type/VoiceOver, asset falliti. Registrare scroll reale e lag con configurazione device/build esplicita.
6. Confrontare a colpo d'occhio con MOCKUP_A2_UNICO_RIFERIMENTO e panorama finale, senza ritoccare HTML o palette. Eventuali alternative di rendering richiedono confronto e approvazione se cambiano design.

## Esiti nativi raccolti e limiti

- Android: Expo Go 57.0.9 installato con `adb install -r -d`, riuscito senza disinstallazione o cancellazione dati. Digest APK confrontato con la release ufficiale GitHub. App WinAlyze installata separatamente invariata.
- Samsung SM-A105FN, Android 11; display 720x1520, viewport 320 dp, PixelRatio 2.25, font_scale 1.1. E una prova Expo Go development, non una certificazione del binary store.
- Renderer: loghi reali, tre layer di logo, ombra sagoma/blur visibili; nessun gloss aggiunto. Rettangoli di Bundesliga/Ligue 1/Pro League e gloss del logo ID85 appartengono agli asset originali. Nessuna piastra generata.
- Glow resta esterno e visibile anche in light; bordo netto, facet senza cuciture verticali evidenti, scrim/hairline presenti. Si percepiscono contorni/banding del glow in alcuni screenshot: limite del renderer a 22 stroke del kit, non corretto cambiando token.
- Dopo il minimo 120 dp autorizzato, il titolo Premier non e piu tagliato come a 93 dp. A 120 dp la tipografia rimane serrata rispetto al mockup; scala font 1.1 e minimi tipografici del prototipo incidono. Non abbassati font o disabilitato Dynamic Type per nascondere il problema.
- Tecnica immagini: sul device le richieste `memory-disk` e `disk` a una seconda dimensione rimanevano in caricamento; una richiesta `none` e poi `memory` hanno caricato il logo. La variante `memory` ha caricato anche entrambe le ombre. Politica finale Android `memory`, iOS invariata `memory-disk`. Nessuna modifica URL, asset, tinta del logo principale o token shadow. Before: `before-cache-android-140-dark-8.png` nella directory permanente mostra il caso senza logo; after: `screenshots/android-140-dark-8.png`. Il workaround mantiene cache nella sessione ma perde persistenza media su disco fra gli avvii: offline/cold start e relativo costo di rete richiedono QA; non sono certificati. Non e dimostrata la causa interna del blocco cache, ne che sia specifico di Expo Go.
- CDN: letti i metadati originali di tutti i 30 asset, senza sostituirli o aggiungerli al bundle. onLoad nativo ha 96 record per 30 ID. Android puo riportare dimensioni decodificate ridotte: queste vanno distinte dalle dimensioni originali CDN rilevate dal PC. Premier originale 150x150 contro slot circa 175/204/262 px a 120/140/180 dp: morbidezza reale, non attribuita soltanto alla vecchia preview 231px.
- Lo scroll fixture raggiunge la prima e l ultima delle 30 card, focus/snap sono visibili; nessun profiling FPS/frame-time formale. Lo screen recording non certifica assenza di lag.
- Home autenticata raggiunta dopo accesso manuale dell'utente. Aggiunti e poi rimossi tramite UI sette preferiti temporanei; ripristino dello stato iniziale vuoto verificato e registrato in `home-favorites-test-state.json`. Screenshot Home reale disponibili. Il tap sulla card Bundesliga ha portato a una schermata bianca con logo WinAlyze: destinazione/ritorno nativi BLOCKED, causa non dimostrata. Nessuna modifica a route o autenticazione. Ricerca/analytics end-to-end restano PENDING; i relativi test Jest non sostituiscono questa prova.
- iOS, VoiceOver/TalkBack, Dynamic Type a scale superiori, cold-start/offline e confronto del binary store: PENDING.

## Confronto card-by-card osservato

Le seguenti sono osservazioni sugli screenshot nativi della prima integrazione, NON una certificazione di indistinguibilita. Colori e geometrie sorgente sono provati dai digest; i nomi restano quelli runtime del DB. Il paese visibile e stato successivamente rimosso e il nome centrato nella fascia inferiore su richiesta esplicita: vedere il follow-up per la resa corrente.

| ID                             | Confronto con A2/studio                                                               | Limite residuo                                                                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 8 Premier League               | Lavanda, bordo chiaro, facet, lion originale, scrim e testo interno conservati        | Logo 150px morbido alle dimensioni maggiori; testo serrato a 120 dp                                                              |
| 564 La Liga                    | Gradiente arancio/bordeaux e scrim orientato, asset rosso senza gloss, ombra visibile | Raster logo e rendering font differiscono dal riferimento generativo                                                             |
| 384 Serie A                    | Blu/ciano, logo A, facet diagonali e hairline presenti                                | Risoluzione logo e compositing da accettare anche su iOS                                                                         |
| 82 Bundesliga                  | Rosso/bordeaux, bordo rosa, rettangolo rosso originale mantenuto                      | Non va rimosso il rettangolo dell asset; distinguere da ID85                                                                     |
| 301 Ligue 1                    | Blu, logo originale su rettangolo, bias scrim negativo conservato                     | Il rettangolo e nell asset; niente piastra aggiunta                                                                              |
| 72 Eredivisie                  | Arancio, grande logo blu senza highlight, ombre visibili                              | Paese runtime Netherlands, non etichetta studio Paesi Bassi                                                                      |
| 462 Liga Portugal              | Teal/blu, logo Betclic originale e titolo interno                                     | Raster logo e contorni glow visibili a densita 2.25                                                                              |
| 244 1. HNL                     | Variante A blu esatta; rim/glow di studio invariati                                   | Marchio piccolo orizzontale e testo nel logo intrinsecamente minuto                                                              |
| 85 2. Bundesliga               | Variante A azzurra esatta, ID distinto da 82                                          | Gloss gia nell asset originale; nessun overlay creato                                                                            |
| 208 Pro League                 | Variante A mint esatta; logo su rettangolo originale                                  | Rettangolo scuro proviene dal CDN; paese Belgium preservato                                                                      |
| 636 Liga Profesional de Futbol | Titolo lungo leggibile a 140 dp, logo LPF originale                                   | Estremita inferiore del logo vicina alla fascia del titolo                                                                       |
| 779 Major League Soccer        | Testo lungo interno leggibile, logo scudo originale                                   | Logo arriva a ridosso della fascia: geometria studio da accettare                                                                |
| 968 J1 League                  | Palette rossa e marchio multicolore originali                                         | Parte inferiore/TM del logo lambisce la fascia; niente tuning autonomo                                                           |
| 501 Premiership                | Palette chiara, logo SPFL e scrim presenti                                            | Controllo light e scale font estese ancora necessario per questa lega                                                            |
| 271 Superliga                  | Palette lilla originale e finale del carosello raggiunto                              | Nello scroll a 120 dp parte della scritta del logo si sovrappone alla fascia titolo: richiede decisione sulle geometrie delle 23 |

Le altre card hanno screenshot nativo a 140 dp dark e mapping canonico verificato; non e stata svolta una review visiva approfondita individuale su ogni combinazione size/mode.

## File di questo task

- `src/modules/homepage/home/components/LeagueCarousel.tsx` — modificato; renderer A2, glow, minimo 120 e snap.
- `src/modules/homepage/home/components/LeagueCardA2.tsx` — nuovo; renderer Round5 adattato.
- `src/modules/homepage/home/lib/a2ApprovedPalettes.json` — nuovo; registro canonico invariato.
- `src/modules/homepage/home/lib/a2VisualTokens.json` — nuovo; geometrie studio 30, sette Round5 identiche.
- `src/modules/homepage/home/lib/leagueCardPremiumPalette.ts` — nuovo; resolver centralizzato.
- `src/modules/homepage/home/services/schemas.ts` — aggiunte opzionali a file gia modificato all avvio.
- `src/modules/homepage/home/services/getLeagues.ts` — propagazione futura con select legacy invariata.
- `src/modules/homepage/home/__tests__/getLeagues.test.ts` — test legacy/campi futuri/select.
- `src/modules/homepage/home/__tests__/a2Palette.test.ts` — nuovo; digest e mapping.
- `src/modules/homepage/home/__tests__/LeagueCardA2.test.tsx` — nuovo; renderer/route/asset/fallback.
- `src/modules/homepage/home/__tests__/LeagueCarouselA2.test.tsx` — nuovo; snap/minimo/padding/route.
- `docs/app02-a2/REPORT.md` — questo resoconto.
- `docs/app02-a2/schema-metadata-readonly.json` — metadati letti senza SQL remoto.
- `docs/app02-a2/supabase-proposal.sql` — bozza NON applicata.

## Evidenze e stato Git

Directory esterna permanente: `C:/Users/rikip/Documents/Codex/2026-10-24/app02-premium-a2/`.

- `screenshots/`: 37 PNG nativi verificati; `native-verified-captures.json` mappa stato UI e file.
- `android-scroll.mp4`: scroll fixture reale, 30 secondi.
- `native-onload-dimensions.json`: dimensioni decodificate native, densita e slot, senza URL/token.
- `cdn-original-dimensions.json`: dimensioni sorgente originali dei 30 asset.
- `native-qa/`: fixture esterna riproducibile; il junction node_modules non e copiato. Per eseguirla creare un junction verso C:/winalyze/node_modules e avviare Expo Go SDK57 in quella directory. Non contiene credenziali.
- `task-only-source.patch`: delta dei soli 11 file sorgenti/test rispetto al checkout iniziale, incluse le modifiche preesistenti conservate in schemas.
- `preexisting-files.zip`, `baseline.patch`, `baseline-files.json`: recupero del lavoro iniziale.
- `final-module-verify.log`, `final-typecheck.log`, `git-diff-check.json`, `git-diff-stat.txt`, `git-status.txt`: prove verifiche e stato finale.

`git diff --stat` seguente include ANCHE lavoro preesistente e NON include i nuovi file untracked, elencati sopra:

```text
 android/app/src/main/assets/modules.json           |   1 -
 .../__tests__/CountryLeaguesAccordion.test.tsx     | 113 --------
 .../home/__tests__/HomeScreen.analytics.test.tsx   |   3 +-
 .../home/__tests__/HomeScreen.favorites.test.tsx   |   9 +-
 .../homepage/home/__tests__/LeagueCard.test.tsx    |  10 +-
 .../home/__tests__/SearchBar.recents.test.tsx      |   4 +
 .../homepage/home/__tests__/SearchBar.test.tsx     | 156 +++++++++-
 .../__tests__/SearchResultsList.snapshot.test.tsx  |  14 +-
 .../homepage/home/__tests__/getLeagues.test.ts     |  45 +++
 src/modules/homepage/home/__tests__/search.test.ts | 143 ++++++++-
 .../home/__tests__/useLeagueFavorites.test.tsx     |  23 +-
 .../home/__tests__/useSearch.abort.test.tsx        |  22 ++
 .../home/components/CountryLeaguesAccordion.tsx    | 322 ---------------------
 .../homepage/home/components/HomeBackground.tsx    |  72 ++---
 .../homepage/home/components/LeagueCard.tsx        |  76 +++--
 .../homepage/home/components/LeagueCarousel.tsx    |  31 +-
 .../home/components/RecentSearchesList.tsx         |  12 +-
 src/modules/homepage/home/components/SearchBar.tsx | 209 ++++++-------
 .../homepage/home/components/SearchBarOverlay.tsx  |  91 +++++-
 .../homepage/home/components/SearchResultsList.tsx | 298 ++++++++-----------
 .../homepage/home/components/SectionTitle.tsx      |  34 +--
 src/modules/homepage/home/components/index.ts      |   2 +-
 .../homepage/home/components/useSearchBarStyles.ts |  36 ++-
 src/modules/homepage/home/hooks/useHomeTokens.ts   |   8 +-
 .../homepage/home/hooks/useLeagueFavorites.ts      |  54 ++--
 src/modules/homepage/home/hooks/useSearch.ts       | 197 +++++++------
 src/modules/homepage/home/i18n/de.json             |  66 ++++-
 src/modules/homepage/home/i18n/en.json             |  66 ++++-
 src/modules/homepage/home/i18n/es.json             |  66 ++++-
 src/modules/homepage/home/i18n/fr.json             |  66 ++++-
 src/modules/homepage/home/i18n/it.json             |  66 ++++-
 src/modules/homepage/home/i18n/pt.json             |  66 ++++-
 src/modules/homepage/home/lib/summary.ts           |   2 +-
 src/modules/homepage/home/screens/HomeScreen.tsx   |  22 +-
 src/modules/homepage/home/services/getLeagues.ts   |  10 +
 src/modules/homepage/home/services/schemas.ts      |  14 +-
 src/modules/homepage/home/services/search.ts       | 166 ++++++++++-
 37 files changed, 1559 insertions(+), 1036 deletions(-)
```

`git status --short --branch` (tutti i residui preesistenti sono intenzionalmente conservati):

```text
## codex/app02-premium-a2
 D android/app/src/main/assets/modules.json
 D src/modules/homepage/home/__tests__/CountryLeaguesAccordion.test.tsx
 M src/modules/homepage/home/__tests__/HomeScreen.analytics.test.tsx
 M src/modules/homepage/home/__tests__/HomeScreen.favorites.test.tsx
 M src/modules/homepage/home/__tests__/LeagueCard.test.tsx
 M src/modules/homepage/home/__tests__/SearchBar.recents.test.tsx
 M src/modules/homepage/home/__tests__/SearchBar.test.tsx
 M src/modules/homepage/home/__tests__/SearchResultsList.snapshot.test.tsx
 M src/modules/homepage/home/__tests__/getLeagues.test.ts
 M src/modules/homepage/home/__tests__/search.test.ts
 M src/modules/homepage/home/__tests__/useLeagueFavorites.test.tsx
 M src/modules/homepage/home/__tests__/useSearch.abort.test.tsx
 D src/modules/homepage/home/components/CountryLeaguesAccordion.tsx
 M src/modules/homepage/home/components/HomeBackground.tsx
 M src/modules/homepage/home/components/LeagueCard.tsx
 M src/modules/homepage/home/components/LeagueCarousel.tsx
 M src/modules/homepage/home/components/RecentSearchesList.tsx
 M src/modules/homepage/home/components/SearchBar.tsx
 M src/modules/homepage/home/components/SearchBarOverlay.tsx
 M src/modules/homepage/home/components/SearchResultsList.tsx
 M src/modules/homepage/home/components/SectionTitle.tsx
 M src/modules/homepage/home/components/index.ts
 M src/modules/homepage/home/components/useSearchBarStyles.ts
 M src/modules/homepage/home/hooks/useHomeTokens.ts
 M src/modules/homepage/home/hooks/useLeagueFavorites.ts
 M src/modules/homepage/home/hooks/useSearch.ts
 M src/modules/homepage/home/i18n/de.json
 M src/modules/homepage/home/i18n/en.json
 M src/modules/homepage/home/i18n/es.json
 M src/modules/homepage/home/i18n/fr.json
 M src/modules/homepage/home/i18n/it.json
 M src/modules/homepage/home/i18n/pt.json
 M src/modules/homepage/home/lib/summary.ts
 M src/modules/homepage/home/screens/HomeScreen.tsx
 M src/modules/homepage/home/services/getLeagues.ts
 M src/modules/homepage/home/services/schemas.ts
 M src/modules/homepage/home/services/search.ts
?? WinAlyze_APP02_A2_KIT_CODEX_COMPLETO/
?? app/league-info/
?? docs/app02-a2/
?? provvisoria/
?? src/modules/homepage/home/__tests__/LeagueCardA2.test.tsx
?? src/modules/homepage/home/__tests__/LeagueCarouselA2.test.tsx
?? src/modules/homepage/home/__tests__/LeagueList.test.tsx
?? src/modules/homepage/home/__tests__/a2Palette.test.ts
?? src/modules/homepage/home/__tests__/leagueInfo.test.ts
?? src/modules/homepage/home/__tests__/sortLeagues.test.ts
?? src/modules/homepage/home/components/LeagueCardA2.tsx
?? src/modules/homepage/home/components/LeagueList.tsx
?? src/modules/homepage/home/components/searchAppearance.ts
?? src/modules/homepage/home/lib/a2ApprovedPalettes.json
?? src/modules/homepage/home/lib/a2VisualTokens.json
?? src/modules/homepage/home/lib/leagueCardPremiumPalette.ts
?? src/modules/homepage/home/lib/leagueEditorial.ts
?? src/modules/homepage/home/lib/sortLeagues.ts
?? src/modules/homepage/home/screens/LeagueInfoScreen.tsx
?? src/modules/homepage/home/services/leagueInfo.ts
```

Criterio finale NON soddisfatto: non e dimostrata la resa indistinguibile su dispositivo per tutte le condizioni e piattaforme. Nessun merge/release autorizzato o eseguito. Servono risoluzione/verifica della navigazione nativa, iOS, accessibilita/performance/offline e decisione sui delta nativi delle 23. L HTML Round5 rimane chiuso e non e stato ritoccato.

Ultimo controllo UI: WinAlyze reale nella Home Leghe autenticata; nuove acquisizioni dell'elenco con alone uniforme disponibili. Il Metro del repository su 8081 resta attivo per la verifica manuale; il server della fixture su 8082 e stato fermato dopo le acquisizioni. Il blocco osservato aprendo una lega resta un residuo separato, senza dichiarazione di risoluzione.
