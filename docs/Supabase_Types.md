# Supabase Types (guida semplice)

Serve solo il tuo **Project ID** e **Access Token**.

## 1) Installare il comando `supabase`
Hai due opzioni, scegli una:

**Opzione A (consigliata)**: installazione nel progetto  
```bash
npm i -D supabase
```

**Opzione B**: usare `npx` ogni volta  
Non installi niente, ma serve internet quando generi i tipi.

## 2) Generare i tipi (in locale)

### PowerShell (Windows)

$env:SUPABASE_PROJECT_ID="TUO_ID"
$env:SUPABASE_ACCESS_TOKEN="TUO_TOKEN"
npm run supabase:types

Se tutto va bene, aggiorna `src/types/supabase.ts`.

## 3) Verificare che i tipi siano aggiornati

### PowerShell (Windows)

$env:SUPABASE_PROJECT_ID="TUO_ID"
$env:SUPABASE_ACCESS_TOKEN="TUO_TOKEN"
npm run verify:supabase-types

## 4) In CI (automatico)
Nel sistema CI aggiungi due env:

- `SUPABASE_PROJECT_ID`
- `SUPABASE_ACCESS_TOKEN`

Poi il comando `npm run verify:ci:strict` fallisce se i tipi non sono allineati.

## Domande frequenti

**Devo farlo sempre?**  
Solo quando cambia lo schema del database.

**Dove trovo Project ID e Access Token?**  
Li hai gia. Se ti servono di nuovo, li trovi su Supabase Dashboard:
- Project ID: nelle impostazioni del progetto
- Access Token: nelle impostazioni del tuo account Supabase
