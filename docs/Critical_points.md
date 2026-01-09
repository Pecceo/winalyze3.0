CRITICITÀ E AREE DI MIGLIORAMENTO
Elenco di criticità del progetto non ottimali, specialmente per un progetto avente standard di qualità eccellente per la costruzione del progetto.

1. Debito tecnico dichiarato e pericoloso (⚠️⚠️⚠️⚠️)
   Dal .eslintrc.cjs:

javascript
// TODO (REVERT AFTER REFACTOR):
// - Restore `react-native/no-inline-styles`, `no-color-literals`, `no-unused-styles` to 'error'
// - Re-enable `parserOptions.project` for type-aware linting
Questo è preoccupante:

Le regole sono a warn invece che error
Il type-aware linting è disabilitato globalmente
Il TODO.md indica che questo stato è "temporaneo" ma... da quanto tempo?
inline styles e color literals proliferano se non controllati

STATO: Da fare
SOLUZIONE APPORTATA:

2. README.md "inquinato" (⚠️⚠️⚠️)
   Il README.md ha 264KB e 4521 righe, ma contiene:

Cache Jest (cartelle di hash)
Documentazione tecnica che dovrebbe stare in docs/
Sembra essere un dump piuttosto che un README curato

STATO: Da fare
SOLUZIONE APPORTATA:

3. Overengineering in alcune aree (⚠️⚠️)
   23 file tsconfig.module-\*.json - eccessivi. servono veramente? Quali altre soluzioni esistono?
   La complessità del sistema di boundaries lint potrebbe essere semplificata
   "module-runner.js" e "module-alias.cjs" aggiungono layer di indirezione

STATO: Da fare
SOLUZIONE APPORTATA:

4. \_layout.tsx troppo denso (⚠️⚠️⚠️)
   Il file principale di layout (326 righe) contiene:

Routing logic
Auth guards
Biometric prompts
Theme providers
Reanimated warning patching
Loading state
Questo viola il principio di single responsibility. Andrebbe separato in:

AuthGuard.tsx
BiometricPrompt.tsx
ThemeProviders.tsx
\_layout.tsx (solo composizione)

STATO: Da fare
SOLUZIONE APPORTATA:

5. Commenti espliciti di disabilutazione lint (⚠️⚠️)
   javascript
   /_ eslint-disable no-console, import/order, react-native/no-color-literals _/
   Vedo diversi file con disabilutazioni. Alcuni legittimi, altri che indicano "non ho voglia di sistemare".

STATO: Da fare
SOLUZIONE APPORTATA:

6. QueryClient con cast any (⚠️)
   typescript
   queryClient: queryClient as unknown as any,
   Questo indica un problema di compatibilità tra pacchetti che andrebbe risolto, non aggirato.

STATO: Da fare
SOLUZIONE APPORTATA:

7. Inconsistenza nella nomenclatura moduli (⚠️)
   homepage/duels (nuovo nome)
   homepage/compare-teams (citato nella doc ma il codice dice "duels")
   match/upcoming vs match/completed vs match/detail

STATO: Da fare
SOLUZIONE APPORTATA:

8. Supabase config mancante? (⚠️)
   Non ho trovato supabase/config.toml - il progetto ha migrations e functions ma mancano configurazioni standard.

STATO: Da fare
SOLUZIONE APPORTATA:

9. Copertura test non uniforme
   Il jest.config.cjs rivela:

javascript
collectCoverageFrom: [`${coverageScope || 'src/modules/match/completed/ball-coordinates'}/**`]
La coverage di default punta solo a UN modulo. Questo suggerisce che gli altri moduli potrebbero avere coverage molto più bassa.

STATO: Da fare
SOLUZIONE APPORTATA:

10. Codice morto/duplicato con Clerk ⚠️⚠️⚠️⚠️
    Hai due sistemi di autenticazione attivi contemporaneamente:

src/app-lib/hooks/useClerkAuth.ts

- 136 righe di codice Clerk
  src/core/auth/SupabaseAuthProvider.tsx
- 477 righe di Supabase Auth
  Il file
  useClerkAuth.ts
  contiene:

typescript
const USE_CLERK = process.env.EXPO_USE_CLERK === 'true';
E poi:

