# Refactor — Extra TODO / Follow‑Up

**Modulo / Area:** Homepage / Account  
**Refactor principale:** `docs/SUMMARY/SUMM-0005-homepage-account.md`  
**Data:** 2025‑10‑19  
**Autore/i:** Team WinAlyze

---

## 🎯 Scopo del documento

Attività extra post‑refactor (fuori dallo scope della “bibbia”) per completare ed estendere il lavoro.

---

## ✅ Completato in v2.0 (core modulo)

- Humanizzazione errori: aggiunte chiavi i18n `errors.network/session/rateLimit/generic` e mapping nel modulo (`COPY`).
- Query/Mutation allineate a TanStack React Query v5; gestione errori nel `queryFn`; mutation per logout/change email/change password.
- Modali email/password: validazione Zod, pending states, haptics e toast; a11y migliorata.
- Route thin account: testi via `COPY`, label/hint a11y, fallback sicuro verso `/homepage/home`.
- Alias TS/Babel uniformati; stubs `@tanstack/react-query` aggiornati per includere `useMutation`.
- Test RTL aggiornati (screen, modali, route guard); suite verde.

Nota: il refactor grafico rimane esplicitamente fuori scope.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria        | Descrizione sintetica                                            | Priorità | Stato     | Assegnato a |
| ------ | ---------------- | ---------------------------------------------------------------- | -------- | --------- | ----------- |
| EX‑A01 | Backend/Security | API reali per backup/recovery codes (genera/lista/invalida)      | 🔼 Alta  | ☐ Da fare | —           |
| EX‑A02 | Security/Auth    | 2FA end‑to‑end (TOTP/SMS/Email) con gestione recovery codes      | 🔼 Alta  | ☐ Da fare | —           |
| EX‑A03 | Analytics/Flags  | Integrare PostHog SDK (tracking `Account.*`, flags remoti)       | ⬆️ Media | ☐ Da fare | —           |
| EX‑A04 | UX/Profile       | Implementare schermata profilo (edit nome/avatar, upload sicuro) | ⬆️ Media | ☐ Da fare | —           |
| EX‑A05 | UX/Preferences   | Notifiche: UI preferenze + persistenza (ora placeholder)         | ⬆️ Media | ☐ Da fare | —           |
| EX‑A06 | UX/Theme         | Tema: selettore light/dark/system con persistenza (MMKV)         | ⬆️ Media | ☐ Da fare | —           |
| EX‑A07 | Testing/E2E      | Detox E2E: logout, change password/email, backup codes           | ⬆️ Media | ☐ Da fare | —           |
| EX‑A08 | Quality/Perf     | Profilare `AccountScreen` e memoizzare header card               | 🔽 Bassa | ☐ Da fare | —           |
| EX‑A09 | Docs             | Screenshot UI nella ADR‑0003; CONTRIBUTING per QA locale         | 🔽 Bassa | ☐ Da fare | —           |
| EX‑A10 | DevOps           | Secrets PostHog/Sentry in EAS/Actions; upload source maps Sentry | 🔽 Bassa | ☐ Da fare | —           |
| EX‑A11 | i18n             | Script verifica chiavi mancanti e parità en/it                   | 🔽 Bassa | ☐ Da fare | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: necessario per sicurezza/funzionalità chiave.
- ⬆️ Media: migliora UX/stabilità.
- 🔽 Bassa: miglioramento non urgente.

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                   |
| -------- | ---------------- | ---------------------- |
| EX‑A01   | TBD              | Dipende da API backend |

---

## 🧩 Collegamenti

- **Refactor principale:** `docs/SUMMARY/SUMM-0005-homepage-account.md`
- **ADR correlate:** `docs/ADR/ADR-0005-homepage-account.md`

---

## 🪶 Note aggiuntive

Mantenere questo backlog vivo; aggiornare priorità e assegnazioni in base alla roadmap.

---

## 📈 Stato generale

**Completamento complessivo:** 10–20% (core completato; backlog extra da pianificare)  
**Ultimo aggiornamento:** 2025‑11‑04
