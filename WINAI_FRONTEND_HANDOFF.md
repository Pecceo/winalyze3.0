# WINAI — Handoff al Frontend

**Data:** 17 luglio 2026 · **Progetto Supabase:** `qxzlnjjzvljtdyewyjhb`
**Destinatario:** sviluppatore frontend (app Expo/React Native + eventuali app Next.js).
**Autore:** team backend / WinAI Brain.
**Contiene segreti?** No. Nessun valore di chiave. Le chiavi sono riferite solo per nome/ruolo.

> Questo documento descrive **cosa deve fare il frontend** per la migrazione della chiave e per integrare WinAI. Il backend **non modifica** il repository frontend. Ogni azione qui elencata è di competenza del frontend e va autorizzata dal responsabile del progetto.

---

## 1. Responsabilità del frontend

- Schermate Expo/React Native, componenti, navigazione, stato/hook.
- App Next.js (se in produzione).
- File `.env`/`.env.local` del frontend e configurazione del client Supabase.
- Build Android/iOS, pubblicazione sugli store, sistema di aggiornamento obbligatorio.
- **Sostituzione della legacy `anon` con la Publishable Key** nell'app (vedi §5).

## 2. Responsabilità del backend (per contesto, non azioni del frontend)

- Database, migration, RLS/permessi, RPC e loro contratto.
- n8n (ingestione, prediction, settlement, closing), motori predittivi.
- Chiavi backend: **Secret Key n8n** e **Secret Key Edge Function** (il backend le migra in autonomia, **non** dipende dal frontend).
- Edge Functions, WinAI Brain (history, model registry, orchestratore, knowledge graph/base).

> **Disaccoppiamento:** la migrazione della **service_role** (backend) procede **separatamente** dalla migrazione della **anon** (frontend). Non si aspettano a vicenda.

## 3. File del frontend probabilmente interessati

Il backend **non ha** il sorgente dell'app Expo (repo separato). In base ai pattern standard Expo/RN, il collega dovrà verificare:

- il file che crea il client Supabase (tipicamente `src/lib/supabase.ts` / `supabaseClient.ts` / `utils/supabase.*`);
- i file di ambiente: `.env`, `app.config.ts`/`app.json` (campo `extra`), `eas.json` (profili build);
- eventuali costanti hardcoded con la anon key (da eliminare a favore dell'env);
- per le app Next.js (`winalyze`, `winalyze_def`, `statzone`): `.env.local` + il modulo client Supabase. **⚠️ Trattare come legacy/stato sconosciuto finché non si conferma quale è in produzione** (§13).

## 4. Variabili d'ambiente da modificare (frontend)

| Variabile (nome tipico)                     | Da                  | A                                                           |
| ------------------------------------------- | ------------------- | ----------------------------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL` / `SUPABASE_URL` | invariata           | invariata                                                   |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` (o simile)  | legacy **anon** JWT | nuova **Publishable Key** `app-expo` (`sb_publishable_...`) |

Il nome esatto della variabile dipende dall'app: il collega lo verifica nel modulo che istanzia il client. **Nessun valore va incollato in questo documento né committato.**

## 5. Passaggio da legacy `anon` a Publishable Key

**Fatto chiave (verificato dal backend):** nel nuovo modello Supabase la **Publishable Key risolve allo stesso ruolo DB `anon`** (e `authenticated` quando è presente il JWT dell'utente). Le RPC app-facing sono **SECURITY INVOKER** ed eseguibili da `anon`; le tabelle lette hanno già i grant per `anon`. **Quindi la sostituzione è un cambio di configurazione del client, NON un cambio di permessi.** Il backend non deve modificare RPC né grant per questo.

Passi (frontend):

1. Creare/ottenere la Publishable Key `app-expo` (la crea il responsabile sul pannello Supabase).
2. Sostituire il valore della anon con la Publishable Key nell'env dell'app.
3. Verificare che il client Supabase la legga (nessun'altra modifica di codice attesa).
4. Build → test → distribuzione (§14–15).

## 6. Contratto di chiamata della Edge Function `delete-account`

- **Endpoint:** `POST {SUPABASE_URL}/functions/v1/delete-account`
- **Header:** `Authorization: Bearer <JWT utente>`, `Content-Type: application/json`, `apikey: <Publishable Key>`
- **Body:** `{ "confirmation": "ELIMINA" }` (stringa esatta, maiuscola)
- **Auth:** richiede sessione valida; la funzione ricava l'utente **dal token**, non da parametri. Un utente può eliminare **solo** il proprio account.
- **Risposta 200:** `{ "deletedUserId": "<uuid>", "confirmationEmailSent": false, "confirmationEmailBlocked": "mail_provider_missing" }`
- **Errori:** `401` (no/invalid auth), `400` (confirmation ≠ "ELIMINA"), `405` (metodo ≠ POST), `500` (errore interno).
- **⚠️ Cambiamento futuro:** il backend migrerà la funzione al nuovo modello a chiavi (Secret dedicata). **Il contratto sopra NON cambia** per il frontend: stessi endpoint/body/risposte. Il frontend non deve fare nulla per la migrazione della funzione.

## 7. Endpoint e RPC utilizzati (osservati dai log API — ground truth)

**RPC (`POST /rest/v1/rpc/<nome>`), tutte SECURITY INVOKER, anon-executable:**
| RPC | Argomenti |
|---|---|
| `get_team_overview` | `p_team_id int, p_scope_mode text, p_league_ids int[], p_single_league_id int, p_single_season_id int, p_recent_match_limit int` |
| `get_team_roster` | `p_team_id int` (overload) **oppure** `p_team_id, p_scope_mode, p_league_ids, p_single_league_id, p_single_season_id, p_scope_pairs jsonb` |
| `get_team_ideal_formation` | `p_team_id, p_scope_mode, p_league_ids, p_single_league_id, p_single_season_id, p_scope_pairs jsonb` |
| `get_team_shot_heatmap_coordinates` | `p_team_id, p_scope_mode, p_league_ids, p_single_league_id, p_single_season_id, p_direction text` |
| `get_league_matchday` | `p_league_id, p_selected_round text, p_window_start timestamptz, p_window_end timestamptz, p_mode text, p_season_id` |
| `get_league_header_season_read_model` | `p_league_id, p_season_id` |
| `get_league_open_fixtures_with_odds` | `p_league_id, p_limit_count, p_season_id` |
| `get_league_team_cross_averages` | `p_league_id, p_season_id` |
| `referees_by_league` | `league_id, season_id` |

**Letture dirette (`GET /rest/v1/<tabella>`):** `home_leagues_with_colors`, `profiles`, `fixtures`, `standings`, `league_teams`, `team_general_stats`, `team_home_stats`, `team_away_stats`, `team_last5/last10_*_stats`, `team_xg_stats`, `team_match_flow_stats`, `player_general_stats`.
**Auth:** `POST /auth/v1/token?grant_type=refresh_token`.

> ⚠️ **Osservazione (non bloccante, pre-esistente):** `team_xg_stats` ha RLS attiva **senza policy** → `anon`/Publishable ottengono risultati **vuoti**. Se una schermata dipende da `team_xg_stats` per team reali, il dato manca già oggi (non è causato dalla migrazione della chiave). Da valutare separatamente se serve una policy di lettura. Il backend può aggiungerla su richiesta.

## 8. Schema delle richieste

- **RPC:** body JSON con i parametri nominati (es. `{"p_team_id":123,"p_scope_mode":"single_season","p_single_league_id":384,"p_single_season_id":25533}`). Header: `apikey` (Publishable), `Authorization: Bearer <JWT>` se autenticato.
- **REST tabelle:** query string PostgREST (`select=`, filtri `col=eq.x`, `order=`, `limit=`).
- **Edge Function:** §6.

## 9. Schema delle risposte

- **RPC:** JSON (oggetto o array) secondo la definizione della funzione (il contratto è stabile; il backend versiona eventuali cambi e li comunica qui).
- **REST tabelle:** array di righe JSON.
- **Edge Function:** §6.

## 10. Gestione dell'autenticazione

- Sessione utente via Supabase Auth (email/password o provider). Il JWT dell'utente va in `Authorization: Bearer`.
- La Publishable Key va nell'header `apikey` (identifica il progetto; **non** è l'autorizzazione dell'utente).
- Refresh token gestito dal client Supabase. La migrazione della chiave **non** cambia il flusso di auth.

## 11. Gestione degli errori

- `401`: sessione assente/scaduta → forzare re-login.
- `400`: parametri/confirmation errati → messaggio all'utente.
- `403`: (se comparisse) accesso negato da RLS → non dovrebbe accadere con Publishable sulle risorse attuali.
- `429`: rate limit (futuro, WinAI chat) → backoff.
- `5xx`: errore backend → retry con backoff, messaggio generico.

## 12. Test richiesti (frontend)

Usare la checklist backend `WINAI_P0_TEST_CHECKLIST.md` sezioni **A–C, F**. In sintesi: login, refresh, letture home/profilo/team/lega, tutte le RPC di §7, e `delete-account` con utente di test. Ogni test va eseguito **sulla build nuova** (con Publishable Key) e confrontato con la baseline legacy.

## 13. Dipendenze dalla versione dell'app

- Le build **già installate** contengono la legacy anon compilata: **dipendono da K2 finché non aggiornate**.
- La nuova build usa la Publishable Key. Le due chiavi coesistono finché la vecchia non viene disattivata (§16).

## 14. Strategia di rollout

1. Sostituzione chiave nel sorgente + env.
2. Build Android + iOS (profili EAS).
3. Installazione interna + test (§12).
4. Distribuzione ai tester (TestFlight / internal track).
5. Pubblicazione progressiva sugli store.
6. Monitoraggio: percentuale di utenti sulla nuova build.

## 15. Force-update (eventuale)

Se si vuole disattivare la legacy anon prima che il 100% degli utenti aggiorni, serve un meccanismo di **aggiornamento obbligatorio**: l'app controlla una versione minima (es. da un endpoint/config) e blocca l'uso finché non si aggiorna. Da valutare col responsabile; è competenza frontend.

## 16. Criteri per disattivare la legacy `anon`

La legacy anon (K2) resta attiva finché **tutti** questi sono veri (poi serve approvazione esplicita del responsabile):

- [ ] Publishable Key `app-expo` in uso nel sorgente e nell'env.
- [ ] Build Android + iOS create con la nuova chiave.
- [ ] Test §12 verdi sulla build nuova.
- [ ] Nuova versione distribuita e adottata (o force-update attivo).
- [ ] Gestione delle vecchie build installate (adozione sufficiente o blocco).
- [ ] Log Supabase: nessun uso residuo della anon legacy da build vecchie.

> La disattivazione della **service_role** backend è **indipendente** e può avvenire prima (vedi `WINAI_P0_BACKEND_KEY_MIGRATION.md`).

---

_Handoff prodotto dal backend. Nessuna modifica al repository frontend. Ogni azione è di competenza del frontend e va autorizzata dal responsabile._
