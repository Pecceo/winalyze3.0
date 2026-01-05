# ADR-0001 — Homepage/Home: VirtualList condivisa e validazione payload

Stato: Accettata  
Data: 2025-10-20  
Autore/i: Team WinAlyze  
Relazione con Refactor: `docs/SUMMARY/SUMM-0001-homepage-home.md`

Nota storica: in precedenza questo modulo era denominato "Homepage/Leagues" e viveva in `src/modules/homepage/leagues/**`. Dal 2025-11-11 è rinominato in "Homepage/Home" e vive in `src/modules/homepage/home/**`. La presente ADR mantiene le decisioni tecniche originali applicandole al nuovo nome.

---

## 1) Contesto

La tab "Home" (ex "Leagues") aveva una lista renderizzata con approcci eterogenei e payload non validati. La presenza opzionale di FlashList imponeva evitare hard‑dependency. I test fallivano per snapshot fragili e per l’uso diretto di componenti RN/Expo.

---

## 2) Decisione

- Introdurre un wrapper `VirtualList` in `src/shared/list/VirtualList.tsx` che preferisce `@shopify/flash-list` se presente e ricade su `FlatList` in assenza.
- Validare e normalizzare i payload esterni in `getLeagues` con Zod; in caso di errori, loggare tramite logger centralizzato e restituire `[]`.
- Stabilizzare i test del modulo sostituendo snapshot con assert deterministici e introducendo un mock sicuro per `expo-image` a livello di jest.setup.

---

## 3) Motivazioni

- Performance prevedibili sulle liste senza vincolare il repo a FlashList.
- Domain model consistente: nessuna propagazione di dati non validi.
- Test affidabili e manutenibili, meno coupling con RN/Expo.

---

## 4) Alternative considerate

| Alternativa                   | Pro                  | Contro                                    | Motivo esclusione     |
| ----------------------------- | -------------------- | ----------------------------------------- | --------------------- |
| Dipendere sempre da FlashList | Performance costanti | Hard dependency, setup test più complesso | Preferito fallback    |
| Nessuna validazione Zod       | Semplicità iniziale  | Bug silenziosi, runtime errors            | Scartata              |
| Snapshot test estesi          | Copertura visiva     | Fragili al cambiamento lecito di UI       | Sostituiti con assert |

---

## 5) Impatti

- Tecnici: lista unica condivisa; normalizzazione e validazione riducono errori a valle.
- Sul codice: separazione netta tra services (fetch + parse), hooks (query), UI (presentazionale).
- CI/QA: test più stabili; script di test modulo‑scoped introdotti.

---

## 6) Conseguenze a lungo termine

- Facilità di riuso di VirtualList in altri moduli.
- Possibile centralizzazione ulteriore dei mock RN/Expo.
- Riduzione costi di manutenzione per modifiche UI non breaking.

---

## 7) Stato di implementazione

| Fase            | Stato            | Note                  |
| --------------- | ---------------- | --------------------- |
| Analisi         | ✅ Completa      |                       |
| Implementazione | ✅ Completa      |                       |
| Test            | ✅ Completa      |                       |
| Rollout         | ☐ Da pianificare | PR in branch refactor |

---

## 8) Collegamenti

- Summary: `docs/SUMMARY/SUMM-0001-homepage-home.md`
- TODO extra: `docs/TODO/TODO-0001-homepage-home.md`

---

## 9) Revisione e note finali

Decisione coerente con `docs/Refactor.md` (bibbia). Boundaries globali valutate come follow‑up repo‑wide.

---

## 10) Storico versioni

| Data       | Autore | Modifica                          |
| ---------- | ------ | --------------------------------- |
| 2025-10-20 | Team   | Creazione (come Homepage/Leagues) |
| 2025-11-11 | Team   | Rinominata in Homepage/Home       |