typescript
console.log('🔄 Refreshing session token...');
console.log('✅ Session token refreshed successfully');
Problemi:

Codice morto (EXPO_USE_CLERK probabilmente è sempre false)
console.log in produzione
Duplicazione di responsabilità
Confusione su quale sistema usare

STATO: Da fare
SOLUZIONE APPORTATA:

11. /_ eslint-disable _/ totale in un hook complesso ⚠️⚠️⚠️⚠️
    typescript
    // src/modules/player/synopsis/hooks/useProsCons.ts
    /_ eslint-disable _/
    Questo file di 341 righe con logica business complessa ha TUTTE le regole ESLint disabilitate. È la base per calcolare pro/contro dei giocatori. Zero controlli su:

Unused vars
Exhaustive deps
No explicit any
Import order
E ogni altra regola

STATO: Da fare
SOLUZIONE APPORTATA:

12. 80+ disabilutazioni eslint-disable sparse ⚠️⚠️⚠️
    Ho trovato 80+ occorrenze di:

eslint-disable-next-line
/_ eslint-disable @typescript-eslint/no-explicit-any _/
/_ eslint-disable import/order _/
Molte sono legittime nei test, ma altre sono in codice di produzione critico.

STATO: Da fare
SOLUZIONE APPORTATA:

13. Pattern any esplicito massiccio ⚠️⚠️⚠️
    Oltre 160 occorrenze di any nel codebase:

typescript
// Team overview tests
const client: any = { ... }
const scenario: any = { ... }
function setSupabaseScenario(s: any) { ... }
// Auth
user: any | null;
loading: boolean;
signOut?: () => Promise<{ error: any | null }>;
Gran parte è nei test (accettabile ma non ideale), ma molto è anche nel codice di produzione.

STATO: Da fare
SOLUZIONE APPORTATA:

14. Inline styles ovunque nonostante regole
    21+ occorrenze di style={{ nei moduli principali:

jsx
<View style={{ height: spacing.xl }} />
<View style={{ flex: homePct, backgroundColor: homeColor }} />
<View style={{ paddingHorizontal: layout.pagePadding }} />
Questo viola il principio dichiarato di usare StyleSheet e crea nuovi oggetti ad ogni render.

STATO: Da fare
SOLUZIONE APPORTATA:

15. Catch blocks vuoti o silenti
    178+ blocchi catch trovati. Molti pattern problematici:

typescript
} catch {
// ignore (SILENZIOSO)
}
} catch (\_e) {
// no-op
}
Gli errori vengono inghiottiti senza logging in almeno 15+ casi.

STATO: Da fare
SOLUZIONE APPORTATA:

16. Promise .then() invece di async/await
    12+ casi di pattern .then() misto con async/await:

typescript
loadPersistedState(key).then((persisted) => { ... })
import('@/modules/match/upcoming/compare').then((m) => ...)
supabase.auth.getSession().then(async ({ data }) => { ... })
Questo crea codice meno leggibile e rende più difficile la gestione errori.

STATO: Da fare
SOLUZIONE APPORTATA:

17. 128+ useEffect nel codebase
    Il numero di useEffect è altissimo. Alcuni screen ne hanno 3-4 consecutivi, segnale di:

Logica non fattorizzata in hooks custom
Possibili re-render non necessari
Side effects difficili da tracciare

STATO: Da fare
SOLUZIONE APPORTATA:

18. eslint-disable su exhaustive-deps
    Almeno 3 casi espliciti:

typescript
// eslint-disable-next-line react-hooks/exhaustive-deps
Questo nasconde potenziali bug di stale closures.

STATO: Da fare
SOLUZIONE APPORTATA:

15. Nome pacchetto sbagliato
    json
    "name": "test-tempo"
    Il
    package.json
    ha un nome placeholder. In un progetto di produzione questo non dovrebbe essere così.

STATO: Da fare
SOLUZIONE APPORTATA:

16. Inconsistenza linguistica
    Codice: mix italiano/inglese nei commenti
    Messaggi errore: italiani ('Supabase non configurato')
    i18n: parzialmente implementato ma con hardcoded strings

STATO: Da fare
SOLUZIONE APPORTATA:
