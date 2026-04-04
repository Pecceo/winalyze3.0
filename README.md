# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
    npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

Join our community of developers creating universal apps.

## Release Configuration Policy

- Tracked `.env.*` files are placeholders or comment-only policy files. Keep real local values in `.env.local`, and inject staging/production values through GitHub Actions or EAS environments/secrets.
- `EXPO_PUBLIC_*` variables are runtime-public once bundled, but concrete release values are intentionally not stored in git.
- The main Android manifest must not reintroduce legacy broad storage permissions without a documented release requirement.
- The only supported iOS release path for this repository is Expo/EAS via the committed `eas.json`. This repo does not support a native `ios/` release procedure.
- Details and owner-managed external dependencies are documented in [docs/codex/release-config-policy.md](docs/codex/release-config-policy.md).

## Modulo Leagues Performance – Hook `useTeamPerformance`

API principale per la schermata Performance delle leghe. Ritorna stato + azioni:

```ts
const {
   viewMode,               // 'generale' | 'casa' | 'trasferta'
   setViewMode,            // cambia modalità vista
   sortColumn, sortDirection,
   setSort,                // toggle / imposta colonna ordinamento
   selectedTeams,          // array id squadre selezionate (max 2)
   toggleTeam,             // seleziona/deseleziona rispettando limite e reset su overflow
   resetSelection,         // svuota selezione
   canCompare,             // true quando 2 squadre selezionate
   isSelected(id),         // utilità per UI
   teamStats,              // dati grezzi
   sortedTeamStats,        // dati ordinati/filtrati
   isLoading, isRefreshing,// flag stato query
   error,                  // messaggio user-facing localizzato
   errorString,            // stringa grezza sicura (debug)
   rawError,               // oggetto errore originale (può essere undefined/null)
   refetch,                // forza nuovo fetch
} = useTeamPerformance(leagueId);
```

Caratteristiche chiave:

Per stato vuoto usare il componente `EmptyState` (testID `performance-empty`).

## Scripts: policy e qualità

Questo repo usa un approccio “module-first” per lint/typecheck/test, per evitare duplicazioni e quoting complesso in `package.json`.

- `npm run module:verify -- <modulo>`
- `npm run module:lint -- <modulo>`
- `npm run module:typecheck -- <modulo>`
- Test di un modulo:
  - `npm run module:test -- <modulo>`
  - `npm run module:test -- <modulo> --force` (aggiunge `--forceExit`)

- Esegue `module:verify` su _tutti_ i moduli registrati in `scripts/module-runner.js`:
  - `npm run verify:ci`

- Esegue `module:verify` completo (lint + typecheck + test) su _tutti_ i moduli:
  - `npm run verify:ci:strict`
- `--skip-typecheck`
- `--skip-test`
- `npm run module:verify -- leagues-teams`
- `npm run module:test -- match-completed-ball-coordinates`

### Alias legacy (retrocompatibilità)

Per non rompere task VS Code/CI storiche, esistono ancora alias come `lint:homepage-duels`, `typecheck:leagues-teams`, `lint:typecheck:test:...`.
Questi alias chiamano internamente il runner `scripts/module-runner.js`.

Nota: per evitare che `package.json` esploda con centinaia di righe, gli alias vengono risolti tramite un piccolo wrapper (`scripts/module-alias.cjs`), che inoltra a `npm run module:<azione> -- <modulo>`.

### Aggiungere un nuovo modulo

1. Crea/aggiorna il tsconfig di modulo se serve (es. `tsconfig.module-<area>-<nome>.json`).
2. Registra il modulo in `scripts/module-runner.js` (chiave in kebab-case) con:
   - `eslint.args` (glob o path)
   - `tsc.args` (di solito `-p <tsconfig> --noEmit`)
   - `jest.args` (quando ci sono test)
3. (Opzionale) Aggiungi alias legacy in `package.json` se vuoi mantenere comandi “storici” per quel modulo.

```
winalyze
├─ .copilot
│  └─ todo_list.json
├─ .eslintrc.cjs
├─ .husky
│  ├─ pre-commit
│  └─ _
│     └─ husky.sh
├─ .npmrc
├─ .prettierignore
├─ .prettierrc
├─ .tmp
│  ├─ jest_0
│  │  ├─ haste-map-4e2ef450b05074da7e239b1976a2465e-156c61d4cda9a7d71f0c35a891a87507-b696acf92b830ccd564ba23207821470
│  │  ├─ jest-transform-cache-4e2ef450b05074da7e239b1976a2465e-79ef2876fae7ca75eedb2aa53dc48338
│  │  │  ├─ 00
│  │  │  │  ├─ stringifySafe_00e7dbc91e962f730abd35eac0bc4730
│  │  │  │  ├─ stringifySafe_00e7dbc91e962f730abd35eac0bc4730.map
│  │  │  │  ├─ useReleasingSharedObject_0037ee99cee41169187a863bba1ec435
│  │  │  │  └─ useReleasingSharedObject_0037ee99cee41169187a863bba1ec435.map
│  │  │  ├─ 01
│  │  │  │  ├─ browser_01b55146bd773cfa0c158e6d2c0ce379
│  │  │  │  ├─ browser_01b55146bd773cfa0c158e6d2c0ce379.map
│  │  │  │  ├─ DebuggingOverlayRegistry_0113dd73640c6f4982afd13a41f151f3
│  │  │  │  └─ DebuggingOverlayRegistry_0113dd73640c6f4982afd13a41f151f3.map
│  │  │  ├─ 02
│  │  │  │  ├─ NativePlatformConstantsIOS_020c6faf46f9d85fc7c89b3e56df1301
│  │  │  │  ├─ NativePlatformConstantsIOS_020c6faf46f9d85fc7c89b3e56df1301.map
│  │  │  │  ├─ SecureStore_02b9a85256ba650c4ad4e871525b1b0b
│  │  │  │  ├─ SecureStore_02b9a85256ba650c4ad4e871525b1b0b.map
│  │  │  │  ├─ ViewConfigIgnore_0298660b7e3a95132309ac7fceb8d5cd
│  │  │  │  └─ ViewConfigIgnore_0298660b7e3a95132309ac7fceb8d5cd.map
│  │  │  ├─ 03
│  │  │  │  ├─ errorguard_03c6eef40bf699e37651953ec3efe283
│  │  │  │  ├─ errorguard_03c6eef40bf699e37651953ec3efe283.map
│  │  │  │  ├─ EventEmitter_033188937aead3371ff90d61415fc149
│  │  │  │  ├─ EventEmitter_033188937aead3371ff90d61415fc149.map
│  │  │  │  ├─ NativeSourceCode_03bde1a14837a6a3d0900f3bf96e227e
│  │  │  │  ├─ NativeSourceCode_03bde1a14837a6a3d0900f3bf96e227e.map
│  │  │  │  ├─ ReactFabricPublicInstanceUtils_03ca072d3b2faf8bf6771dd2411170bc
│  │  │  │  ├─ ReactFabricPublicInstanceUtils_03ca072d3b2faf8bf6771dd2411170bc.map
│  │  │  │  ├─ uuidtypes_03b59d453c4e2ccc9579fcbf06139c79
│  │  │  │  └─ uuidtypes_03b59d453c4e2ccc9579fcbf06139c79.map
│  │  │  ├─ 04
│  │  │  │  ├─ codegenNativeComponent_04f41859b003dd5b7576d73148ca4316
│  │  │  │  ├─ codegenNativeComponent_04f41859b003dd5b7576d73148ca4316.map
│  │  │  │  ├─ it_04776fb914219bd75f65ff729b315181
│  │  │  │  ├─ NativeModulesProxynative_0486178ed4db687876c065ce4fc555d7
│  │  │  │  ├─ NativeModulesProxynative_0486178ed4db687876c065ce4fc555d7.map
│  │  │  │  ├─ streams_04acffde7cf89ed22f7e4fd32b9fab63
│  │  │  │  └─ streams_04acffde7cf89ed22f7e4fd32b9fab63.map
│  │  │  ├─ 05
│  │  │  │  ├─ AndroidHorizontalScrollViewNativeComponent_053f12e72d159db5ae46c56502e88fa6
│  │  │  │  ├─ AndroidHorizontalScrollViewNativeComponent_053f12e72d159db5ae46c56502e88fa6.map
│  │  │  │  ├─ NativeAnimatedValidation_05648c1461c6cd9c4d52bf4a4de08509
│  │  │  │  ├─ NativeAnimatedValidation_05648c1461c6cd9c4d52bf4a4de08509.map
│  │  │  │  ├─ sizesDiffer_056dd805c6a0d01a6bf002254cd2fb4a
│  │  │  │  ├─ sizesDiffer_056dd805c6a0d01a6bf002254cd2fb4a.map
│  │  │  │  ├─ VScrollViewNativeComponents_05e0ceece6080ef54b1fc0ce7718971a
│  │  │  │  └─ VScrollViewNativeComponents_05e0ceece6080ef54b1fc0ce7718971a.map
│  │  │  ├─ 06
│  │  │  │  ├─ Constants_065199dc891f0dbbb1a5f729e2b91cf8
│  │  │  │  ├─ Constants_065199dc891f0dbbb1a5f729e2b91cf8.map
│  │  │  │  ├─ defineLazyObjectProperty_06ff9e062a403ddec31a788f48c0bd35
│  │  │  │  ├─ defineLazyObjectProperty_06ff9e062a403ddec31a788f48c0bd35.map
│  │  │  │  ├─ EmptyState_06298ef14ed8e62531d252a616efd497
│  │  │  │  ├─ EmptyState_06298ef14ed8e62531d252a616efd497.map
│  │  │  │  ├─ ScrollContentViewNativeComponent_06d9e7996f69349762811418e7517e9f
│  │  │  │  ├─ ScrollContentViewNativeComponent_06d9e7996f69349762811418e7517e9f.map
│  │  │  │  ├─ streams_06a62d57e3d71152c525c7fe739491f1
│  │  │  │  ├─ streams_06a62d57e3d71152c525c7fe739491f1.map
│  │  │  │  ├─ usePressability_06998c34244e389ff4f445ac8800443d
│  │  │  │  └─ usePressability_06998c34244e389ff4f445ac8800443d.map
│  │  │  ├─ 07
│  │  │  │  ├─ EmptyState_07da11a30700c80a7c53f58bb104f65f
│  │  │  │  ├─ EmptyState_07da11a30700c80a7c53f58bb104f65f.map
│  │  │  │  ├─ logger_074a967fff2c2b3512bfdc7c562ee8c8
│  │  │  │  └─ logger_074a967fff2c2b3512bfdc7c562ee8c8.map
│  │  │  ├─ 08
│  │  │  │  ├─ getBallCoordinates_0807fc2dda144864eb81ad08a8c43c61
│  │  │  │  ├─ getBallCoordinates_0807fc2dda144864eb81ad08a8c43c61.map
│  │  │  │  ├─ NativePlatformConstantsIOS_084e308a6566466e87b52a0b1c27aa96
│  │  │  │  ├─ NativePlatformConstantsIOS_084e308a6566466e87b52a0b1c27aa96.map
│  │  │  │  ├─ SafeAreaView_INTERNAL_DO_NOT_USE_089ea9643f2183a9237a428fca3494a5
│  │  │  │  └─ SafeAreaView_INTERNAL_DO_NOT_USE_089ea9643f2183a9237a428fca3494a5.map
│  │  │  ├─ 09
│  │  │  │  ├─ index_09b5c9cd3c569b2a246d000b8d0ecf2d
│  │  │  │  ├─ index_09b5c9cd3c569b2a246d000b8d0ecf2d.map
│  │  │  │  ├─ jestsetup_099bf6b712c2ec3472366461c7e71d35
│  │  │  │  ├─ jestsetup_099bf6b712c2ec3472366461c7e71d35.map
│  │  │  │  ├─ processColor_09acb934006cd0dd3189974514330cdd
│  │  │  │  ├─ processColor_09acb934006cd0dd3189974514330cdd.map
│  │  │  │  ├─ reload_0932507701e61254c845b8ddef0c8ee2
│  │  │  │  ├─ reload_0932507701e61254c845b8ddef0c8ee2.map
│  │  │  │  ├─ screentest_096b832b7180ac9ad8ea45ddbebf1e6f
│  │  │  │  ├─ screentest_096b832b7180ac9ad8ea45ddbebf1e6f.map
│  │  │  │  ├─ shouldUseTurboAnimatedModule_0931d4ce606f4c9fb2b269353ba27fbc
│  │  │  │  └─ shouldUseTurboAnimatedModule_0931d4ce606f4c9fb2b269353ba27fbc.map
│  │  │  ├─ 0a
│  │  │  │  ├─ createAnimatedPropsMemoHook_0a0f348f27ec257bbaa2a5dc42216ed5
│  │  │  │  ├─ createAnimatedPropsMemoHook_0a0f348f27ec257bbaa2a5dc42216ed5.map
│  │  │  │  ├─ global_0a30853702c5c21962f2f3a7abdaa87a
│  │  │  │  ├─ global_0a30853702c5c21962f2f3a7abdaa87a.map
│  │  │  │  ├─ LoadingState_0a48a0ed1b73f28f4fe95f859f877808
│  │  │  │  ├─ LoadingState_0a48a0ed1b73f28f4fe95f859f877808.map
│  │  │  │  ├─ NativeDevSettings_0a27f623438ef022461445574e155662
│  │  │  │  ├─ NativeDevSettings_0a27f623438ef022461445574e155662.map
│  │  │  │  ├─ schemas_0a1e6c241b951bd493b5fd05bdb96bb3
│  │  │  │  ├─ schemas_0a1e6c241b951bd493b5fd05bdb96bb3.map
│  │  │  │  ├─ sha1_0a92403a6ef8a1d7970be51abf94ef7b
│  │  │  │  └─ sha1_0a92403a6ef8a1d7970be51abf94ef7b.map
│  │  │  ├─ 0b
│  │  │  │  ├─ LayoutAnimation_0b3931a2bb3eba5ff9b5b6f3e9e0beeb
│  │  │  │  ├─ LayoutAnimation_0b3931a2bb3eba5ff9b5b6f3e9e0beeb.map
│  │  │  │  ├─ register_0b60ec7b6fe8d98c07f2fe754df0d138
│  │  │  │  └─ register_0b60ec7b6fe8d98c07f2fe754df0d138.map
│  │  │  ├─ 0c
│  │  │  │  ├─ AnimatedTracking_0c79db00dae182ae908333135f0c5b7d
│  │  │  │  ├─ AnimatedTracking_0c79db00dae182ae908333135f0c5b7d.map
│  │  │  │  ├─ errors_0c2955db8c9d01a108d0acf20da8d5eb
│  │  │  │  ├─ errors_0c2955db8c9d01a108d0acf20da8d5eb.map
│  │  │  │  ├─ index_0c295559498bda9c59b0d9c1db2d63ce
│  │  │  │  ├─ index_0c295559498bda9c59b0d9c1db2d63ce.map
│  │  │  │  ├─ PermissionsHook_0c5dd67420231b47106647ccf1e3c560
│  │  │  │  ├─ PermissionsHook_0c5dd67420231b47106647ccf1e3c560.map
│  │  │  │  ├─ SoundManager_0c83c08efa92adbdd5e3fe4e97a77d74
│  │  │  │  ├─ SoundManager_0c83c08efa92adbdd5e3fe4e97a77d74.map
│  │  │  │  ├─ TextAncestorContext_0c21720dcc1d1f8b214f4847a54b289c
│  │  │  │  └─ TextAncestorContext_0c21720dcc1d1f8b214f4847a54b289c.map
│  │  │  ├─ 0d
│  │  │  │  ├─ bytesToUuid_0d19293b1af6fdf8caa987ab457362f1
│  │  │  │  ├─ bytesToUuid_0d19293b1af6fdf8caa987ab457362f1.map
│  │  │  │  ├─ matricesDiffer_0dc37a367fa53d3c4eab1f59ef8ad673
│  │  │  │  ├─ matricesDiffer_0dc37a367fa53d3c4eab1f59ef8ad673.map
│  │  │  │  ├─ NativeModule_0d58b903d7481de49258a63e97a4ae76
│  │  │  │  ├─ NativeModule_0d58b903d7481de49258a63e97a4ae76.map
│  │  │  │  ├─ ScrollViewContext_0d42e6c023578e7dc28cd572608aa3a3
│  │  │  │  ├─ ScrollViewContext_0d42e6c023578e7dc28cd572608aa3a3.map
│  │  │  │  ├─ TouchableOpacity_0df985fdd45b4e43612584c18b03d8cb
│  │  │  │  └─ TouchableOpacity_0df985fdd45b4e43612584c18b03d8cb.map
│  │  │  ├─ 0e
│  │  │  │  ├─ ImageUtils_0e0494a1c24e3013c112aac532a9e571
│  │  │  │  └─ ImageUtils_0e0494a1c24e3013c112aac532a9e571.map
│  │  │  ├─ 0f
│  │  │  │  ├─ EventEmitter_0fb2936c7f7d6e14146d2a5be0dbe86b
│  │  │  │  ├─ EventEmitter_0fb2936c7f7d6e14146d2a5be0dbe86b.map
│  │  │  │  ├─ installGlobal_0fd86303fd3cfebe784f0832f7444b0d
│  │  │  │  ├─ installGlobal_0fd86303fd3cfebe784f0832f7444b0d.map
│  │  │  │  ├─ RootTag_0f3bccc223261d0c007facf68fdf9376
│  │  │  │  └─ RootTag_0f3bccc223261d0c007facf68fdf9376.map
│  │  │  ├─ 10
│  │  │  │  ├─ CoreModule_10d8c81d5cd49c3747bc41331eeda8fd
│  │  │  │  ├─ CoreModule_10d8c81d5cd49c3747bc41331eeda8fd.map
│  │  │  │  ├─ indexweb_105d87ae811ce7f0f1625a9dda3af7e2
│  │  │  │  ├─ indexweb_105d87ae811ce7f0f1625a9dda3af7e2.map
│  │  │  │  ├─ index_1098b9526a6109b1cea583c75b0817c3
│  │  │  │  ├─ index_1098b9526a6109b1cea583c75b0817c3.map
│  │  │  │  ├─ NativeAnimatedTurboModule_1068c1586e7341b51140a53a07bd1b48
│  │  │  │  ├─ NativeAnimatedTurboModule_1068c1586e7341b51140a53a07bd1b48.map
│  │  │  │  ├─ NativeModules_1067b75c4cad878e215f7f13b260eed2
│  │  │  │  ├─ NativeModules_1067b75c4cad878e215f7f13b260eed2.map
│  │  │  │  ├─ useSubscribeToDebuggingOverlayRegistry_1083904b027909811e8aab6d110dc512
│  │  │  │  ├─ useSubscribeToDebuggingOverlayRegistry_1083904b027909811e8aab6d110dc512.map
│  │  │  │  ├─ v35_108aaca11bc70d9c42e383b6b1773b99
│  │  │  │  └─ v35_108aaca11bc70d9c42e383b6b1773b99.map
│  │  │  ├─ 11
│  │  │  │  ├─ installGlobal_114767bd6f5856700a3d389297532f41
│  │  │  │  ├─ installGlobal_114767bd6f5856700a3d389297532f41.map
│  │  │  │  ├─ LogBoxData_11e27731010dfa44821984e0ee27a10a
│  │  │  │  └─ LogBoxData_11e27731010dfa44821984e0ee27a10a.map
│  │  │  ├─ 12
│  │  │  │  ├─ EventEmitter_12af1ae56560d1b0f74b733a5aa7c5dd
│  │  │  │  ├─ EventEmitter_12af1ae56560d1b0f74b733a5aa7c5dd.map
│  │  │  │  ├─ ExpoSecureStore_12cf2a8ebc05692c2fdd63d9b4dccba2
│  │  │  │  ├─ ExpoSecureStore_12cf2a8ebc05692c2fdd63d9b4dccba2.map
│  │  │  │  ├─ NativeKeyboardObserver_124374f9e5bd0d0552559854a964fcfa
│  │  │  │  ├─ NativeKeyboardObserver_124374f9e5bd0d0552559854a964fcfa.map
│  │  │  │  ├─ requireNativeModule_12610a9d8606e81417afa77e15f09991
│  │  │  │  ├─ requireNativeModule_12610a9d8606e81417afa77e15f09991.map
│  │  │  │  ├─ runtimenative_1298c0125f08241b920ad9584e7ce367
│  │  │  │  ├─ runtimenative_1298c0125f08241b920ad9584e7ce367.map
│  │  │  │  ├─ streams_127fe3a7da5769c898d47a6133f5dfeb
│  │  │  │  └─ streams_127fe3a7da5769c898d47a6133f5dfeb.map
│  │  │  ├─ 13
│  │  │  │  ├─ MockNativeMethods_13b0dfb87a4cf86fd3c875d0eb8207a1
│  │  │  │  ├─ MockNativeMethods_13b0dfb87a4cf86fd3c875d0eb8207a1.map
│  │  │  │  ├─ SharedObject_1325b158aafc05a2729d685efe160630
│  │  │  │  ├─ SharedObject_1325b158aafc05a2729d685efe160630.map
│  │  │  │  ├─ useShotDetailstest_138294eb996cc62a1f32422d2429a1ac
│  │  │  │  └─ useShotDetailstest_138294eb996cc62a1f32422d2429a1ac.map
│  │  │  ├─ 14
│  │  │  │  ├─ AnimatedEvent_140c6edacf334b7334fa4f66757cdb2c
│  │  │  │  ├─ AnimatedEvent_140c6edacf334b7334fa4f66757cdb2c.map
│  │  │  │  ├─ index_140161b0f0e4a8d887f04bd5f7ccd67d
│  │  │  │  ├─ index_140161b0f0e4a8d887f04bd5f7ccd67d.map
│  │  │  │  ├─ index_140810e19f27bc87a260740a2f9aed42
│  │  │  │  ├─ index_140810e19f27bc87a260740a2f9aed42.map
│  │  │  │  ├─ index_1416b23890d17d55b824b0e5fc35fc8e
│  │  │  │  ├─ index_1416b23890d17d55b824b0e5fc35fc8e.map
│  │  │  │  ├─ Platformios_14f29600d8c3d58281f5c8313d9849c4
│  │  │  │  ├─ Platformios_14f29600d8c3d58281f5c8313d9849c4.map
│  │  │  │  ├─ RCTSafeAreaViewNativeComponent_147affcf3a1fcaa54baa161ca31448bf
│  │  │  │  └─ RCTSafeAreaViewNativeComponent_147affcf3a1fcaa54baa161ca31448bf.map
│  │  │  ├─ 15
│  │  │  │  ├─ AccessibilityInfo_15bd279613a5603d214d47e6e8b18c60
│  │  │  │  ├─ AccessibilityInfo_15bd279613a5603d214d47e6e8b18c60.map
│  │  │  │  ├─ ErrorHandlers_151a62e070a7fde2ead4c5c41f940b0a
│  │  │  │  └─ ErrorHandlers_151a62e070a7fde2ead4c5c41f940b0a.map
│  │  │  ├─ 16
│  │  │  │  ├─ TextNativeComponent_1636b6d6eed0b55ccd2ce2621c077a6b
│  │  │  │  ├─ TextNativeComponent_1636b6d6eed0b55ccd2ce2621c077a6b.map
│  │  │  │  ├─ usePlansspec_16f98201802cb7c59dedb7eaa691c781
│  │  │  │  └─ usePlansspec_16f98201802cb7c59dedb7eaa691c781.map
│  │  │  ├─ 17
│  │  │  │  ├─ InteractionManager_17a7cc3c77238349cfe6961a160dc635
│  │  │  │  ├─ InteractionManager_17a7cc3c77238349cfe6961a160dc635.map
│  │  │  │  ├─ SharedRef_1718b947166679161893d4053489affe
│  │  │  │  ├─ SharedRef_1718b947166679161893d4053489affe.map
│  │  │  │  ├─ TeamOverviewTabScreen_175c25d6946cd44066ead2d8cd274fb4
│  │  │  │  └─ TeamOverviewTabScreen_175c25d6946cd44066ead2d8cd274fb4.map
│  │  │  ├─ 18
│  │  │  │  ├─ PressabilityPerformanceEventEmitter_1836d232c562236b5c9d0581ad83b9b4
│  │  │  │  ├─ PressabilityPerformanceEventEmitter_1836d232c562236b5c9d0581ad83b9b4.map
│  │  │  │  ├─ ReactNativePrivateInterface_18fea6698e160f4faf0bd4754fed9a89
│  │  │  │  ├─ ReactNativePrivateInterface_18fea6698e160f4faf0bd4754fed9a89.map
│  │  │  │  ├─ SafeAreatypes_18fce727285c1092101b11afff37095e
│  │  │  │  ├─ SafeAreatypes_18fce727285c1092101b11afff37095e.map
│  │  │  │  ├─ useMergeRefs_18cad270c399081ebc604e5ae63a7a4d
│  │  │  │  └─ useMergeRefs_18cad270c399081ebc604e5ae63a7a4d.map
│  │  │  ├─ 19
│  │  │  │  ├─ parseHermesStack_19349aa215ba9ecf5268efa15b024c5b
│  │  │  │  ├─ parseHermesStack_19349aa215ba9ecf5268efa15b024c5b.map
│  │  │  │  ├─ processAspectRatio_190cd8e04eb826fe46745133a3a1d1d1
│  │  │  │  └─ processAspectRatio_190cd8e04eb826fe46745133a3a1d1d1.map
│  │  │  ├─ 1a
│  │  │  │  ├─ teamStats_1af415464e02d251d97b54400e3a8054
│  │  │  │  ├─ teamStats_1af415464e02d251d97b54400e3a8054.map
│  │  │  │  ├─ teams_1af05603737eceb27cc418285029d8e9
│  │  │  │  ├─ teams_1af05603737eceb27cc418285029d8e9.map
│  │  │  │  ├─ useTeamsByLeague_1a141cd83a782f00f17efe24a646ffbf
│  │  │  │  ├─ useTeamsByLeague_1a141cd83a782f00f17efe24a646ffbf.map
│  │  │  │  ├─ ViewNativeComponent_1a38431e2ec10f1e639b4e04db65c984
│  │  │  │  └─ ViewNativeComponent_1a38431e2ec10f1e639b4e04db65c984.map
│  │  │  ├─ 1b
│  │  │  │  ├─ createAnimatedPropsHook_1bd7a9a76aead6453d5b3a18ac2b6073
│  │  │  │  ├─ createAnimatedPropsHook_1bd7a9a76aead6453d5b3a18ac2b6073.map
│  │  │  │  ├─ LogBoxButton_1b1f041d6c731a10fbc74f6da252f88d
│  │  │  │  └─ LogBoxButton_1b1f041d6c731a10fbc74f6da252f88d.map
│  │  │  ├─ 1c
│  │  │  │  ├─ en_1cddbe9978108808e4698c9d53cc1e06
│  │  │  │  ├─ index_1ca0408a0bdc1b09b72a4378ee085edb
│  │  │  │  ├─ index_1ca0408a0bdc1b09b72a4378ee085edb.map
│  │  │  │  ├─ NativeLogBox_1cd8fc13d3393dab463c62b19bd815d6
│  │  │  │  ├─ NativeLogBox_1cd8fc13d3393dab463c62b19bd815d6.map
│  │  │  │  ├─ runtimenative_1c34dd1e45feaae0107fc8f2775ebb7e
│  │  │  │  ├─ runtimenative_1c34dd1e45feaae0107fc8f2775ebb7e.map
│  │  │  │  ├─ Systrace_1c162686e2eba4434ebdd2ebf6068fe3
│  │  │  │  └─ Systrace_1c162686e2eba4434ebdd2ebf6068fe3.map
│  │  │  ├─ 1d
│  │  │  │  ├─ ErrorView_1d599b173aa11ce9893178d86c742fb7
│  │  │  │  ├─ ErrorView_1d599b173aa11ce9893178d86c742fb7.map
│  │  │  │  ├─ registerWebModule_1d1102da6a443518f8a20e4a315f334a
│  │  │  │  ├─ registerWebModule_1d1102da6a443518f8a20e4a315f334a.map
│  │  │  │  ├─ useBallCoordinates_1d3d5e99f340908c02cd6c337a2055bc
│  │  │  │  └─ useBallCoordinates_1d3d5e99f340908c02cd6c337a2055bc.map
│  │  │  ├─ 1e
│  │  │  │  ├─ dangerousinternal_1e8b54a430cfddfeeccd9f1471644227
│  │  │  │  ├─ dangerousinternal_1e8b54a430cfddfeeccd9f1471644227.map
│  │  │  │  ├─ Platformios_1e03349893b24ac62fbbfd7231b642a2
│  │  │  │  └─ Platformios_1e03349893b24ac62fbbfd7231b642a2.map
│  │  │  ├─ 1f
│  │  │  │  ├─ client_1fc595b73a0683d817c30de8579679fd
│  │  │  │  ├─ client_1fc595b73a0683d817c30de8579679fd.map
│  │  │  │  ├─ ExpoSecureStore_1f527353b4906c089529b3e3cb0c24eb
│  │  │  │  ├─ ExpoSecureStore_1f527353b4906c089529b3e3cb0c24eb.map
│  │  │  │  ├─ LogBoxNotificationDismissButton_1f89f5dbde7c39ec2e57ca63882623f7
│  │  │  │  ├─ LogBoxNotificationDismissButton_1f89f5dbde7c39ec2e57ca63882623f7.map
│  │  │  │  ├─ ScrollViewNativeComponent_1fbec82c415bda028bfb600611f571bb
│  │  │  │  ├─ ScrollViewNativeComponent_1fbec82c415bda028bfb600611f571bb.map
│  │  │  │  ├─ StyleSheet_1f35c72cacc163db545f984dbeefc678
│  │  │  │  └─ StyleSheet_1f35c72cacc163db545f984dbeefc678.map
│  │  │  ├─ 20
│  │  │  │  ├─ index_20ee790e5d2e7baf1cec7c899c00f49a
│  │  │  │  ├─ index_20ee790e5d2e7baf1cec7c899c00f49a.map
│  │  │  │  ├─ SpringAnimation_20d6041faf0c086347ca56b771e570db
│  │  │  │  └─ SpringAnimation_20d6041faf0c086347ca56b771e570db.map
│  │  │  ├─ 21
│  │  │  │  ├─ EventEmitter_21026299134edd5b92fb7e3a03da999b
│  │  │  │  ├─ EventEmitter_21026299134edd5b92fb7e3a03da999b.map
│  │  │  │  ├─ groupByspec_2151b5688738294cf3d96e8a08d0e408
│  │  │  │  ├─ groupByspec_2151b5688738294cf3d96e8a08d0e408.map
│  │  │  │  ├─ LoadingState_210e10a474316642b777cc28323630a0
│  │  │  │  ├─ LoadingState_210e10a474316642b777cc28323630a0.map
│  │  │  │  ├─ pathsupport_21fe8a3098ea29432e70eb594f149d3f
│  │  │  │  ├─ pathsupport_21fe8a3098ea29432e70eb594f149d3f.map
│  │  │  │  ├─ PlanCard_214a81a20fd0b07902a45ee14f49f9f5
│  │  │  │  └─ PlanCard_214a81a20fd0b07902a45ee14f49f9f5.map
│  │  │  ├─ 22
│  │  │  │  ├─ Animation_2218c0df5344321d731812c6bc1fde99
│  │  │  │  ├─ Animation_2218c0df5344321d731812c6bc1fde99.map
│  │  │  │  ├─ EventEmitter_22742a4fb239e58be2924572b89b27a5
│  │  │  │  ├─ EventEmitter_22742a4fb239e58be2924572b89b27a5.map
│  │  │  │  ├─ EventEmitter_227820136ff6d1b28ef804d112168d60
│  │  │  │  ├─ EventEmitter_227820136ff6d1b28ef804d112168d60.map
│  │  │  │  ├─ index_22ac1e21d0bf36b2923d2c3961ab5b1a
│  │  │  │  ├─ index_22ac1e21d0bf36b2923d2c3961ab5b1a.map
│  │  │  │  ├─ ui_22fc61b7dde8923f1495f18f25d68645
│  │  │  │  └─ ui_22fc61b7dde8923f1495f18f25d68645.map
│  │  │  ├─ 23
│  │  │  │  ├─ ShotDetailsModal_233abed5eb363c5e460cb655050a64a2
│  │  │  │  ├─ ShotDetailsModal_233abed5eb363c5e460cb655050a64a2.map
│  │  │  │  ├─ TextInput_231a322710cbd0acfa70b6e52066af75
│  │  │  │  ├─ TextInput_231a322710cbd0acfa70b6e52066af75.map
│  │  │  │  ├─ TurboModuleToExpoModuleProxynative_236f0722a2d647017cfd6a2414e645c6
│  │  │  │  └─ TurboModuleToExpoModuleProxynative_236f0722a2d647017cfd6a2414e645c6.map
│  │  │  ├─ 24
│  │  │  │  ├─ codegenNativeComponent_24817e7581bd2b95740c1a25ddb662a2
│  │  │  │  ├─ codegenNativeComponent_24817e7581bd2b95740c1a25ddb662a2.map
│  │  │  │  ├─ dangerousinternal_24be6f2a0818b499d00a090c349f1deb
│  │  │  │  ├─ dangerousinternal_24be6f2a0818b499d00a090c349f1deb.map
│  │  │  │  ├─ DebuggingOverlay_24e9a95ddd5882dc8099ea5fb42ee2a9
│  │  │  │  ├─ DebuggingOverlay_24e9a95ddd5882dc8099ea5fb42ee2a9.map
│  │  │  │  ├─ indexweb_2420b109d64bbe77e5fe09eea4c657bd
│  │  │  │  ├─ indexweb_2420b109d64bbe77e5fe09eea4c657bd.map
│  │  │  │  ├─ LoadingState_2469f6a2846627bdaf1d2f236b0c7e67
│  │  │  │  ├─ LoadingState_2469f6a2846627bdaf1d2f236b0c7e67.map
│  │  │  │  ├─ normalizeColor_2415329460ecd9ca3181cd10120dc234
│  │  │  │  ├─ normalizeColor_2415329460ecd9ca3181cd10120dc234.map
│  │  │  │  ├─ v35_24124d916d99d83f29c33881cf5fae58
│  │  │  │  └─ v35_24124d916d99d83f29c33881cf5fae58.map
│  │  │  ├─ 25
│  │  │  │  ├─ NativeFrameRateLogger_25d5e94377553f3dce1dab6c82764b35
│  │  │  │  ├─ NativeFrameRateLogger_25d5e94377553f3dce1dab6c82764b35.map
│  │  │  │  ├─ setup_25c175c6d546d6c974a109062fbbcf73
│  │  │  │  ├─ setup_25c175c6d546d6c974a109062fbbcf73.map
│  │  │  │  ├─ View_25c32d55605ec9262f13a31758d2a07a
│  │  │  │  └─ View_25c32d55605ec9262f13a31758d2a07a.map
│  │  │  ├─ 26
│  │  │  │  ├─ composeStyles_26517a83878a81e4140e3449f9d8843e
│  │  │  │  ├─ composeStyles_26517a83878a81e4140e3449f9d8843e.map
│  │  │  │  ├─ en_2657b893694e4ff6bb25c30d871440f8
│  │  │  │  ├─ en_265d213d8b28c73d85d22cd3cffe59cc
│  │  │  │  ├─ global_26ea00182e2d2d560129d0479a3a6055
│  │  │  │  ├─ global_26ea00182e2d2d560129d0479a3a6055.map
│  │  │  │  ├─ NativeAnimatedAllowlist_26abdb4f20c1b5451ed2d160d3d32796
│  │  │  │  └─ NativeAnimatedAllowlist_26abdb4f20c1b5451ed2d160d3d32796.map
│  │  │  ├─ 27
│  │  │  │  ├─ jestsetup_272be359698cb301ae508ae232cdfb7c
│  │  │  │  ├─ jestsetup_272be359698cb301ae508ae232cdfb7c.map
│  │  │  │  ├─ NativeModules_27ceb891eb59e122efc0dfa01df28ea4
│  │  │  │  ├─ NativeModules_27ceb891eb59e122efc0dfa01df28ea4.map
│  │  │  │  ├─ PixelRatio_27fbe278d47ba8210a9516e370ba23e4
│  │  │  │  ├─ PixelRatio_27fbe278d47ba8210a9516e370ba23e4.map
│  │  │  │  ├─ queryKeys_27f03b5a2aee9f756dda1ec212b0316a
│  │  │  │  ├─ queryKeys_27f03b5a2aee9f756dda1ec212b0316a.map
│  │  │  │  ├─ TextInput_27ee3f2a8c084363d818bee078846a7a
│  │  │  │  └─ TextInput_27ee3f2a8c084363d818bee078846a7a.map
│  │  │  ├─ 28
│  │  │  │  ├─ AndroidSwitchNativeComponent_286e4976b9c6bcbcd2dc89e378f2e6dd
│  │  │  │  ├─ AndroidSwitchNativeComponent_286e4976b9c6bcbcd2dc89e378f2e6dd.map
│  │  │  │  ├─ index_28b48a524f5a5ae6c815bbc6b5328c71
│  │  │  │  ├─ index_28b48a524f5a5ae6c815bbc6b5328c71.map
│  │  │  │  ├─ MatchBallCoordinatesTabScreen_280f41529311b851a50dd7d9ba95d6e5
│  │  │  │  ├─ MatchBallCoordinatesTabScreen_280f41529311b851a50dd7d9ba95d6e5.map
│  │  │  │  ├─ NativeI18nManager_284e2b70e02b88402a94387743186983
│  │  │  │  ├─ NativeI18nManager_284e2b70e02b88402a94387743186983.map
│  │  │  │  ├─ NativeViewManagerAdapternative_28b54ad5cb3df806132406cfb691e4f7
│  │  │  │  ├─ NativeViewManagerAdapternative_28b54ad5cb3df806132406cfb691e4f7.map
│  │  │  │  ├─ splitLayoutProps_28c9d5799a7ea2015a0d12108a8234fe
│  │  │  │  └─ splitLayoutProps_28c9d5799a7ea2015a0d12108a8234fe.map
│  │  │  ├─ 29
│  │  │  │  ├─ ErrorHandlers_29172e3338883516b992deaa20d08162
│  │  │  │  ├─ ErrorHandlers_29172e3338883516b992deaa20d08162.map
│  │  │  │  ├─ index_2940da5731856ef38b0b42181e964355
│  │  │  │  ├─ index_2940da5731856ef38b0b42181e964355.map
│  │  │  │  ├─ Keyboard_292ffc7aae4beec4cf5b0d0ae9f26c1d
│  │  │  │  ├─ Keyboard_292ffc7aae4beec4cf5b0d0ae9f26c1d.map
│  │  │  │  ├─ processColor_29264e876b3ef2a87b2b93b7bca3307a
│  │  │  │  ├─ processColor_29264e876b3ef2a87b2b93b7bca3307a.map
│  │  │  │  ├─ ViewConfig_29cb2e4441fbbee0323f0f3b516efc7d
│  │  │  │  └─ ViewConfig_29cb2e4441fbbee0323f0f3b516efc7d.map
│  │  │  ├─ 2a
│  │  │  │  ├─ ImageAnalyticsTagContext_2a00b2386f57fade1d9167a461db7ddc
│  │  │  │  └─ ImageAnalyticsTagContext_2a00b2386f57fade1d9167a461db7ddc.map
│  │  │  ├─ 2b
│  │  │  │  ├─ AndroidSwitchNativeComponent_2bb041f77b54147730c395a066938632
│  │  │  │  ├─ AndroidSwitchNativeComponent_2bb041f77b54147730c395a066938632.map
│  │  │  │  ├─ fixturesspec_2b0724c2866824fd36f515315a151721
│  │  │  │  ├─ fixturesspec_2b0724c2866824fd36f515315a151721.map
│  │  │  │  ├─ I18nManager_2bcd9381f8d710b71033684f8d76bbe4
│  │  │  │  ├─ I18nManager_2bcd9381f8d710b71033684f8d76bbe4.map
│  │  │  │  ├─ reactnativeenv_2b261d96a234b010caa76d9a75343400
│  │  │  │  ├─ reactnativeenv_2b261d96a234b010caa76d9a75343400.map
│  │  │  │  ├─ ReactNativeFeatureFlags_2b79f9a3e5ec5d2f51b512ed2f9d4756
│  │  │  │  ├─ ReactNativeFeatureFlags_2b79f9a3e5ec5d2f51b512ed2f9d4756.map
│  │  │  │  ├─ uuidtypes_2b76e8353fe4ffc24339c78fbd74c3dc
│  │  │  │  └─ uuidtypes_2b76e8353fe4ffc24339c78fbd74c3dc.map
│  │  │  ├─ 2c
│  │  │  │  ├─ ActivityIndicator_2c6ac2c1660a45f10e26d9df5bf3a2f2
│  │  │  │  ├─ ActivityIndicator_2c6ac2c1660a45f10e26d9df5bf3a2f2.map
│  │  │  │  ├─ bytesToUuid_2c38a455ccb51085eefc4a5a74fb5e61
│  │  │  │  ├─ bytesToUuid_2c38a455ccb51085eefc4a5a74fb5e61.map
│  │  │  │  ├─ dangerousinternal_2c05ea106b2ad8cbf5e0fd6140ccd249
│  │  │  │  ├─ dangerousinternal_2c05ea106b2ad8cbf5e0fd6140ccd249.map
│  │  │  │  ├─ Refs_2cd00961602f0fd24a59c9e7d6c63fcb
│  │  │  │  └─ Refs_2cd00961602f0fd24a59c9e7d6c63fcb.map
│  │  │  ├─ 2d
│  │  │  │  ├─ DebuggingOverlay_2d3b72197e62fc184749a9216e52fc90
│  │  │  │  ├─ DebuggingOverlay_2d3b72197e62fc184749a9216e52fc90.map
│  │  │  │  ├─ NativeI18nManager_2d855c99cbd0d2c5c140d27c6a1cfd1b
│  │  │  │  ├─ NativeI18nManager_2d855c99cbd0d2c5c140d27c6a1cfd1b.map
│  │  │  │  ├─ NativeModule_2d1df17107df90c412a7b21bac9e86f5
│  │  │  │  ├─ NativeModule_2d1df17107df90c412a7b21bac9e86f5.map
│  │  │  │  ├─ useLeaguesList_2db5fde52bb219d019364ea194106bf7
│  │  │  │  ├─ useLeaguesList_2db5fde52bb219d019364ea194106bf7.map
│  │  │  │  ├─ ViewConfig_2d2b9eab4be534a2af6dc17ec28fb431
│  │  │  │  └─ ViewConfig_2d2b9eab4be534a2af6dc17ec28fb431.map
│  │  │  ├─ 2e
│  │  │  │  ├─ NativeFrameRateLogger_2e6ab0c24c1b255e9ad547eb31939db4
│  │  │  │  ├─ NativeFrameRateLogger_2e6ab0c24c1b255e9ad547eb31939db4.map
│  │  │  │  ├─ NativeSourceCode_2e32ae04e8d4de1ef0cce599559646c5
│  │  │  │  ├─ NativeSourceCode_2e32ae04e8d4de1ef0cce599559646c5.map
│  │  │  │  ├─ ScrollViewNativeComponent_2e074211da1325bde6d535018a031b11
│  │  │  │  └─ ScrollViewNativeComponent_2e074211da1325bde6d535018a031b11.map
│  │  │  ├─ 2f
│  │  │  │  ├─ EventEmitter_2f45c476dd8d5d030f3c9ce0c60ac79b
│  │  │  │  ├─ EventEmitter_2f45c476dd8d5d030f3c9ce0c60ac79b.map
│  │  │  │  ├─ fixtures_2faa95946eac1a8279a5fc4530a3a99d
│  │  │  │  ├─ fixtures_2faa95946eac1a8279a5fc4530a3a99d.map
│  │  │  │  ├─ NativeKeyboardObserver_2f792aac4e83c97137dc671b0a7c0569
│  │  │  │  ├─ NativeKeyboardObserver_2f792aac4e83c97137dc671b0a7c0569.map
│  │  │  │  ├─ NativeReactNativeFeatureFlags_2ff90828745fc2a432f795dcdb3c78b2
│  │  │  │  ├─ NativeReactNativeFeatureFlags_2ff90828745fc2a432f795dcdb3c78b2.map
│  │  │  │  ├─ registerCallableModule_2f39fdf15e467910327b3fe46e061838
│  │  │  │  ├─ registerCallableModule_2f39fdf15e467910327b3fe46e061838.map
│  │  │  │  ├─ sha1_2f3969cbbe0d7360555bc658070cf06f
│  │  │  │  ├─ sha1_2f3969cbbe0d7360555bc658070cf06f.map
│  │  │  │  ├─ UIManager_2f8ab31fc03526910fd45c5734c26396
│  │  │  │  ├─ UIManager_2f8ab31fc03526910fd45c5734c26396.map
│  │  │  │  ├─ UTFSequence_2fad37a6e31d011e09ba95fed1dbaffd
│  │  │  │  └─ UTFSequence_2fad37a6e31d011e09ba95fed1dbaffd.map
│  │  │  ├─ 30
│  │  │  │  ├─ deepFreezeAndThrowOnMutationInDev_30bba3f58969cd9a9c7df6128a341002
│  │  │  │  ├─ deepFreezeAndThrowOnMutationInDev_30bba3f58969cd9a9c7df6128a341002.map
│  │  │  │  ├─ NativeSoundManager_30c67c28611f2190ac5e163bbd04ef48
│  │  │  │  └─ NativeSoundManager_30c67c28611f2190ac5e163bbd04ef48.map
│  │  │  ├─ 31
│  │  │  │  ├─ TurboModuleRegistry_3139bd1514f88aa4c1fde7c1483a445e
│  │  │  │  └─ TurboModuleRegistry_3139bd1514f88aa4c1fde7c1483a445e.map
│  │  │  ├─ 32
│  │  │  │  ├─ NativeModalManager_3266ccc488b05684f04e58fa33ccc6d1
│  │  │  │  ├─ NativeModalManager_3266ccc488b05684f04e58fa33ccc6d1.map
│  │  │  │  ├─ queryKeys_3208e39ee6ed463644787f03a49c9c44
│  │  │  │  └─ queryKeys_3208e39ee6ed463644787f03a49c9c44.map
│  │  │  ├─ 33
│  │  │  │  ├─ AnimatedEvent_33fc5345d3fe7da8596dffa90108f38a
│  │  │  │  ├─ AnimatedEvent_33fc5345d3fe7da8596dffa90108f38a.map
│  │  │  │  ├─ insetsDiffer_334cba7e80c6670febe1c0fdd971fded
│  │  │  │  ├─ insetsDiffer_334cba7e80c6670febe1c0fdd971fded.map
│  │  │  │  ├─ NativeSourceCode_33aa6962be27c853c72f5693cf74fbb9
│  │  │  │  ├─ NativeSourceCode_33aa6962be27c853c72f5693cf74fbb9.map
│  │  │  │  ├─ SharedObject_33d226b038b3bd87d80c0daf573c19ad
│  │  │  │  ├─ SharedObject_33d226b038b3bd87d80c0daf573c19ad.map
│  │  │  │  ├─ StyleSheetExports_33d10008628acd8428b833d2d7454498
│  │  │  │  └─ StyleSheetExports_33d10008628acd8428b833d2d7454498.map
│  │  │  ├─ 34
│  │  │  │  ├─ ImageViewNativeComponent_34305b748563c72061c8ae92a9a8fafb
│  │  │  │  ├─ ImageViewNativeComponent_34305b748563c72061c8ae92a9a8fafb.map
│  │  │  │  ├─ NativeSourceCode_349215fed5a3c9ff1fc384188da73472
│  │  │  │  ├─ NativeSourceCode_349215fed5a3c9ff1fc384188da73472.map
│  │  │  │  ├─ parseErrorStack_3434caab9f16678de211da682dd2f5f2
│  │  │  │  ├─ parseErrorStack_3434caab9f16678de211da682dd2f5f2.map
│  │  │  │  ├─ processFilter_348f918c3a6a5a6ad4ae6470a1558937
│  │  │  │  ├─ processFilter_348f918c3a6a5a6ad4ae6470a1558937.map
│  │  │  │  ├─ processTransformOrigin_34db0c23108c7c25ff0b1881d6067a6d
│  │  │  │  ├─ processTransformOrigin_34db0c23108c7c25ff0b1881d6067a6d.map
│  │  │  │  ├─ Rect_3423b6759d18534d9e28a40b624cdd67
│  │  │  │  ├─ Rect_3423b6759d18534d9e28a40b624cdd67.map
│  │  │  │  ├─ warnOnce_34199a30f18cb18867cd79660ae78889
│  │  │  │  └─ warnOnce_34199a30f18cb18867cd79660ae78889.map
│  │  │  ├─ 35
│  │  │  │  ├─ Modal_3515acc9b463de2ec8505166b3cb87f1
│  │  │  │  ├─ Modal_3515acc9b463de2ec8505166b3cb87f1.map
│  │  │  │  ├─ RCTModalHostViewNativeComponent_35c9448fcba1544f703cc5efa29e95e9
│  │  │  │  ├─ RCTModalHostViewNativeComponent_35c9448fcba1544f703cc5efa29e95e9.map
│  │  │  │  ├─ ReactNative_35c924fae28ab665553d62599a39d3c4
│  │  │  │  ├─ ReactNative_35c924fae28ab665553d62599a39d3c4.map
│  │  │  │  ├─ Rect_35aff312918db4f8418b98a501139751
│  │  │  │  └─ Rect_35aff312918db4f8418b98a501139751.map
│  │  │  ├─ 37
│  │  │  │  ├─ index_3781d19ab308a25efef844e1a3de5927
│  │  │  │  ├─ index_3781d19ab308a25efef844e1a3de5927.map
│  │  │  │  ├─ index_37de8c4c92a51dffea78715ff89700d0
│  │  │  │  ├─ index_37de8c4c92a51dffea78715ff89700d0.map
│  │  │  │  ├─ logger_37b8d68e1fa5f06e4dfbcb7d483e963a
│  │  │  │  └─ logger_37b8d68e1fa5f06e4dfbcb7d483e963a.map
│  │  │  ├─ 38
│  │  │  │  ├─ createAnimatedComponent_382f76a0184c57d868c7e9a55c79d878
│  │  │  │  ├─ createAnimatedComponent_382f76a0184c57d868c7e9a55c79d878.map
│  │  │  │  ├─ Image_384c8ca81da991c625b5798d03a8f311
│  │  │  │  ├─ Image_384c8ca81da991c625b5798d03a8f311.map
│  │  │  │  ├─ LogBoxNotification_38acf5cbef8d9f27df21e982af235214
│  │  │  │  ├─ LogBoxNotification_38acf5cbef8d9f27df21e982af235214.map
│  │  │  │  ├─ warnOnce_38393be0a0845c3430c9043b5f4de9b5
│  │  │  │  └─ warnOnce_38393be0a0845c3430c9043b5f4de9b5.map
│  │  │  ├─ 39
│  │  │  │  ├─ dangerousinternal_39836ee089f0f0912928c45333237f0f
│  │  │  │  ├─ dangerousinternal_39836ee089f0f0912928c45333237f0f.map
│  │  │  │  ├─ ReactNativeStyleAttributes_3920a0488566c190258dc765c5e69d90
│  │  │  │  ├─ ReactNativeStyleAttributes_3920a0488566c190258dc765c5e69d90.map
│  │  │  │  ├─ ShotLegend_39141a118c38a9d369841b00c2cfc33c
│  │  │  │  ├─ ShotLegend_39141a118c38a9d369841b00c2cfc33c.map
│  │  │  │  ├─ uuidtypes_392f82329905f9708591fb23c9b286cc
│  │  │  │  ├─ uuidtypes_392f82329905f9708591fb23c9b286cc.map
│  │  │  │  ├─ ViewNativeComponent_39ef569a90f11e87a3b1f59694ef2817
│  │  │  │  └─ ViewNativeComponent_39ef569a90f11e87a3b1f59694ef2817.map
│  │  │  ├─ 3b
│  │  │  │  ├─ LoadingState_3b1bbcc2cba9e70c90c83a396007e9f4
│  │  │  │  ├─ LoadingState_3b1bbcc2cba9e70c90c83a396007e9f4.map
│  │  │  │  ├─ useMatchdayMatcheserrorstest_3b5517b5db1183ed4610611b292ab779
│  │  │  │  └─ useMatchdayMatcheserrorstest_3b5517b5db1183ed4610611b292ab779.map
│  │  │  ├─ 3c
│  │  │  │  ├─ AnimatedObject_3c93091dddfc50fb9651ca31c630ddd1
│  │  │  │  ├─ AnimatedObject_3c93091dddfc50fb9651ca31c630ddd1.map
│  │  │  │  ├─ DecayAnimation_3c0c8eea1035f6908fb66fece68c1dfe
│  │  │  │  ├─ DecayAnimation_3c0c8eea1035f6908fb66fece68c1dfe.map
│  │  │  │  ├─ ErrorView_3c26abdef6e0042af6b74bb2d2176a98
│  │  │  │  └─ ErrorView_3c26abdef6e0042af6b74bb2d2176a98.map
│  │  │  ├─ 3d
│  │  │  │  ├─ global_3d69069b7ba52d2daee35161058799f6
│  │  │  │  ├─ global_3d69069b7ba52d2daee35161058799f6.map
│  │  │  │  ├─ MockNativeMethods_3d65a55034eba0f7793bb4a53411bd62
│  │  │  │  ├─ MockNativeMethods_3d65a55034eba0f7793bb4a53411bd62.map
│  │  │  │  ├─ usePressability_3d3d3f07609161ecfa9a071c66b84f9e
│  │  │  │  └─ usePressability_3d3d3f07609161ecfa9a071c66b84f9e.map
│  │  │  ├─ 3e
│  │  │  │  ├─ setup_3e6ee1cc7f3b80ee6855dc42129c3cdf
│  │  │  │  └─ setup_3e6ee1cc7f3b80ee6855dc42129c3cdf.map
│  │  │  ├─ 3f
│  │  │  │  ├─ byteCounter_3f1c187d3ea13d1e3cb0253cb43dbc12
│  │  │  │  ├─ byteCounter_3f1c187d3ea13d1e3cb0253cb43dbc12.map
│  │  │  │  ├─ codegenNativeCommands_3fb0103ab52027ea14742a654d0cc83f
│  │  │  │  ├─ codegenNativeCommands_3fb0103ab52027ea14742a654d0cc83f.map
│  │  │  │  ├─ LogBoxButton_3f9eeefe6e5ebeb3e03e4cb18fe46474
│  │  │  │  ├─ LogBoxButton_3f9eeefe6e5ebeb3e03e4cb18fe46474.map
│  │  │  │  ├─ RCTModalHostViewNativeComponent_3f7d713a4b231769c31d3ac40c424ee5
│  │  │  │  ├─ RCTModalHostViewNativeComponent_3f7d713a4b231769c31d3ac40c424ee5.map
│  │  │  │  ├─ uuidtypes_3f3529fb7b72c84435effeda745cb5c7
│  │  │  │  └─ uuidtypes_3f3529fb7b72c84435effeda745cb5c7.map
│  │  │  ├─ 40
│  │  │  │  ├─ global_400ddf98f111ad086635e48c78b77cdb
│  │  │  │  ├─ global_400ddf98f111ad086635e48c78b77cdb.map
│  │  │  │  ├─ ReactNativeViewConfigRegistry_40fb67a46e6de710bcee916d9d3d8961
│  │  │  │  ├─ ReactNativeViewConfigRegistry_40fb67a46e6de710bcee916d9d3d8961.map
│  │  │  │  ├─ Text_40b3c865508e4cf3ddae5bda496b5acd
│  │  │  │  └─ Text_40b3c865508e4cf3ddae5bda496b5acd.map
│  │  │  ├─ 42
│  │  │  │  ├─ deepFreezeAndThrowOnMutationInDev_42d8be72ebce56433235e9a8e75b7180
│  │  │  │  ├─ deepFreezeAndThrowOnMutationInDev_42d8be72ebce56433235e9a8e75b7180.map
│  │  │  │  ├─ groupBy_42ce13eb118f1a423e2a6c8cd7dfcb0c
│  │  │  │  ├─ groupBy_42ce13eb118f1a423e2a6c8cd7dfcb0c.map
│  │  │  │  ├─ RCTSafeAreaViewNativeComponent_42a198b73a942368bb0ab0b919dbaf39
│  │  │  │  ├─ RCTSafeAreaViewNativeComponent_42a198b73a942368bb0ab0b919dbaf39.map
│  │  │  │  ├─ warnOnce_425b3b17e50cbefc057e02fb2994b5b9
│  │  │  │  └─ warnOnce_425b3b17e50cbefc057e02fb2994b5b9.map
│  │  │  ├─ 43
│  │  │  │  ├─ NativeModule_43e6323ffacae333a533bc2b4366cbb1
│  │  │  │  ├─ NativeModule_43e6323ffacae333a533bc2b4366cbb1.map
│  │  │  │  ├─ Switch_43495705f0a551a30d44c569dc29b659
│  │  │  │  └─ Switch_43495705f0a551a30d44c569dc29b659.map
│  │  │  ├─ 44
│  │  │  │  ├─ AnimatedImplementation_442e12c2f1779dc7e9a5da19e8aaed58
│  │  │  │  └─ AnimatedImplementation_442e12c2f1779dc7e9a5da19e8aaed58.map
│  │  │  ├─ 45
│  │  │  │  ├─ MockNativeMethods_454d4e864f480a3dc5e55735483a6e54
│  │  │  │  ├─ MockNativeMethods_454d4e864f480a3dc5e55735483a6e54.map
│  │  │  │  ├─ NativeModalManager_45b6c8c0c355ea6e6974f6b27a57d02f
│  │  │  │  ├─ NativeModalManager_45b6c8c0c355ea6e6974f6b27a57d02f.map
│  │  │  │  ├─ NativeSourceCode_4516b6c86aa6bf43aa1bde532770aace
│  │  │  │  ├─ NativeSourceCode_4516b6c86aa6bf43aa1bde532770aace.map
│  │  │  │  ├─ normalizeColor_4584b5ca6f28f9de79f8246a8f3a339b
│  │  │  │  ├─ normalizeColor_4584b5ca6f28f9de79f8246a8f3a339b.map
│  │  │  │  ├─ PlatformBaseViewConfig_45a81cd97dca491eea6ffc80d5a028c0
│  │  │  │  ├─ PlatformBaseViewConfig_45a81cd97dca491eea6ffc80d5a028c0.map
│  │  │  │  ├─ profile_45f3d9393c0cae6aa4ccc00fed42f477
│  │  │  │  └─ profile_45f3d9393c0cae6aa4ccc00fed42f477.map
│  │  │  ├─ 46
│  │  │  │  ├─ PressabilityPerformanceEventEmitter_464d3d46680d736508114782e50416cd
│  │  │  │  └─ PressabilityPerformanceEventEmitter_464d3d46680d736508114782e50416cd.map
│  │  │  ├─ 47
│  │  │  │  ├─ bytesToUuid_47d4473d027b6d92b6d3c4115daa126f
│  │  │  │  ├─ bytesToUuid_47d4473d027b6d92b6d3c4115daa126f.map
│  │  │  │  ├─ index_4767d292757fd44107a9860ac0638f54
│  │  │  │  ├─ index_4767d292757fd44107a9860ac0638f54.map
│  │  │  │  ├─ index_47a2aa71b962a5f9e975cb09faf4dd6e
│  │  │  │  ├─ index_47a2aa71b962a5f9e975cb09faf4dd6e.map
│  │  │  │  ├─ SwitchNativeComponent_471b93b3022cfb3213b9f3e4edf45904
│  │  │  │  ├─ SwitchNativeComponent_471b93b3022cfb3213b9f3e4edf45904.map
│  │  │  │  ├─ TaskQueue_475bc5e44c584707eb690010d36e7c73
│  │  │  │  ├─ TaskQueue_475bc5e44c584707eb690010d36e7c73.map
│  │  │  │  ├─ TimingAnimation_47c693d5903b198d398f215c6947e600
│  │  │  │  └─ TimingAnimation_47c693d5903b198d398f215c6947e600.map
│  │  │  ├─ 48
│  │  │  │  ├─ AnimatedDiffClamp_48981291e891bdfe8e046b0e721fc658
│  │  │  │  ├─ AnimatedDiffClamp_48981291e891bdfe8e046b0e721fc658.map
│  │  │  │  ├─ AnimatedDiffClamp_48b08d2ad185a40fbfce47ce8e31d969
│  │  │  │  ├─ AnimatedDiffClamp_48b08d2ad185a40fbfce47ce8e31d969.map
│  │  │  │  ├─ PermissionsInterface_4819a1786f49a6a7f067e515288ae426
│  │  │  │  └─ PermissionsInterface_4819a1786f49a6a7f067e515288ae426.map
│  │  │  ├─ 49
│  │  │  │  ├─ NativeKeyboardObserver_49a1e41cac09fe0e8ef936a9ba06c346
│  │  │  │  ├─ NativeKeyboardObserver_49a1e41cac09fe0e8ef936a9ba06c346.map
│  │  │  │  ├─ NativeSafeAreaView_499c772eae4fdb420dd27524e5f92209
│  │  │  │  ├─ NativeSafeAreaView_499c772eae4fdb420dd27524e5f92209.map
│  │  │  │  ├─ processBoxShadow_49c8a45bede50be7f62f34315e7befcc
│  │  │  │  ├─ processBoxShadow_49c8a45bede50be7f62f34315e7befcc.map
│  │  │  │  ├─ streams_49f249f159e90c53ddee3594d5482096
│  │  │  │  ├─ streams_49f249f159e90c53ddee3594d5482096.map
│  │  │  │  ├─ uuidtypes_492f966742b626f3f49c6d773aeefcd8
│  │  │  │  └─ uuidtypes_492f966742b626f3f49c6d773aeefcd8.map
│  │  │  ├─ 4a
│  │  │  │  ├─ flattenStyle_4aaae3945b3389c67423d1398da7885b
│  │  │  │  ├─ flattenStyle_4aaae3945b3389c67423d1398da7885b.map
│  │  │  │  ├─ SharedRef_4a51651dffc241b94331cd595b361227
│  │  │  │  ├─ SharedRef_4a51651dffc241b94331cd595b361227.map
│  │  │  │  ├─ tableMap_4a1b4b0f534e7a2f19825c400c4e75d2
│  │  │  │  └─ tableMap_4a1b4b0f534e7a2f19825c400c4e75d2.map
│  │  │  ├─ 4b
│  │  │  │  ├─ LogBoxSymbolication_4b754144c6574c4eed3a405548758f5f
│  │  │  │  ├─ LogBoxSymbolication_4b754144c6574c4eed3a405548758f5f.map
│  │  │  │  ├─ NativeComponentRegistry_4bdbea58f6dc71f6cbd175028480c6fa
│  │  │  │  ├─ NativeComponentRegistry_4bdbea58f6dc71f6cbd175028480c6fa.map
│  │  │  │  ├─ runtimenative_4bab32106f589b825c8f41ad1e2f3dfe
│  │  │  │  ├─ runtimenative_4bab32106f589b825c8f41ad1e2f3dfe.map
│  │  │  │  ├─ TouchableWithoutFeedback_4b19432e640344d2b629ad382e1f4ace
│  │  │  │  └─ TouchableWithoutFeedback_4b19432e640344d2b629ad382e1f4ace.map
│  │  │  ├─ 4c
│  │  │  │  ├─ fetchTodayMatchesspec_4cfa385da4afae8551d33fadef8179de
│  │  │  │  ├─ fetchTodayMatchesspec_4cfa385da4afae8551d33fadef8179de.map
│  │  │  │  ├─ index_4c8c0942a3baf1ac0db23a47fc9a8061
│  │  │  │  ├─ index_4c8c0942a3baf1ac0db23a47fc9a8061.map
│  │  │  │  ├─ MatchdayMatchestest_4c6e4f3418ad6b25374622febf9ae27b
│  │  │  │  ├─ MatchdayMatchestest_4c6e4f3418ad6b25374622febf9ae27b.map
│  │  │  │  ├─ SharedObject_4ce5aa635651f44371bbf3f7eb194385
│  │  │  │  ├─ SharedObject_4ce5aa635651f44371bbf3f7eb194385.map
│  │  │  │  ├─ v35_4c609ff14b593762063afb10b350a12a
│  │  │  │  └─ v35_4c609ff14b593762063afb10b350a12a.map
│  │  │  ├─ 4d
│  │  │  │  ├─ AnimatedMultiplication_4dada7695f1298d13d5f8d2d00d13a1b
│  │  │  │  ├─ AnimatedMultiplication_4dada7695f1298d13d5f8d2d00d13a1b.map
│  │  │  │  ├─ Constantstypes_4dda063a44da7c584afe1ebeeac60204
│  │  │  │  ├─ Constantstypes_4dda063a44da7c584afe1ebeeac60204.map
│  │  │  │  ├─ flattenStyle_4d9e8c2890d433891fc43b00da846ef1
│  │  │  │  └─ flattenStyle_4d9e8c2890d433891fc43b00da846ef1.map
│  │  │  ├─ 4e
│  │  │  │  ├─ TurboModuleRegistry_4ebc8c9d8e361d02377bb7ae9360aae0
│  │  │  │  └─ TurboModuleRegistry_4ebc8c9d8e361d02377bb7ae9360aae0.map
│  │  │  ├─ 4f
│  │  │  │  ├─ NativeDeviceInfo_4f43236335bcaf6210fa3fe1bdb96241
│  │  │  │  ├─ NativeDeviceInfo_4f43236335bcaf6210fa3fe1bdb96241.map
│  │  │  │  ├─ ScrollViewCommands_4f741f13574b628b9b3f06d674bf5ed5
│  │  │  │  ├─ ScrollViewCommands_4f741f13574b628b9b3f06d674bf5ed5.map
│  │  │  │  ├─ View_4fbb650090c3de166bfd4e46ed4e9522
│  │  │  │  └─ View_4fbb650090c3de166bfd4e46ed4e9522.map
│  │  │  ├─ 50
│  │  │  │  ├─ ErrorView_50ce3fe09f01895fc40fea377f714238
│  │  │  │  ├─ ErrorView_50ce3fe09f01895fc40fea377f714238.map
│  │  │  │  ├─ MatchdayScreen_5093b87a599a94ddb75b6dcf9229f420
│  │  │  │  ├─ MatchdayScreen_5093b87a599a94ddb75b6dcf9229f420.map
│  │  │  │  ├─ NativeDevSettings_50a0edab121af63298a4a09d1652891b
│  │  │  │  ├─ NativeDevSettings_50a0edab121af63298a4a09d1652891b.map
│  │  │  │  ├─ ScrollViewContext_50d490a6d88cfe9c912382a184a68e13
│  │  │  │  └─ ScrollViewContext_50d490a6d88cfe9c912382a184a68e13.map
│  │  │  ├─ 51
│  │  │  │  ├─ ensureNativeModulesAreInstallednative_51eed5fa12c2d1a426c33c2ff82060d1
│  │  │  │  ├─ ensureNativeModulesAreInstallednative_51eed5fa12c2d1a426c33c2ff82060d1.map
│  │  │  │  ├─ NativeSafeAreaProvider_517daac93a9fb2ca366ca67c252a402e
│  │  │  │  ├─ NativeSafeAreaProvider_517daac93a9fb2ca366ca67c252a402e.map
│  │  │  │  ├─ NativeSourceCode_513690377744b27fd5b29c1efffe8ac4
│  │  │  │  ├─ NativeSourceCode_513690377744b27fd5b29c1efffe8ac4.map
│  │  │  │  ├─ processBoxShadow_519995f91121dd96d1d115a86e4ef44a
│  │  │  │  ├─ processBoxShadow_519995f91121dd96d1d115a86e4ef44a.map
│  │  │  │  ├─ TextAncestorContext_51e8cad277112eb9c0cf8283709037fe
│  │  │  │  ├─ TextAncestorContext_51e8cad277112eb9c0cf8283709037fe.map
│  │  │  │  ├─ useBallCoordinatestest_5113f733aeec33cf9ac517bbfb022974
│  │  │  │  └─ useBallCoordinatestest_5113f733aeec33cf9ac517bbfb022974.map
│  │  │  ├─ 52
│  │  │  │  ├─ defineLazyObjectProperty_52325cab8c8e71cd9eacf9a88a8663c5
│  │  │  │  ├─ defineLazyObjectProperty_52325cab8c8e71cd9eacf9a88a8663c5.map
│  │  │  │  ├─ errorguard_5230ba48c6e4eecef3e69f9b36ef75cc
│  │  │  │  └─ errorguard_5230ba48c6e4eecef3e69f9b36ef75cc.map
│  │  │  ├─ 53
│  │  │  │  ├─ AndroidHorizontalScrollViewNativeComponent_53ee31e528e609c0e1aad3d85c1eaa70
│  │  │  │  ├─ AndroidHorizontalScrollViewNativeComponent_53ee31e528e609c0e1aad3d85c1eaa70.map
│  │  │  │  ├─ AppContainerdev_5357583b0a3e9b33f8c51bb8631f469d
│  │  │  │  ├─ AppContainerdev_5357583b0a3e9b33f8c51bb8631f469d.map
│  │  │  │  ├─ index_5384bc906119fbaa1bd6517821b5d29a
│  │  │  │  ├─ index_5384bc906119fbaa1bd6517821b5d29a.map
│  │  │  │  ├─ schemas_5361edb6af283978ac6a0391e6fe180f
│  │  │  │  └─ schemas_5361edb6af283978ac6a0391e6fe180f.map
│  │  │  ├─ 54
│  │  │  │  ├─ appaliasesd_54536c34232f956621f22a211787f0e0
│  │  │  │  ├─ appaliasesd_54536c34232f956621f22a211787f0e0.map
│  │  │  │  ├─ NativeLogBox_54152424a070bc44ba41f58d31898319
│  │  │  │  └─ NativeLogBox_54152424a070bc44ba41f58d31898319.map
│  │  │  ├─ 55
│  │  │  │  ├─ LogBoxNotification_55c064d875c699f7f390967337e5c908
│  │  │  │  ├─ LogBoxNotification_55c064d875c699f7f390967337e5c908.map
│  │  │  │  ├─ UnavailabilityError_55ba2b0ecc985411fd7d17996f4c7d50
│  │  │  │  └─ UnavailabilityError_55ba2b0ecc985411fd7d17996f4c7d50.map
│  │  │  ├─ 56
│  │  │  │  ├─ AssetSourceResolver_56b114164606a973585c5ab8c278fc7e
│  │  │  │  ├─ AssetSourceResolver_56b114164606a973585c5ab8c278fc7e.map
│  │  │  │  ├─ bytesToUuid_56fe2094416dc512703c3d7439a6c414
│  │  │  │  ├─ bytesToUuid_56fe2094416dc512703c3d7439a6c414.map
│  │  │  │  ├─ ExceptionsManager_5648df16aac905e2bf6849335ba86cd0
│  │  │  │  ├─ ExceptionsManager_5648df16aac905e2bf6849335ba86cd0.map
│  │  │  │  ├─ jestsetup_566943cd50e490e5a6100afda94f355e
│  │  │  │  ├─ jestsetup_566943cd50e490e5a6100afda94f355e.map
│  │  │  │  ├─ MatchBallCoordinatesTabScreen_569ba2bb9f7249ed156092c34e282a7e
│  │  │  │  ├─ MatchBallCoordinatesTabScreen_569ba2bb9f7249ed156092c34e282a7e.map
│  │  │  │  ├─ shots_566c8cf1dc5acfb6bacf53a989d0227f
│  │  │  │  └─ shots_566c8cf1dc5acfb6bacf53a989d0227f.map
│  │  │  ├─ 57
│  │  │  │  ├─ AnimatedColor_57efc42a9a9313331dc5fb4ac83338a9
│  │  │  │  ├─ AnimatedColor_57efc42a9a9313331dc5fb4ac83338a9.map
│  │  │  │  ├─ AnimatedImplementation_572d2133cefc4c289fd46e192c985380
│  │  │  │  ├─ AnimatedImplementation_572d2133cefc4c289fd46e192c985380.map
│  │  │  │  ├─ EmptyState_57768ed5040ef45261bdfb2217bd8345
│  │  │  │  ├─ EmptyState_57768ed5040ef45261bdfb2217bd8345.map
│  │  │  │  ├─ ExceptionsManager_572948fde6cc2de6c9c2f6ee988939f4
│  │  │  │  ├─ ExceptionsManager_572948fde6cc2de6c9c2f6ee988939f4.map
│  │  │  │  ├─ mockNativeComponent_57388278e269789f56a660bf0b5ce66a
│  │  │  │  ├─ mockNativeComponent_57388278e269789f56a660bf0b5ce66a.map
│  │  │  │  ├─ v35_576fbde28bf9a9f9f211bda6c2c64900
│  │  │  │  └─ v35_576fbde28bf9a9f9f211bda6c2c64900.map
│  │  │  ├─ 58
│  │  │  │  ├─ ActivityIndicator_58fb44817db06b5eaa6a037309f1512d
│  │  │  │  ├─ ActivityIndicator_58fb44817db06b5eaa6a037309f1512d.map
│  │  │  │  ├─ errorguard_58dca0fac4bb2b00ab2e83ef7814e01e
│  │  │  │  ├─ errorguard_58dca0fac4bb2b00ab2e83ef7814e01e.map
│  │  │  │  ├─ processAspectRatio_58dcd66892f1ff4f5330f64571b842c0
│  │  │  │  ├─ processAspectRatio_58dcd66892f1ff4f5330f64571b842c0.map
│  │  │  │  ├─ queries_58e66f2a5c872e9fe7eee7f368ef93b9
│  │  │  │  └─ queries_58e66f2a5c872e9fe7eee7f368ef93b9.map
│  │  │  ├─ 59
│  │  │  │  ├─ AppContainer_5921418e5a94ab838faf102eddfb7cfb
│  │  │  │  ├─ AppContainer_5921418e5a94ab838faf102eddfb7cfb.map
│  │  │  │  ├─ browser_59a44a0e821ddcf220a50d02c697fa78
│  │  │  │  ├─ browser_59a44a0e821ddcf220a50d02c697fa78.map
│  │  │  │  ├─ Switch_5956a5b5b8fb750c03d92f512163e565
│  │  │  │  ├─ Switch_5956a5b5b8fb750c03d92f512163e565.map
│  │  │  │  ├─ useSubscribeToDebuggingOverlayRegistry_59e253b7d9ae0667df0d1a4a58a344c8
│  │  │  │  └─ useSubscribeToDebuggingOverlayRegistry_59e253b7d9ae0667df0d1a4a58a344c8.map
│  │  │  ├─ 5a
│  │  │  │  ├─ ActivityIndicatorViewNativeComponent_5a2874046085181e1ca5d120d4caf422
│  │  │  │  ├─ ActivityIndicatorViewNativeComponent_5a2874046085181e1ca5d120d4caf422.map
│  │  │  │  ├─ Linking_5a8ac15613e344e2f07bc36e8820cbc9
│  │  │  │  ├─ Linking_5a8ac15613e344e2f07bc36e8820cbc9.map
│  │  │  │  ├─ shots_5afdfc3870a4e0ea8fee7353cc8ff648
│  │  │  │  └─ shots_5afdfc3870a4e0ea8fee7353cc8ff648.map
│  │  │  ├─ 5b
│  │  │  │  ├─ normalizeColor_5b2a90be57db77d9281245a7823274dd
│  │  │  │  ├─ normalizeColor_5b2a90be57db77d9281245a7823274dd.map
│  │  │  │  ├─ ReactNativePrivateInterface_5bd58ad6e972f059d14739039671fd2f
│  │  │  │  └─ ReactNativePrivateInterface_5bd58ad6e972f059d14739039671fd2f.map
│  │  │  ├─ 5c
│  │  │  │  ├─ installGlobal_5c154d2f52dc105d630b0d07fba7ef57
│  │  │  │  ├─ installGlobal_5c154d2f52dc105d630b0d07fba7ef57.map
│  │  │  │  ├─ setup_5cc817cbe5aac70033ed6a11918b2916
│  │  │  │  ├─ setup_5cc817cbe5aac70033ed6a11918b2916.map
│  │  │  │  ├─ sizesDiffer_5c2d996c4d48bc39cca446d8d72cc757
│  │  │  │  ├─ sizesDiffer_5c2d996c4d48bc39cca446d8d72cc757.map
│  │  │  │  ├─ ViewConfigIgnore_5c6e146ddb86af7f7161b581ae3a90bc
│  │  │  │  └─ ViewConfigIgnore_5c6e146ddb86af7f7161b581ae3a90bc.map
│  │  │  ├─ 5d
│  │  │  │  ├─ LogBoxSymbolication_5dde3e677b950f53af0c7a87d05aecbf
│  │  │  │  ├─ LogBoxSymbolication_5dde3e677b950f53af0c7a87d05aecbf.map
│  │  │  │  ├─ NativeModule_5df28dc01082084d61a51a297201b269
│  │  │  │  ├─ NativeModule_5df28dc01082084d61a51a297201b269.map
│  │  │  │  ├─ TextInputState_5d07ad5cbda3d62a0c03c153dbc1f367
│  │  │  │  └─ TextInputState_5d07ad5cbda3d62a0c03c153dbc1f367.map
│  │  │  ├─ 5e
│  │  │  │  ├─ DebuggingOverlayNativeComponent_5e7679c0721cf5cc1c3600cfb89a513a
│  │  │  │  ├─ DebuggingOverlayNativeComponent_5e7679c0721cf5cc1c3600cfb89a513a.map
│  │  │  │  ├─ FrameRateLogger_5e150864ee66cee09fad696884d693df
│  │  │  │  ├─ FrameRateLogger_5e150864ee66cee09fad696884d693df.map
│  │  │  │  ├─ MatchCard_5e1f107cb684143636a08fb5af55e7e7
│  │  │  │  ├─ MatchCard_5e1f107cb684143636a08fb5af55e7e7.map
│  │  │  │  ├─ mock_5eaa9896f1ade01869fbe0008206f280
│  │  │  │  ├─ mock_5eaa9896f1ade01869fbe0008206f280.map
│  │  │  │  ├─ NativePlatformConstantsIOS_5e1a848b02fe601ecf1d17bcf3a3beab
│  │  │  │  └─ NativePlatformConstantsIOS_5e1a848b02fe601ecf1d17bcf3a3beab.map
│  │  │  ├─ 5f
│  │  │  │  ├─ EventEmitter_5f4aa6375060acc6eaba0a4c8351e765
│  │  │  │  ├─ EventEmitter_5f4aa6375060acc6eaba0a4c8351e765.map
│  │  │  │  ├─ ShotLegend_5fb77c54b47c4b5220c56c857fac8b9a
│  │  │  │  └─ ShotLegend_5fb77c54b47c4b5220c56c857fac8b9a.map
│  │  │  ├─ 60
│  │  │  │  ├─ FabricUIManager_6079d20bb2785521e828c6d93e211c78
│  │  │  │  ├─ FabricUIManager_6079d20bb2785521e828c6d93e211c78.map
│  │  │  │  ├─ jestsetup_600ce5e2c25352ccf2bbd1aa4e9f0fdf
│  │  │  │  ├─ jestsetup_600ce5e2c25352ccf2bbd1aa4e9f0fdf.map
│  │  │  │  ├─ NativeImageLoaderIOS_60a0ee826f06445281a0a9c93b0dec70
│  │  │  │  ├─ NativeImageLoaderIOS_60a0ee826f06445281a0a9c93b0dec70.map
│  │  │  │  ├─ NativeSourceCode_604ae76087f5eca9c4915f059342b143
│  │  │  │  ├─ NativeSourceCode_604ae76087f5eca9c4915f059342b143.map
│  │  │  │  ├─ processFontVariant_60b2eaef2492e7d6cc7c5901fd0ba5c7
│  │  │  │  ├─ processFontVariant_60b2eaef2492e7d6cc7c5901fd0ba5c7.map
│  │  │  │  ├─ SoundManager_6029b780970b55679aa1196356c67849
│  │  │  │  └─ SoundManager_6029b780970b55679aa1196356c67849.map
│  │  │  ├─ 61
│  │  │  │  ├─ ExponentConstants_6186c4d30789838049512142c69bb4b6
│  │  │  │  ├─ ExponentConstants_6186c4d30789838049512142c69bb4b6.map
│  │  │  │  ├─ pathsupport_61f4200feb1ccb1a962df3075716bf2c
│  │  │  │  ├─ pathsupport_61f4200feb1ccb1a962df3075716bf2c.map
│  │  │  │  ├─ PixelRatio_614ade0221d72b72dc110c1447ad9785
│  │  │  │  ├─ PixelRatio_614ade0221d72b72dc110c1447ad9785.map
│  │  │  │  ├─ reactnatived_61f046ea5d8f34d0014129fe55457727
│  │  │  │  ├─ reactnatived_61f046ea5d8f34d0014129fe55457727.map
│  │  │  │  ├─ SafeAreaView_61dee6de3774e29da84f5d1ad2fd969b
│  │  │  │  ├─ SafeAreaView_61dee6de3774e29da84f5d1ad2fd969b.map
│  │  │  │  ├─ ShotNavigator_61c44f167dd7e09cb9bcaf188dacb1e3
│  │  │  │  ├─ ShotNavigator_61c44f167dd7e09cb9bcaf188dacb1e3.map
│  │  │  │  ├─ SwitchNativeComponent_61b0818a5bb51f46e73663372986ed3e
│  │  │  │  └─ SwitchNativeComponent_61b0818a5bb51f46e73663372986ed3e.map
│  │  │  ├─ 62
│  │  │  │  ├─ createReactNativeComponentClass_62e69572ff4d4cd2339b6f72b08bca10
│  │  │  │  ├─ createReactNativeComponentClass_62e69572ff4d4cd2339b6f72b08bca10.map
│  │  │  │  ├─ HoverState_62b60610b9076f5d4dd4421a5594475e
│  │  │  │  ├─ HoverState_62b60610b9076f5d4dd4421a5594475e.map
│  │  │  │  ├─ SharedObject_62e6509a2302e48281d22da08ac06ebe
│  │  │  │  ├─ SharedObject_62e6509a2302e48281d22da08ac06ebe.map
│  │  │  │  ├─ Text_629a9006e87c9df02a27f1d5f2c78029
│  │  │  │  ├─ Text_629a9006e87c9df02a27f1d5f2c78029.map
│  │  │  │  ├─ usePlans_62ce792fe0cdf3485d53e1b6cf50a54f
│  │  │  │  └─ usePlans_62ce792fe0cdf3485d53e1b6cf50a54f.map
│  │  │  ├─ 63
│  │  │  │  ├─ HScrollViewNativeComponents_63e514f29ac396aed7be8cec6700e629
│  │  │  │  ├─ HScrollViewNativeComponents_63e514f29ac396aed7be8cec6700e629.map
│  │  │  │  ├─ PriceScreenspec_63b6a93c872b69f90554647b1f873550
│  │  │  │  ├─ PriceScreenspec_63b6a93c872b69f90554647b1f873550.map
│  │  │  │  ├─ tokens_6370ce6cceccd4e26e5e86c9235974e9
│  │  │  │  └─ tokens_6370ce6cceccd4e26e5e86c9235974e9.map
│  │  │  ├─ 64
│  │  │  │  ├─ ActivityIndicatorViewNativeComponent_6478afa4954305da08f9c2eb7d716a14
│  │  │  │  ├─ ActivityIndicatorViewNativeComponent_6478afa4954305da08f9c2eb7d716a14.map
│  │  │  │  ├─ LegacyEventEmitter_64d5e7aa9e308b792384f233e5742083
│  │  │  │  └─ LegacyEventEmitter_64d5e7aa9e308b792384f233e5742083.map
│  │  │  ├─ 65
│  │  │  │  ├─ Platformios_659cce27035920a257053a8a205c30e6
│  │  │  │  ├─ Platformios_659cce27035920a257053a8a205c30e6.map
│  │  │  │  ├─ useLeaguesAndTeamsspec_653a55367390393938788ee0dde4b627
│  │  │  │  └─ useLeaguesAndTeamsspec_653a55367390393938788ee0dde4b627.map
│  │  │  ├─ 66
│  │  │  │  ├─ index_6658f31e373a1e4a6af7d02c15f11730
│  │  │  │  ├─ index_6658f31e373a1e4a6af7d02c15f11730.map
│  │  │  │  ├─ SecureStore_668e6c6ccffec305dced90a1aedc58ce
│  │  │  │  ├─ SecureStore_668e6c6ccffec305dced90a1aedc58ce.map
│  │  │  │  ├─ StyleSheet_6660ae9eb6e710b83f86f480c55ae672
│  │  │  │  └─ StyleSheet_6660ae9eb6e710b83f86f480c55ae672.map
│  │  │  ├─ 67
│  │  │  │  ├─ AnimatedProps_67793da783c82ad042ecd32a61d49ad6
│  │  │  │  ├─ AnimatedProps_67793da783c82ad042ecd32a61d49ad6.map
│  │  │  │  ├─ TurboModuleRegistry_67a966460cb1533825873e748b26edb1
│  │  │  │  ├─ TurboModuleRegistry_67a966460cb1533825873e748b26edb1.map
│  │  │  │  ├─ View_6781d95db5d5ce498e543a24b65dadcf
│  │  │  │  └─ View_6781d95db5d5ce498e543a24b65dadcf.map
│  │  │  ├─ 68
│  │  │  │  ├─ AnimatedAddition_6819bf5a88f44ecea51735530128dc4a
│  │  │  │  ├─ AnimatedAddition_6819bf5a88f44ecea51735530128dc4a.map
│  │  │  │  ├─ Constantstypes_6879e09ee275b7133f54765ac933cf01
│  │  │  │  ├─ Constantstypes_6879e09ee275b7133f54765ac933cf01.map
│  │  │  │  ├─ ImageSourceUtils_683a773a5c7ef600d5cc5fe8f11332c2
│  │  │  │  ├─ ImageSourceUtils_683a773a5c7ef600d5cc5fe8f11332c2.map
│  │  │  │  ├─ runtimenative_68947e7feba6b05ab5281dcdac7ac916
│  │  │  │  └─ runtimenative_68947e7feba6b05ab5281dcdac7ac916.map
│  │  │  ├─ 69
│  │  │  │  ├─ AnimatedExports_69e2630503573aea90607c892a0087ee
│  │  │  │  ├─ AnimatedExports_69e2630503573aea90607c892a0087ee.map
│  │  │  │  ├─ LogBoxNotificationContainer_69d709ed3f7cecf0cb6abef3e45b9ff6
│  │  │  │  └─ LogBoxNotificationContainer_69d709ed3f7cecf0cb6abef3e45b9ff6.map
│  │  │  ├─ 6a
│  │  │  │  ├─ Animated_6ab1340008d215aaa5746c0b6076ae39
│  │  │  │  ├─ Animated_6ab1340008d215aaa5746c0b6076ae39.map
│  │  │  │  ├─ BaseViewConfigios_6ab424127dfe6cb0e61b8b05e85f9623
│  │  │  │  ├─ BaseViewConfigios_6ab424127dfe6cb0e61b8b05e85f9623.map
│  │  │  │  ├─ exporouterd_6a97dc9dd389870ecef1be9ae95a1bdf
│  │  │  │  ├─ exporouterd_6a97dc9dd389870ecef1be9ae95a1bdf.map
│  │  │  │  ├─ register_6a8e0faadb71977301d5de0ad757564b
│  │  │  │  ├─ register_6a8e0faadb71977301d5de0ad757564b.map
│  │  │  │  ├─ RendererImplementation_6a1ab9dc106739d8b4db56a7bdbd7fea
│  │  │  │  └─ RendererImplementation_6a1ab9dc106739d8b4db56a7bdbd7fea.map
│  │  │  ├─ 6b
│  │  │  │  ├─ InteractionManagerStub_6bb0f8d5c3522c29e159fb4c3c3bdee4
│  │  │  │  ├─ InteractionManagerStub_6bb0f8d5c3522c29e159fb4c3c3bdee4.map
│  │  │  │  ├─ queries_6b4fd960b031a9b40cfcc12568b913d1
│  │  │  │  └─ queries_6b4fd960b031a9b40cfcc12568b913d1.map
│  │  │  ├─ 6c
│  │  │  │  ├─ getCompareStatstest_6cd13f885a389e8d5e2fcac7f8a61a71
│  │  │  │  ├─ getCompareStatstest_6cd13f885a389e8d5e2fcac7f8a61a71.map
│  │  │  │  ├─ LogBoxNotificationContainer_6ce58e5ba31271c7645d73b054f64b20
│  │  │  │  ├─ LogBoxNotificationContainer_6ce58e5ba31271c7645d73b054f64b20.map
│  │  │  │  ├─ LogBoxNotificationCountBadge_6ca0d6df630af9c430d1da4be4ffbdbf
│  │  │  │  └─ LogBoxNotificationCountBadge_6ca0d6df630af9c430d1da4be4ffbdbf.map
│  │  │  ├─ 6d
│  │  │  │  ├─ LeagueHeader_6d07e9e5d89bf9d2a1542ce492d06b0e
│  │  │  │  ├─ LeagueHeader_6d07e9e5d89bf9d2a1542ce492d06b0e.map
│  │  │  │  ├─ logger_6d7998a53aa63ccf6875b9873231b397
│  │  │  │  ├─ logger_6d7998a53aa63ccf6875b9873231b397.map
│  │  │  │  ├─ requireNativeComponent_6d9f07bc51c45150ee422a794072e617
│  │  │  │  ├─ requireNativeComponent_6d9f07bc51c45150ee422a794072e617.map
│  │  │  │  ├─ useBallCoordinatestest_6d70c8122533e228bcbb2769bc936ca3
│  │  │  │  └─ useBallCoordinatestest_6d70c8122533e228bcbb2769bc936ca3.map
│  │  │  ├─ 6e
│  │  │  │  ├─ index_6e2fa9554972d95769a41b01b7b45958
│  │  │  │  ├─ index_6e2fa9554972d95769a41b01b7b45958.map
│  │  │  │  ├─ NativeSafeAreaProvider_6e032d0d70a2e849d82c13e4ab68d706
│  │  │  │  ├─ NativeSafeAreaProvider_6e032d0d70a2e849d82c13e4ab68d706.map
│  │  │  │  ├─ processBackgroundImage_6e7ba710ce47cf1450d294a9fdeda542
│  │  │  │  ├─ processBackgroundImage_6e7ba710ce47cf1450d294a9fdeda542.map
│  │  │  │  ├─ schemas_6e8be0f0cd5b904038b43ce6f9eda7ae
│  │  │  │  ├─ schemas_6e8be0f0cd5b904038b43ce6f9eda7ae.map
│  │  │  │  ├─ Text_6e7377062e7e3c0b05d3c7584b95672d
│  │  │  │  └─ Text_6e7377062e7e3c0b05d3c7584b95672d.map
│  │  │  ├─ 6f
│  │  │  │  ├─ getDevServer_6fc79e6a52d3dbe3e07bfbd1db5e0c9b
│  │  │  │  ├─ getDevServer_6fc79e6a52d3dbe3e07bfbd1db5e0c9b.map
│  │  │  │  ├─ Keyboard_6f0939dfe30072fa79e8a3d5ed958e48
│  │  │  │  ├─ Keyboard_6f0939dfe30072fa79e8a3d5ed958e48.map
│  │  │  │  ├─ LogBoxData_6f9624241ae89d09c4b279fa2599dd62
│  │  │  │  ├─ LogBoxData_6f9624241ae89d09c4b279fa2599dd62.map
│  │  │  │  ├─ NativeLogBox_6fd12d1a60f1c40dd5f2b0d99dc6e58d
│  │  │  │  ├─ NativeLogBox_6fd12d1a60f1c40dd5f2b0d99dc6e58d.map
│  │  │  │  ├─ Platform_6f8747884fe208a49b9638ba720b2df9
│  │  │  │  └─ Platform_6f8747884fe208a49b9638ba720b2df9.map
│  │  │  ├─ 71
│  │  │  │  ├─ index_71ff4af3a90799ffc92d8c39a4fd3a57
│  │  │  │  ├─ index_71ff4af3a90799ffc92d8c39a4fd3a57.map
│  │  │  │  ├─ storage_7136407e61154f1ae8071d2205231de4
│  │  │  │  └─ storage_7136407e61154f1ae8071d2205231de4.map
│  │  │  ├─ 72
│  │  │  │  ├─ componentsShotDetailsModaltest_72374204440eedcd145f528b7bd9b677
│  │  │  │  ├─ componentsShotDetailsModaltest_72374204440eedcd145f528b7bd9b677.map
│  │  │  │  ├─ Easing_7255b58b032088009e896ea53052d639
│  │  │  │  ├─ Easing_7255b58b032088009e896ea53052d639.map
│  │  │  │  ├─ ensureNativeModulesAreInstallednative_72469a3a65b67e5068cfcd997827bd9f
│  │  │  │  ├─ ensureNativeModulesAreInstallednative_72469a3a65b67e5068cfcd997827bd9f.map
│  │  │  │  ├─ MatchBallCoordinatesTabScreen_72747cfb185ccc4846be90701acf20de
│  │  │  │  ├─ MatchBallCoordinatesTabScreen_72747cfb185ccc4846be90701acf20de.map
│  │  │  │  ├─ TextInput_72de8aa0417cc8d8178f60d7fa04ef35
│  │  │  │  ├─ TextInput_72de8aa0417cc8d8178f60d7fa04ef35.map
│  │  │  │  ├─ useReleasingSharedObject_72310bbfb93b2d19168514ac1d5d07d2
│  │  │  │  └─ useReleasingSharedObject_72310bbfb93b2d19168514ac1d5d07d2.map
│  │  │  ├─ 73
│  │  │  │  ├─ AnimatedDivision_738b9f3a97a12203d0eb1956f16f637d
│  │  │  │  ├─ AnimatedDivision_738b9f3a97a12203d0eb1956f16f637d.map
│  │  │  │  ├─ fixturesedgespec_73b9ef5b025e73a9498d8eb831ec3f0c
│  │  │  │  ├─ fixturesedgespec_73b9ef5b025e73a9498d8eb831ec3f0c.map
│  │  │  │  ├─ LogBoxLog_73165f6c62766b6bd4c668d0e293d26a
│  │  │  │  ├─ LogBoxLog_73165f6c62766b6bd4c668d0e293d26a.map
│  │  │  │  ├─ mock_73558f3b7f551503942f47dfc5538149
│  │  │  │  ├─ mock_73558f3b7f551503942f47dfc5538149.map
│  │  │  │  ├─ NativeModule_73b41d3858dbc1620ef8a5bf0aef5479
│  │  │  │  ├─ NativeModule_73b41d3858dbc1620ef8a5bf0aef5479.map
│  │  │  │  ├─ register_73a9804ccc8725352ab0280c057f53fb
│  │  │  │  └─ register_73a9804ccc8725352ab0280c057f53fb.map
│  │  │  ├─ 74
│  │  │  │  ├─ Refs_7416efe95448a2f9135a95b4c4ab3421
│  │  │  │  └─ Refs_7416efe95448a2f9135a95b4c4ab3421.map
│  │  │  ├─ 75
│  │  │  │  ├─ composeStyles_75ebae3891c9ac9febc69af933e0cfde
│  │  │  │  ├─ composeStyles_75ebae3891c9ac9febc69af933e0cfde.map
│  │  │  │  ├─ NativeModule_75054dec2dbdef741a382bd3f3a2ccd0
│  │  │  │  ├─ NativeModule_75054dec2dbdef741a382bd3f3a2ccd0.map
│  │  │  │  ├─ NativeModule_75381ac615af4b9a758afd5df4c8b1f2
│  │  │  │  ├─ NativeModule_75381ac615af4b9a758afd5df4c8b1f2.map
│  │  │  │  ├─ ReactNativeFeatureFlags_751889316eb7c6eeee7ea9ec9ca13271
│  │  │  │  └─ ReactNativeFeatureFlags_751889316eb7c6eeee7ea9ec9ca13271.map
│  │  │  ├─ 76
│  │  │  │  ├─ index_7682325fd5717bd3d00a8693f7afff33
│  │  │  │  ├─ index_7682325fd5717bd3d00a8693f7afff33.map
│  │  │  │  ├─ mockNativeComponent_7653f006d5ce6c03c17a263f8e7d0ca7
│  │  │  │  ├─ mockNativeComponent_7653f006d5ce6c03c17a263f8e7d0ca7.map
│  │  │  │  ├─ NativeComponentRegistry_761ddd0ff5e1b7e280020f2760d33a58
│  │  │  │  ├─ NativeComponentRegistry_761ddd0ff5e1b7e280020f2760d33a58.map
│  │  │  │  ├─ ReactNativeStyleAttributes_76f8aa8e9253c2a73170e2a4d1b8e50e
│  │  │  │  └─ ReactNativeStyleAttributes_76f8aa8e9253c2a73170e2a4d1b8e50e.map
│  │  │  ├─ 77
│  │  │  │  ├─ NativeImageLoaderIOS_77c458b01480259a5de6da5b78fe4557
│  │  │  │  ├─ NativeImageLoaderIOS_77c458b01480259a5de6da5b78fe4557.map
│  │  │  │  ├─ reactnativeenv_77cbd19f59ddf538b8562a45de268cb9
│  │  │  │  ├─ reactnativeenv_77cbd19f59ddf538b8562a45de268cb9.map
│  │  │  │  ├─ TurboModuleRegistry_776fc2b7ef7b7847e65d67a9f34763f1
│  │  │  │  └─ TurboModuleRegistry_776fc2b7ef7b7847e65d67a9f34763f1.map
│  │  │  ├─ 78
│  │  │  │  ├─ processBackgroundImage_78704aef93f0aebdb6565c88bd487df3
│  │  │  │  ├─ processBackgroundImage_78704aef93f0aebdb6565c88bd487df3.map
│  │  │  │  ├─ RCTSingelineTextInputNativeComponent_780152cf6bb8a8f267e000d777e35fa0
│  │  │  │  ├─ RCTSingelineTextInputNativeComponent_780152cf6bb8a8f267e000d777e35fa0.map
│  │  │  │  ├─ ReactNativeFeatureFlags_78f402ef4769005e37ce7e05a175dddb
│  │  │  │  ├─ ReactNativeFeatureFlags_78f402ef4769005e37ce7e05a175dddb.map
│  │  │  │  ├─ register_78721c334a6b0f670158638db0d911e4
│  │  │  │  └─ register_78721c334a6b0f670158638db0d911e4.map
│  │  │  ├─ 79
│  │  │  │  ├─ jestsetup_799019d4868e8327a92e9ef02c33d486
│  │  │  │  ├─ jestsetup_799019d4868e8327a92e9ef02c33d486.map
│  │  │  │  ├─ NativeReactNativeFeatureFlags_7966d711ce64b6b5491ce692459ec5d2
│  │  │  │  ├─ NativeReactNativeFeatureFlags_7966d711ce64b6b5491ce692459ec5d2.map
│  │  │  │  ├─ runtimenative_79c008cd58e7a209aa68dd5123fa3272
│  │  │  │  ├─ runtimenative_79c008cd58e7a209aa68dd5123fa3272.map
│  │  │  │  ├─ SharedObject_793605625ac5df30d8fe88401783cc4e
│  │  │  │  └─ SharedObject_793605625ac5df30d8fe88401783cc4e.map
│  │  │  ├─ 7a
│  │  │  │  ├─ CoreModule_7a9382a68492f6b0e6716cc5124c2098
│  │  │  │  ├─ CoreModule_7a9382a68492f6b0e6716cc5124c2098.map
│  │  │  │  ├─ createReactNativeComponentClass_7a6f4e50369f0d3e2d701cd1c7c7b811
│  │  │  │  ├─ createReactNativeComponentClass_7a6f4e50369f0d3e2d701cd1c7c7b811.map
│  │  │  │  ├─ dismissKeyboard_7aff3e419fb41f6aa991f343775f4e5a
│  │  │  │  ├─ dismissKeyboard_7aff3e419fb41f6aa991f343775f4e5a.map
│  │  │  │  ├─ EventEmitter_7a2331b5ab34107dcf7ca2d3e61476e3
│  │  │  │  ├─ EventEmitter_7a2331b5ab34107dcf7ca2d3e61476e3.map
│  │  │  │  ├─ global_7acadbd793e71a434afaefdb4d35d144
│  │  │  │  ├─ global_7acadbd793e71a434afaefdb4d35d144.map
│  │  │  │  ├─ indexweb_7a60c76fdf46fccddd1cc14a46b84133
│  │  │  │  ├─ indexweb_7a60c76fdf46fccddd1cc14a46b84133.map
│  │  │  │  ├─ logger_7af0a36e9ada41eb576fedd6ddcf4b79
│  │  │  │  ├─ logger_7af0a36e9ada41eb576fedd6ddcf4b79.map
│  │  │  │  ├─ Modal_7a5aee30afb3fc37f887439b8d857e82
│  │  │  │  ├─ Modal_7a5aee30afb3fc37f887439b8d857e82.map
│  │  │  │  ├─ processBackgroundImage_7a50101be4a4fa7a8a5625f20172564c
│  │  │  │  ├─ processBackgroundImage_7a50101be4a4fa7a8a5625f20172564c.map
│  │  │  │  ├─ SpringAnimation_7a4936463c6307cf8c9a3d9600009514
│  │  │  │  └─ SpringAnimation_7a4936463c6307cf8c9a3d9600009514.map
│  │  │  ├─ 7b
│  │  │  │  ├─ AndroidSwitchNativeComponent_7b4b98c15c9e70347cb026cef5581078
│  │  │  │  ├─ AndroidSwitchNativeComponent_7b4b98c15c9e70347cb026cef5581078.map
│  │  │  │  ├─ AssetUtils_7bef57a60af7a0422c78211305e26699
│  │  │  │  ├─ AssetUtils_7bef57a60af7a0422c78211305e26699.map
│  │  │  │  ├─ en_7bdfe8650e1ab613337a526c78be008c
│  │  │  │  ├─ NativeAnimatedTurboModule_7b9f300dd3938130172289d0dc5139dd
│  │  │  │  ├─ NativeAnimatedTurboModule_7b9f300dd3938130172289d0dc5139dd.map
│  │  │  │  ├─ PlatformBaseViewConfig_7b1bc93c92f3b598d816402cc79ccc29
│  │  │  │  ├─ PlatformBaseViewConfig_7b1bc93c92f3b598d816402cc79ccc29.map
│  │  │  │  ├─ PriceScreen_7b78da576e9d4178ae69a8af6784a4e3
│  │  │  │  ├─ PriceScreen_7b78da576e9d4178ae69a8af6784a4e3.map
│  │  │  │  ├─ reactnativeenv_7bff3a2f5c243ce57e5f7e741d32596e
│  │  │  │  └─ reactnativeenv_7bff3a2f5c243ce57e5f7e741d32596e.map
│  │  │  ├─ 7c
│  │  │  │  ├─ index_7cf6b066a3122102ef5ae14a68111d93
│  │  │  │  ├─ index_7cf6b066a3122102ef5ae14a68111d93.map
│  │  │  │  ├─ NativeAnimatedModule_7c6642124f953946c0bd5c44a8b92dae
│  │  │  │  ├─ NativeAnimatedModule_7c6642124f953946c0bd5c44a8b92dae.map
│  │  │  │  ├─ NativeModules_7cfa4c57b781293688c2dddf44e8d06c
│  │  │  │  ├─ NativeModules_7cfa4c57b781293688c2dddf44e8d06c.map
│  │  │  │  ├─ PlanCardspec_7c57fd8bfde002d10d5b311f47eb1f84
│  │  │  │  └─ PlanCardspec_7c57fd8bfde002d10d5b311f47eb1f84.map
│  │  │  ├─ 7d
│  │  │  │  ├─ AnimatedValueXY_7d24f85745f92dcee3fb83209fcef92d
│  │  │  │  ├─ AnimatedValueXY_7d24f85745f92dcee3fb83209fcef92d.map
│  │  │  │  ├─ en_7d304c6ed78c1908e580f3dda60e8383
│  │  │  │  ├─ InteractionManagerStub_7dad39d98503a70c99ae957d463cb76b
│  │  │  │  ├─ InteractionManagerStub_7dad39d98503a70c99ae957d463cb76b.map
│  │  │  │  ├─ RootTag_7d12a73bdb4aacb34f9a1b1ceddea6d6
│  │  │  │  ├─ RootTag_7d12a73bdb4aacb34f9a1b1ceddea6d6.map
│  │  │  │  ├─ stringifySafe_7de77c6ea55d1cb341b36b6cca09e805
│  │  │  │  ├─ stringifySafe_7de77c6ea55d1cb341b36b6cca09e805.map
│  │  │  │  ├─ UIManager_7d832f802180e2c4ec6cd844358c1728
│  │  │  │  └─ UIManager_7d832f802180e2c4ec6cd844358c1728.map
│  │  │  ├─ 7e
│  │  │  │  ├─ AndroidSwitchNativeComponent_7e9ef92e7ee6fd7667c4ac165dda17bd
│  │  │  │  ├─ AndroidSwitchNativeComponent_7e9ef92e7ee6fd7667c4ac165dda17bd.map
│  │  │  │  ├─ AnimatedObject_7e8d755ef5a0897a969b411c163fb209
│  │  │  │  ├─ AnimatedObject_7e8d755ef5a0897a969b411c163fb209.map
│  │  │  │  ├─ en_7e2cdaaef06763376ab1188100ce4cb3
│  │  │  │  ├─ LogBoxNotificationMessage_7e4b41713e193841bac82f33a98e3469
│  │  │  │  ├─ LogBoxNotificationMessage_7e4b41713e193841bac82f33a98e3469.map
│  │  │  │  ├─ NativeDeviceInfo_7e54143b07b1088bc8fe8277abd4cf31
│  │  │  │  └─ NativeDeviceInfo_7e54143b07b1088bc8fe8277abd4cf31.map
│  │  │  ├─ 7f
│  │  │  │  ├─ DuelsAdhocScreen_7fa26ccf1e0506ec3d90f8379f618689
│  │  │  │  ├─ DuelsAdhocScreen_7fa26ccf1e0506ec3d90f8379f618689.map
│  │  │  │  ├─ i18n_7f35a48d91e8eda0f7e6b48e4b161c4b
│  │  │  │  ├─ i18n_7f35a48d91e8eda0f7e6b48e4b161c4b.map
│  │  │  │  ├─ insetsDiffer_7fda95043b1f7d5a9680837dbe90e5c4
│  │  │  │  ├─ insetsDiffer_7fda95043b1f7d5a9680837dbe90e5c4.map
│  │  │  │  ├─ NativeAnimatedHelper_7f299387bc27ef83612c25da6fe131e6
│  │  │  │  ├─ NativeAnimatedHelper_7f299387bc27ef83612c25da6fe131e6.map
│  │  │  │  ├─ NativeAnimatedTurboModule_7f672c77af4d157dbf7681a724e50f14
│  │  │  │  └─ NativeAnimatedTurboModule_7f672c77af4d157dbf7681a724e50f14.map
│  │  │  ├─ 80
│  │  │  │  ├─ AnimatedModulo_80d80e6cecb50ed031fd2e2214802da9
│  │  │  │  ├─ AnimatedModulo_80d80e6cecb50ed031fd2e2214802da9.map
│  │  │  │  ├─ index_8040a09ff4f73282a1e0d295846a1355
│  │  │  │  ├─ index_8040a09ff4f73282a1e0d295846a1355.map
│  │  │  │  ├─ LogBoxMessage_806eeea282ade10e69e5c75ccf75509d
│  │  │  │  ├─ LogBoxMessage_806eeea282ade10e69e5c75ccf75509d.map
│  │  │  │  ├─ NativeAnimatedModule_807c9fb5ca0375fd6b5add4491873196
│  │  │  │  └─ NativeAnimatedModule_807c9fb5ca0375fd6b5add4491873196.map
│  │  │  ├─ 81
│  │  │  │  ├─ LogBoxStyle_8146cfa90cb6603ed694a213971326c0
│  │  │  │  └─ LogBoxStyle_8146cfa90cb6603ed694a213971326c0.map
│  │  │  ├─ 82
│  │  │  │  ├─ CoreModule_827a4eb55933b7b303cd5d22d492b4ee
│  │  │  │  ├─ CoreModule_827a4eb55933b7b303cd5d22d492b4ee.map
│  │  │  │  ├─ EventEmitter_8255a5af7eff97b1e9374fc090be73f0
│  │  │  │  └─ EventEmitter_8255a5af7eff97b1e9374fc090be73f0.map
│  │  │  ├─ 83
│  │  │  │  ├─ DecayAnimation_83d7103a05dcbb1101c33bb5b0edc31c
│  │  │  │  ├─ DecayAnimation_83d7103a05dcbb1101c33bb5b0edc31c.map
│  │  │  │  ├─ errorguard_83dd6da2fce95f3e140dbcad2308b3a5
│  │  │  │  ├─ errorguard_83dd6da2fce95f3e140dbcad2308b3a5.map
│  │  │  │  ├─ HScrollViewNativeComponents_836a02af59292e3a5a9c929a7db98c4c
│  │  │  │  ├─ HScrollViewNativeComponents_836a02af59292e3a5a9c929a7db98c4c.map
│  │  │  │  ├─ index_8351ba704b98a8411ac751a7bb2eea79
│  │  │  │  ├─ index_8351ba704b98a8411ac751a7bb2eea79.map
│  │  │  │  ├─ ScrollContentViewNativeComponent_8377cfb233bd885800ca81e0c3b37bb0
│  │  │  │  ├─ ScrollContentViewNativeComponent_8377cfb233bd885800ca81e0c3b37bb0.map
│  │  │  │  ├─ setup_83e1ff2c8325bf4df3bdc86a7b77cd84
│  │  │  │  ├─ setup_83e1ff2c8325bf4df3bdc86a7b77cd84.map
│  │  │  │  ├─ UnavailabilityError_837675e34d654488c8e45ccd81086eb1
│  │  │  │  └─ UnavailabilityError_837675e34d654488c8e45ccd81086eb1.map
│  │  │  ├─ 84
│  │  │  │  ├─ BaseViewConfigios_848a1028364887ffd0e896d00de0386a
│  │  │  │  ├─ BaseViewConfigios_848a1028364887ffd0e896d00de0386a.map
│  │  │  │  ├─ index_842af33660b0580d16285806798ed187
│  │  │  │  ├─ index_842af33660b0580d16285806798ed187.map
│  │  │  │  ├─ index_84e3c2542a45e26cb0fb3811beeefd4c
│  │  │  │  ├─ index_84e3c2542a45e26cb0fb3811beeefd4c.map
│  │  │  │  ├─ parseLogBoxLog_84bd3e1ff34e1cd57ff6858ac4b88626
│  │  │  │  ├─ parseLogBoxLog_84bd3e1ff34e1cd57ff6858ac4b88626.map
│  │  │  │  ├─ resolveAssetSource_84ccd4130e03fb10c98cf8d2ba107c7a
│  │  │  │  ├─ resolveAssetSource_84ccd4130e03fb10c98cf8d2ba107c7a.map
│  │  │  │  ├─ ScrollViewStickyHeader_846735132567eaf838167ce5ed87d476
│  │  │  │  └─ ScrollViewStickyHeader_846735132567eaf838167ce5ed87d476.map
│  │  │  ├─ 85
│  │  │  │  ├─ AndroidHorizontalScrollContentViewNativeComponent_85ece2e38570170fc8318e2ea09b7530
│  │  │  │  ├─ AndroidHorizontalScrollContentViewNativeComponent_85ece2e38570170fc8318e2ea09b7530.map
│  │  │  │  ├─ Imageios_85fb5379dc17a26191a8bcff0d011909
│  │  │  │  ├─ Imageios_85fb5379dc17a26191a8bcff0d011909.map
│  │  │  │  ├─ NativeImageLoaderIOS_85386e8ee362607c1bbe41b8ab7e3b25
│  │  │  │  ├─ NativeImageLoaderIOS_85386e8ee362607c1bbe41b8ab7e3b25.map
│  │  │  │  ├─ PixelRatio_85e0b2243c5bd458382383319f02c548
│  │  │  │  ├─ PixelRatio_85e0b2243c5bd458382383319f02c548.map
│  │  │  │  ├─ ScrollView_85d24063ef6ce192636c700531c42446
│  │  │  │  └─ ScrollView_85d24063ef6ce192636c700531c42446.map
│  │  │  ├─ 86
│  │  │  │  ├─ bytesToUuid_86759b6380cb7614bfc3f4559abd4922
│  │  │  │  ├─ bytesToUuid_86759b6380cb7614bfc3f4559abd4922.map
│  │  │  │  ├─ ImportMetaRegistry_863474c91aeb6ad0c693bda8bc451219
│  │  │  │  ├─ ImportMetaRegistry_863474c91aeb6ad0c693bda8bc451219.map
│  │  │  │  ├─ NativeModules_86e896f38585012adfbbbf3611002c6b
│  │  │  │  ├─ NativeModules_86e896f38585012adfbbbf3611002c6b.map
│  │  │  │  ├─ NativePlatformConstantsIOS_869fe074904ca00a85e4630bb405099a
│  │  │  │  ├─ NativePlatformConstantsIOS_869fe074904ca00a85e4630bb405099a.map
│  │  │  │  ├─ shots_8662ac1f180b26cd09e76d00db40ec6b
│  │  │  │  └─ shots_8662ac1f180b26cd09e76d00db40ec6b.map
│  │  │  ├─ 87
│  │  │  │  ├─ AnimatedTransform_87dbab8d9ebe603d8c21d7c29dd4663e
│  │  │  │  ├─ AnimatedTransform_87dbab8d9ebe603d8c21d7c29dd4663e.map
│  │  │  │  ├─ Animated_87a9bff490f51f4aceea79007af16b91
│  │  │  │  ├─ Animated_87a9bff490f51f4aceea79007af16b91.map
│  │  │  │  ├─ it_87d98fb99c1f98391cff9479f97da867
│  │  │  │  ├─ SpringConfig_876496c109c282ca6686846fb8374418
│  │  │  │  └─ SpringConfig_876496c109c282ca6686846fb8374418.map
│  │  │  ├─ 88
│  │  │  │  ├─ I18nManager_88723d21cf7af4ed49bbde8ae46edbee
│  │  │  │  ├─ I18nManager_88723d21cf7af4ed49bbde8ae46edbee.map
│  │  │  │  ├─ NativeAnimatedModule_884dd5c060b9af209665066cfad74cd2
│  │  │  │  └─ NativeAnimatedModule_884dd5c060b9af209665066cfad74cd2.map
│  │  │  ├─ 89
│  │  │  │  ├─ InsightsList_8911a37b5a7ac94268ee40c332b41387
│  │  │  │  ├─ InsightsList_8911a37b5a7ac94268ee40c332b41387.map
│  │  │  │  ├─ SharedRef_890b9c09a3f5f1d98deab3eddd945829
│  │  │  │  └─ SharedRef_890b9c09a3f5f1d98deab3eddd945829.map
│  │  │  ├─ 8a
│  │  │  │  ├─ NativeAnimatedValidation_8a8c6639c550087d54cc700c8a7294d1
│  │  │  │  ├─ NativeAnimatedValidation_8a8c6639c550087d54cc700c8a7294d1.map
│  │  │  │  ├─ NativeSoundManager_8aeef731c25d1c34b50a2406fe21c12f
│  │  │  │  ├─ NativeSoundManager_8aeef731c25d1c34b50a2406fe21c12f.map
│  │  │  │  ├─ parseLogBoxLog_8a60465dec2746a7ed4556c954523546
│  │  │  │  └─ parseLogBoxLog_8a60465dec2746a7ed4556c954523546.map
│  │  │  ├─ 8b
│  │  │  │  ├─ bytesToUuid_8b954d3d867d4210c52664ba0d2bc0fe
│  │  │  │  ├─ bytesToUuid_8b954d3d867d4210c52664ba0d2bc0fe.map
│  │  │  │  ├─ getBundleUrlnative_8b9939506f5e2cfbc0e1421fffbf40be
│  │  │  │  ├─ getBundleUrlnative_8b9939506f5e2cfbc0e1421fffbf40be.map
│  │  │  │  ├─ ImportMetaRegistry_8bd24186b5c4907a0e56315131ca576e
│  │  │  │  ├─ ImportMetaRegistry_8bd24186b5c4907a0e56315131ca576e.map
│  │  │  │  ├─ PlatformColorValueTypesios_8bf51dcf2d8da7109cfebb6f95049042
│  │  │  │  ├─ PlatformColorValueTypesios_8bf51dcf2d8da7109cfebb6f95049042.map
│  │  │  │  ├─ processDecelerationRate_8ba7f110bdb7066f2077e824543e6f85
│  │  │  │  ├─ processDecelerationRate_8ba7f110bdb7066f2077e824543e6f85.map
│  │  │  │  ├─ ui_8b8a5c5dcab04050fa4a15b5f606ba83
│  │  │  │  └─ ui_8b8a5c5dcab04050fa4a15b5f606ba83.map
│  │  │  ├─ 8c
│  │  │  │  ├─ index_8c20b0f1ef403b29763caccd199a4b7b
│  │  │  │  ├─ index_8c20b0f1ef403b29763caccd199a4b7b.map
│  │  │  │  ├─ mockComponent_8c206882a20f831cd9f060231c4a9c68
│  │  │  │  ├─ mockComponent_8c206882a20f831cd9f060231c4a9c68.map
│  │  │  │  ├─ ScrollViewStickyHeader_8c8315572d48e6a12d00ae6b231e8b63
│  │  │  │  ├─ ScrollViewStickyHeader_8c8315572d48e6a12d00ae6b231e8b63.map
│  │  │  │  ├─ TypedArraystypes_8c36ffe1f2e979f6e60450c31b06812f
│  │  │  │  └─ TypedArraystypes_8c36ffe1f2e979f6e60450c31b06812f.map
│  │  │  ├─ 8d
│  │  │  │  ├─ Modal_8daf64f267ff1822d5c275f367d5713e
│  │  │  │  ├─ Modal_8daf64f267ff1822d5c275f367d5713e.map
│  │  │  │  ├─ NativeReactNativeFeatureFlags_8da0d7d7214efd7ccd30dc6553085641
│  │  │  │  ├─ NativeReactNativeFeatureFlags_8da0d7d7214efd7ccd30dc6553085641.map
│  │  │  │  ├─ ScrollView_8d443dbfd77509c8ca3503d5695bfa6f
│  │  │  │  ├─ ScrollView_8d443dbfd77509c8ca3503d5695bfa6f.map
│  │  │  │  ├─ TeamOverviewTabScreen_8d417527fe154882d6296af9cb48c95d
│  │  │  │  └─ TeamOverviewTabScreen_8d417527fe154882d6296af9cb48c95d.map
│  │  │  ├─ 8e
│  │  │  │  ├─ Dimensions_8e11adbb15b63846e4a4bd9163c40f88
│  │  │  │  ├─ Dimensions_8e11adbb15b63846e4a4bd9163c40f88.map
│  │  │  │  ├─ getBundleUrlnative_8ebd6f0a8ba1e9318e943d828b8f759e
│  │  │  │  ├─ getBundleUrlnative_8ebd6f0a8ba1e9318e943d828b8f759e.map
│  │  │  │  ├─ useTodayMatchesspec_8e998f1417dd9f4d3e6b0b93f2172a21
│  │  │  │  ├─ useTodayMatchesspec_8e998f1417dd9f4d3e6b0b93f2172a21.map
│  │  │  │  ├─ View_8ef5672e8fcac9edcbff0fb2d4b7384e
│  │  │  │  └─ View_8ef5672e8fcac9edcbff0fb2d4b7384e.map
│  │  │  ├─ 8f
│  │  │  │  ├─ AndroidTextInputNativeComponent_8f0a124e79fbfc41bd7579786c025dbf
│  │  │  │  ├─ AndroidTextInputNativeComponent_8f0a124e79fbfc41bd7579786c025dbf.map
│  │  │  │  ├─ AnimatedMultiplication_8fb6243bf82d8c7a2d05aafa6007d0c0
│  │  │  │  ├─ AnimatedMultiplication_8fb6243bf82d8c7a2d05aafa6007d0c0.map
│  │  │  │  ├─ FabricUIManager_8fc0d35959e90a4361f517fb11433904
│  │  │  │  ├─ FabricUIManager_8fc0d35959e90a4361f517fb11433904.map
│  │  │  │  ├─ installGlobal_8fa65799f364d8a8013bff3a62b515df
│  │  │  │  ├─ installGlobal_8fa65799f364d8a8013bff3a62b515df.map
│  │  │  │  ├─ ReactFabricPublicInstance_8f79361f0d25c0c7e14f1b329007dfab
│  │  │  │  ├─ ReactFabricPublicInstance_8f79361f0d25c0c7e14f1b329007dfab.map
│  │  │  │  ├─ SafeAreaContext_8f5578f276dd3506ea415ee724fe3519
│  │  │  │  ├─ SafeAreaContext_8f5578f276dd3506ea415ee724fe3519.map
│  │  │  │  ├─ TypedArraystypes_8f61cbe9b5ee3ca783a48200baa9d88d
│  │  │  │  └─ TypedArraystypes_8f61cbe9b5ee3ca783a48200baa9d88d.map
│  │  │  ├─ 90
│  │  │  │  ├─ FrameRateLogger_90202e64631e078d8bc2dec20d475a71
│  │  │  │  ├─ FrameRateLogger_90202e64631e078d8bc2dec20d475a71.map
│  │  │  │  ├─ getBallCoordinates_902aa1d1c81b595319f69bb9403b8354
│  │  │  │  ├─ getBallCoordinates_902aa1d1c81b595319f69bb9403b8354.map
│  │  │  │  ├─ index_90125cce09389341eba72fcc61ed594f
│  │  │  │  ├─ index_90125cce09389341eba72fcc61ed594f.map
│  │  │  │  ├─ InteractionManager_904be692da1ecf306a696a987d4b139b
│  │  │  │  ├─ InteractionManager_904be692da1ecf306a696a987d4b139b.map
│  │  │  │  ├─ queries_90398139e39eb9b29ddfae480c0ec9fa
│  │  │  │  ├─ queries_90398139e39eb9b29ddfae480c0ec9fa.map
│  │  │  │  ├─ symbolicateStackTrace_901bcaf081142908c0343a890936ec48
│  │  │  │  └─ symbolicateStackTrace_901bcaf081142908c0343a890936ec48.map
│  │  │  ├─ 91
│  │  │  │  ├─ FuseboxSessionObserver_914e396ee6d61554da8f57e625abb1b7
│  │  │  │  ├─ FuseboxSessionObserver_914e396ee6d61554da8f57e625abb1b7.map
│  │  │  │  ├─ index_91a5ee43b151842ad4af4eb62d14bb5e
│  │  │  │  └─ index_91a5ee43b151842ad4af4eb62d14bb5e.map
│  │  │  ├─ 92
│  │  │  │  ├─ AssetSourceResolver_92074ba66c2fc5b667fc5d4f35e65ab1
│  │  │  │  ├─ AssetSourceResolver_92074ba66c2fc5b667fc5d4f35e65ab1.map
│  │  │  │  ├─ DebuggingOverlayNativeComponent_92ceba1b830b6ddd41809667a8eef1fe
│  │  │  │  ├─ DebuggingOverlayNativeComponent_92ceba1b830b6ddd41809667a8eef1fe.map
│  │  │  │  ├─ en_925eff3b5baba2e5f0af1742bb48adaa
│  │  │  │  ├─ getBundleUrlnative_92c0080027f181aa5b33f3a2db32e0f3
│  │  │  │  ├─ getBundleUrlnative_92c0080027f181aa5b33f3a2db32e0f3.map
│  │  │  │  ├─ global_924421228234204f8f9008b2d0e615ee
│  │  │  │  ├─ global_924421228234204f8f9008b2d0e615ee.map
│  │  │  │  ├─ register_922b68caf20bfcb708dc4334d293ed27
│  │  │  │  ├─ register_922b68caf20bfcb708dc4334d293ed27.map
│  │  │  │  ├─ shotsutilstest_92bd77c5d3c57e443b8677a00c9dd7ea
│  │  │  │  └─ shotsutilstest_92bd77c5d3c57e443b8677a00c9dd7ea.map
│  │  │  ├─ 93
│  │  │  │  ├─ getBallCoordinates_934c12fa761c2902db0af270fc5768ee
│  │  │  │  ├─ getBallCoordinates_934c12fa761c2902db0af270fc5768ee.map
│  │  │  │  ├─ ImageUtils_93b7c0bb9916e1a1e0fad6574b1c6a8f
│  │  │  │  ├─ ImageUtils_93b7c0bb9916e1a1e0fad6574b1c6a8f.map
│  │  │  │  ├─ MatchesScreenspec_935e29fd63ce3ebc44291668ce8b3214
│  │  │  │  └─ MatchesScreenspec_935e29fd63ce3ebc44291668ce8b3214.map
│  │  │  ├─ 94
│  │  │  │  ├─ NativeDevSettings_9498a7b04922ae25489518de67cfee5c
│  │  │  │  ├─ NativeDevSettings_9498a7b04922ae25489518de67cfee5c.map
│  │  │  │  ├─ NativeLogBox_944f7ab499e787226228848685f8aded
│  │  │  │  ├─ NativeLogBox_944f7ab499e787226228848685f8aded.map
│  │  │  │  ├─ NativeSourceCode_942d416345794de413550ff0aa90ac83
│  │  │  │  ├─ NativeSourceCode_942d416345794de413550ff0aa90ac83.map
│  │  │  │  ├─ register_9421ded67eb00a4fb8a5f8225f0c28bc
│  │  │  │  ├─ register_9421ded67eb00a4fb8a5f8225f0c28bc.map
│  │  │  │  ├─ storage_943676c6236f4e8c87cc73d85c731b3c
│  │  │  │  ├─ storage_943676c6236f4e8c87cc73d85c731b3c.map
│  │  │  │  ├─ View_941f7e6cc3e0ea9a5b44f794e1f8964c
│  │  │  │  └─ View_941f7e6cc3e0ea9a5b44f794e1f8964c.map
│  │  │  ├─ 95
│  │  │  │  ├─ EventEmitter_95dfd1a74212b48613f4e705201bd303
│  │  │  │  ├─ EventEmitter_95dfd1a74212b48613f4e705201bd303.map
│  │  │  │  ├─ ImageAnalyticsTagContext_95c8d5fb0335160d6d7d389b256781e1
│  │  │  │  ├─ ImageAnalyticsTagContext_95c8d5fb0335160d6d7d389b256781e1.map
│  │  │  │  ├─ LogBoxLog_95c7334b18efc7a2f50471f7bd120e2a
│  │  │  │  ├─ LogBoxLog_95c7334b18efc7a2f50471f7bd120e2a.map
│  │  │  │  ├─ v35_95e83b4b1feb0ee448e3381cfee27ea4
│  │  │  │  └─ v35_95e83b4b1feb0ee448e3381cfee27ea4.map
│  │  │  ├─ 96
│  │  │  │  ├─ AnimatedProps_96725b2db5f938b8cac29df9f7c1e361
│  │  │  │  ├─ AnimatedProps_96725b2db5f938b8cac29df9f7c1e361.map
│  │  │  │  ├─ CodedError_96abe141cc34cc77f5719f8331d7de7f
│  │  │  │  ├─ CodedError_96abe141cc34cc77f5719f8331d7de7f.map
│  │  │  │  ├─ it_96340dc043bca89d1e84a3bea266af10
│  │  │  │  ├─ Linking_96581ea4700341186c2f61584259dc4e
│  │  │  │  ├─ Linking_96581ea4700341186c2f61584259dc4e.map
│  │  │  │  ├─ NativeDeviceInfo_96b71d52e6c49130195535f707fa1134
│  │  │  │  ├─ NativeDeviceInfo_96b71d52e6c49130195535f707fa1134.map
│  │  │  │  ├─ RCTDeviceEventEmitter_963140c9dfb9bf066a9bb234e2b002f8
│  │  │  │  ├─ RCTDeviceEventEmitter_963140c9dfb9bf066a9bb234e2b002f8.map
│  │  │  │  ├─ v35_96d5b382e6f56d5c7b5889d0f6406165
│  │  │  │  └─ v35_96d5b382e6f56d5c7b5889d0f6406165.map
│  │  │  ├─ 97
│  │  │  │  ├─ DebuggingOverlayRegistry_977970a1e36984c3e1bfe2371e1150bf
│  │  │  │  ├─ DebuggingOverlayRegistry_977970a1e36984c3e1bfe2371e1150bf.map
│  │  │  │  ├─ PressabilityDebug_9779f0066f8348dc004b85bdf4673ec4
│  │  │  │  ├─ PressabilityDebug_9779f0066f8348dc004b85bdf4673ec4.map
│  │  │  │  ├─ uuidtypes_975500a098c519a777c6fea155e4cfef
│  │  │  │  └─ uuidtypes_975500a098c519a777c6fea155e4cfef.map
│  │  │  ├─ 98
│  │  │  │  └─ it_98eff7aaaf9afaf742c6d373d8061706
│  │  │  ├─ 99
│  │  │  │  ├─ Pressability_99691c92cc722545912ec821998f5638
│  │  │  │  ├─ Pressability_99691c92cc722545912ec821998f5638.map
│  │  │  │  ├─ ReactNativeStyleAttributes_99058b5d2e3519f9541b2f4dc1b4ee4c
│  │  │  │  └─ ReactNativeStyleAttributes_99058b5d2e3519f9541b2f4dc1b4ee4c.map
│  │  │  ├─ 9a
│  │  │  │  ├─ HoverState_9a7043c14d2fdf6cb7c11e06f52b50b5
│  │  │  │  ├─ HoverState_9a7043c14d2fdf6cb7c11e06f52b50b5.map
│  │  │  │  ├─ NativeEventEmitter_9a86fa3d455357f2ed4bab9c3f8c92c0
│  │  │  │  ├─ NativeEventEmitter_9a86fa3d455357f2ed4bab9c3f8c92c0.map
│  │  │  │  ├─ NativeFrameRateLogger_9a2f1f03eb58cdc679ce6bd6f6e9602a
│  │  │  │  ├─ NativeFrameRateLogger_9a2f1f03eb58cdc679ce6bd6f6e9602a.map
│  │  │  │  ├─ PressabilityDebug_9ab6c7c780d8d97395ce213583a9fc2b
│  │  │  │  ├─ PressabilityDebug_9ab6c7c780d8d97395ce213583a9fc2b.map
│  │  │  │  ├─ RCTModalHostViewNativeComponent_9a3cb162ee732fd9b4f2663429800f7d
│  │  │  │  ├─ RCTModalHostViewNativeComponent_9a3cb162ee732fd9b4f2663429800f7d.map
│  │  │  │  ├─ uuidtypes_9a154b97610b1e2d534eec81126abeaa
│  │  │  │  └─ uuidtypes_9a154b97610b1e2d534eec81126abeaa.map
│  │  │  ├─ 9b
│  │  │  │  ├─ NativeDevSettings_9b64713f08215839174277ae69670e15
│  │  │  │  ├─ NativeDevSettings_9b64713f08215839174277ae69670e15.map
│  │  │  │  ├─ processDecelerationRate_9b0393c9946080e4c41dd770ec5df12e
│  │  │  │  ├─ processDecelerationRate_9b0393c9946080e4c41dd770ec5df12e.map
│  │  │  │  ├─ TextNativeComponent_9b5ad50f1d15468180057369df176624
│  │  │  │  ├─ TextNativeComponent_9b5ad50f1d15468180057369df176624.map
│  │  │  │  ├─ useBallCoordinatestest_9b5861080815b1ef76e316af5c3b7e91
│  │  │  │  └─ useBallCoordinatestest_9b5861080815b1ef76e316af5c3b7e91.map
│  │  │  ├─ 9c
│  │  │  │  ├─ PressabilityPerformanceEventEmitter_9cb3ee807888298d96b5b4066b7271e7
│  │  │  │  └─ PressabilityPerformanceEventEmitter_9cb3ee807888298d96b5b4066b7271e7.map
│  │  │  ├─ 9d
│  │  │  │  ├─ AnimatedValue_9dba41b60d02c2607f350c885fcbc396
│  │  │  │  ├─ AnimatedValue_9dba41b60d02c2607f350c885fcbc396.map
│  │  │  │  ├─ it_9d460737d069001b4a6792df2376ffaf
│  │  │  │  ├─ LogBoxMessage_9dcabf001c3e950ffa2eccaaf8c16773
│  │  │  │  ├─ LogBoxMessage_9dcabf001c3e950ffa2eccaaf8c16773.map
│  │  │  │  ├─ NativeModule_9d36042608236d0cce411d7d061815ae
│  │  │  │  ├─ NativeModule_9d36042608236d0cce411d7d061815ae.map
│  │  │  │  ├─ processFilter_9df041fd6d275bd880ccc199f714c3e2
│  │  │  │  ├─ processFilter_9df041fd6d275bd880ccc199f714c3e2.map
│  │  │  │  ├─ ReactNativePrivateInitializeCore_9d5221f768d228018e630a37d4485d8a
│  │  │  │  ├─ ReactNativePrivateInitializeCore_9d5221f768d228018e630a37d4485d8a.map
│  │  │  │  ├─ setUpJsLoggerfx_9d972785b669b33935d358e6df56e974
│  │  │  │  ├─ setUpJsLoggerfx_9d972785b669b33935d358e6df56e974.map
│  │  │  │  ├─ useCompareFlow_9d352fc8db7c17821153a117ef9f99fc
│  │  │  │  ├─ useCompareFlow_9d352fc8db7c17821153a117ef9f99fc.map
│  │  │  │  ├─ ViewConfig_9df635a71d3aed260a7a96de3d3327ee
│  │  │  │  └─ ViewConfig_9df635a71d3aed260a7a96de3d3327ee.map
│  │  │  ├─ 9e
│  │  │  │  ├─ Imageios_9e92f29384c5100c008e7678e8e4589a
│  │  │  │  ├─ Imageios_9e92f29384c5100c008e7678e8e4589a.map
│  │  │  │  ├─ mockNativeComponent_9eea3edc0e41c1025337583eb8a61794
│  │  │  │  ├─ mockNativeComponent_9eea3edc0e41c1025337583eb8a61794.map
│  │  │  │  ├─ NativeSoundManager_9e430973922dfca581b35f99a985d5ef
│  │  │  │  ├─ NativeSoundManager_9e430973922dfca581b35f99a985d5ef.map
│  │  │  │  ├─ RCTMultilineTextInputNativeComponent_9e6e097d4d5966ced51b66f0c54867dc
│  │  │  │  ├─ RCTMultilineTextInputNativeComponent_9e6e097d4d5966ced51b66f0c54867dc.map
│  │  │  │  ├─ register_9e1421290c90e395a59a34b222d4743f
│  │  │  │  ├─ register_9e1421290c90e395a59a34b222d4743f.map
│  │  │  │  ├─ Text_9ee2251aa44f73a23d3f7caa5a37eed7
│  │  │  │  └─ Text_9ee2251aa44f73a23d3f7caa5a37eed7.map
│  │  │  ├─ 9f
│  │  │  │  ├─ index_9f7fe3edf2e0a97a48e9cea1f665eda6
│  │  │  │  ├─ index_9f7fe3edf2e0a97a48e9cea1f665eda6.map
│  │  │  │  ├─ NativeImageLoaderIOS_9f208b2a951a181c374bf1b2fd12c7c5
│  │  │  │  ├─ NativeImageLoaderIOS_9f208b2a951a181c374bf1b2fd12c7c5.map
│  │  │  │  ├─ TodayScreen_9f457b2155be5c49790d05a5001ba2c7
│  │  │  │  └─ TodayScreen_9f457b2155be5c49790d05a5001ba2c7.map
│  │  │  ├─ a0
│  │  │  │  ├─ fieldutilstest_a015434e3bbc533a10215eb61652b42e
│  │  │  │  ├─ fieldutilstest_a015434e3bbc533a10215eb61652b42e.map
│  │  │  │  ├─ ImageInjection_a09eeacd144fb8b2aba5e1aea1aa9eab
│  │  │  │  ├─ ImageInjection_a09eeacd144fb8b2aba5e1aea1aa9eab.map
│  │  │  │  ├─ LoadingState_a09cc6a7e1b94a72ef7c19e3535e19aa
│  │  │  │  ├─ LoadingState_a09cc6a7e1b94a72ef7c19e3535e19aa.map
│  │  │  │  ├─ SharedRef_a0cef0cf80a9d9f23c101d95cd27e8ea
│  │  │  │  ├─ SharedRef_a0cef0cf80a9d9f23c101d95cd27e8ea.map
│  │  │  │  ├─ useTodayMatches_a0b76415a9a7ade63df718b85b949a02
│  │  │  │  └─ useTodayMatches_a0b76415a9a7ade63df718b85b949a02.map
│  │  │  ├─ a1
│  │  │  │  ├─ NativeSourceCode_a1e5ed7a60fd52ac92c64ea5936945a7
│  │  │  │  ├─ NativeSourceCode_a1e5ed7a60fd52ac92c64ea5936945a7.map
│  │  │  │  ├─ SpringConfig_a13292412b5abeec724735aa839755ff
│  │  │  │  └─ SpringConfig_a13292412b5abeec724735aa839755ff.map
│  │  │  ├─ a2
│  │  │  │  ├─ componentsspec_a21b48a804af9e6f9c9e8975f9ed6087
│  │  │  │  ├─ componentsspec_a21b48a804af9e6f9c9e8975f9ed6087.map
│  │  │  │  ├─ NativeSourceCode_a2c45224dcadab0f457b2f34cd9ac82f
│  │  │  │  ├─ NativeSourceCode_a2c45224dcadab0f457b2f34cd9ac82f.map
│  │  │  │  ├─ Pressability_a29ea84583a8c8230269d8b30ed1eccf
│  │  │  │  └─ Pressability_a29ea84583a8c8230269d8b30ed1eccf.map
│  │  │  ├─ a3
│  │  │  │  ├─ NativeEventEmitter_a324d1741383c695ea746ae905922a2f
│  │  │  │  ├─ NativeEventEmitter_a324d1741383c695ea746ae905922a2f.map
│  │  │  │  ├─ processTransform_a3ef1a418fbfb72da97123a5a5e3ba3a
│  │  │  │  ├─ processTransform_a3ef1a418fbfb72da97123a5a5e3ba3a.map
│  │  │  │  ├─ ReactFabricPublicInstanceUtils_a3bf7d8d4263bba8512712b765b4c39b
│  │  │  │  └─ ReactFabricPublicInstanceUtils_a3bf7d8d4263bba8512712b765b4c39b.map
│  │  │  ├─ a4
│  │  │  │  ├─ mockComponent_a460ba0f0adf6ee33f31e63f9bcee9c8
│  │  │  │  ├─ mockComponent_a460ba0f0adf6ee33f31e63f9bcee9c8.map
│  │  │  │  ├─ pointsDiffer_a458a755323269ff8870f57d3e5ab4b7
│  │  │  │  └─ pointsDiffer_a458a755323269ff8870f57d3e5ab4b7.map
│  │  │  ├─ a5
│  │  │  │  ├─ getCompareStats_a5a2e54d88087a49782c99b7a1ad6f3f
│  │  │  │  ├─ getCompareStats_a5a2e54d88087a49782c99b7a1ad6f3f.map
│  │  │  │  ├─ global_a5191022d8ded289adc5c997e18a5d66
│  │  │  │  ├─ global_a5191022d8ded289adc5c997e18a5d66.map
│  │  │  │  ├─ LogBoxNotificationDismissButton_a5704bb0c9938c1bbe36611182138406
│  │  │  │  ├─ LogBoxNotificationDismissButton_a5704bb0c9938c1bbe36611182138406.map
│  │  │  │  ├─ sizesDiffer_a5d832c75dca495c8310edb2d1cf547f
│  │  │  │  ├─ sizesDiffer_a5d832c75dca495c8310edb2d1cf547f.map
│  │  │  │  ├─ timing_a5a93a9b45ebb933621273596109a53e
│  │  │  │  ├─ timing_a5a93a9b45ebb933621273596109a53e.map
│  │  │  │  ├─ v35_a5f002b58d03e03f02e3f355d3e1cf17
│  │  │  │  └─ v35_a5f002b58d03e03f02e3f355d3e1cf17.map
│  │  │  ├─ a6
│  │  │  │  ├─ ErrorView_a620049ebe5c22980b01ad688c3dc4fd
│  │  │  │  ├─ ErrorView_a620049ebe5c22980b01ad688c3dc4fd.map
│  │  │  │  ├─ field_a62e04d06ab9e475c609f21920830fbf
│  │  │  │  ├─ field_a62e04d06ab9e475c609f21920830fbf.map
│  │  │  │  ├─ NativeViewManagerAdapternative_a6a28942a817ba2dc9f66018c8963ad9
│  │  │  │  ├─ NativeViewManagerAdapternative_a6a28942a817ba2dc9f66018c8963ad9.map
│  │  │  │  ├─ ReactNativeFeatureFlags_a6e89395508541d75754455eafebb9fe
│  │  │  │  └─ ReactNativeFeatureFlags_a6e89395508541d75754455eafebb9fe.map
│  │  │  ├─ a7
│  │  │  │  ├─ ShotLegend_a7d93c4267309ff72f0c6ffd19e0defa
│  │  │  │  ├─ ShotLegend_a7d93c4267309ff72f0c6ffd19e0defa.map
│  │  │  │  ├─ VScrollViewNativeComponents_a7f88cfb7958bf2a037d124e2d2529e5
│  │  │  │  ├─ VScrollViewNativeComponents_a7f88cfb7958bf2a037d124e2d2529e5.map
│  │  │  │  ├─ warnOnce_a7bb8147f03ee03040f35e9dce356fab
│  │  │  │  └─ warnOnce_a7bb8147f03ee03040f35e9dce356fab.map
│  │  │  ├─ a8
│  │  │  │  ├─ LoadingState_a86eb9c576493db3b90767a14f6188cd
│  │  │  │  ├─ LoadingState_a86eb9c576493db3b90767a14f6188cd.map
│  │  │  │  ├─ LogBoxNotificationMessage_a8338c563350b75e1b8010c8ea4e0c1e
│  │  │  │  ├─ LogBoxNotificationMessage_a8338c563350b75e1b8010c8ea4e0c1e.map
│  │  │  │  ├─ queries_a8a2796fb78748d522d1cc4a708879c0
│  │  │  │  ├─ queries_a8a2796fb78748d522d1cc4a708879c0.map
│  │  │  │  ├─ RendererImplementation_a8773253c7b87e776636ad71e20bede7
│  │  │  │  ├─ RendererImplementation_a8773253c7b87e776636ad71e20bede7.map
│  │  │  │  ├─ SharedRef_a8dbdcf6ea1b1c116305e0c1462777b8
│  │  │  │  └─ SharedRef_a8dbdcf6ea1b1c116305e0c1462777b8.map
│  │  │  ├─ a9
│  │  │  │  ├─ NativeFrameRateLogger_a904c13ef8ae77d6feb1026e20e35030
│  │  │  │  ├─ NativeFrameRateLogger_a904c13ef8ae77d6feb1026e20e35030.map
│  │  │  │  ├─ register_a9b880ebd145c138fd7b9cfbc38c1bb2
│  │  │  │  ├─ register_a9b880ebd145c138fd7b9cfbc38c1bb2.map
│  │  │  │  ├─ stringifySafe_a94e74085843592a4c334b927605fc08
│  │  │  │  └─ stringifySafe_a94e74085843592a4c334b927605fc08.map
│  │  │  ├─ aa
│  │  │  │  ├─ AnimatedSubtraction_aa7331bb23b604998c6bfc3a25c03f32
│  │  │  │  ├─ AnimatedSubtraction_aa7331bb23b604998c6bfc3a25c03f32.map
│  │  │  │  ├─ BatchedBridge_aaadba2438a4e4c92468ee345fd76bac
│  │  │  │  ├─ BatchedBridge_aaadba2438a4e4c92468ee345fd76bac.map
│  │  │  │  ├─ en_aa2c2b82c727003464d64db902adaa01
│  │  │  │  ├─ NativeModules_aa8a6dac9e25932706079eaf9fc71c66
│  │  │  │  ├─ NativeModules_aa8a6dac9e25932706079eaf9fc71c66.map
│  │  │  │  ├─ ReactNativeFeatureFlagsBase_aa378dfb11f69c0894d7588114397ea0
│  │  │  │  ├─ ReactNativeFeatureFlagsBase_aa378dfb11f69c0894d7588114397ea0.map
│  │  │  │  ├─ ReactNativeFeatureFlagsBase_aa890b2aaf1e02224a782e6159d7784e
│  │  │  │  ├─ ReactNativeFeatureFlagsBase_aa890b2aaf1e02224a782e6159d7784e.map
│  │  │  │  ├─ sha1_aab4aed9dbe783f93fcfe9a5b3aba763
│  │  │  │  ├─ sha1_aab4aed9dbe783f93fcfe9a5b3aba763.map
│  │  │  │  ├─ SharedRef_aa287fdd1a37fc5ca1aee3d52c75ef2e
│  │  │  │  ├─ SharedRef_aa287fdd1a37fc5ca1aee3d52c75ef2e.map
│  │  │  │  ├─ TaskQueue_aaa2acb8a5c653785b2be2338a74281d
│  │  │  │  ├─ TaskQueue_aaa2acb8a5c653785b2be2338a74281d.map
│  │  │  │  ├─ TeamFilterChips_aa2d894b9ce1adee06bb2ac7018d554c
│  │  │  │  └─ TeamFilterChips_aa2d894b9ce1adee06bb2ac7018d554c.map
│  │  │  ├─ ab
│  │  │  │  ├─ componentsShotLegendtest_ab5de1604311260f021896870ec98835
│  │  │  │  └─ componentsShotLegendtest_ab5de1604311260f021896870ec98835.map
│  │  │  ├─ ac
│  │  │  │  ├─ AnimatedTracking_ac4e972c03e57689d2ea366bf11e6a23
│  │  │  │  ├─ AnimatedTracking_ac4e972c03e57689d2ea366bf11e6a23.map
│  │  │  │  ├─ ImportMetaRegistry_aca7fbbaf19ee088325ae86961c863b2
│  │  │  │  ├─ ImportMetaRegistry_aca7fbbaf19ee088325ae86961c863b2.map
│  │  │  │  ├─ mockComponent_ac5fbd4a47a997107741ff1d4900f425
│  │  │  │  ├─ mockComponent_ac5fbd4a47a997107741ff1d4900f425.map
│  │  │  │  ├─ PermissionsHook_acd1878acf4e75016824b51608e5530e
│  │  │  │  ├─ PermissionsHook_acd1878acf4e75016824b51608e5530e.map
│  │  │  │  ├─ persist_ac72b5d9e57525f9e6d186a0701565ab
│  │  │  │  ├─ persist_ac72b5d9e57525f9e6d186a0701565ab.map
│  │  │  │  ├─ RCTModalHostViewNativeComponent_acf973817f533a1bf0c03749e541d6d8
│  │  │  │  ├─ RCTModalHostViewNativeComponent_acf973817f533a1bf0c03749e541d6d8.map
│  │  │  │  ├─ RCTTextInputViewConfig_ac294c9b0957c2d0137a4d0c7766b4c7
│  │  │  │  ├─ RCTTextInputViewConfig_ac294c9b0957c2d0137a4d0c7766b4c7.map
│  │  │  │  ├─ TextInputState_ace83d095f330ffba6fd701779811ea1
│  │  │  │  └─ TextInputState_ace83d095f330ffba6fd701779811ea1.map
│  │  │  ├─ ad
│  │  │  │  ├─ format_add7ccaedbbc78d727aa0768e8331aab
│  │  │  │  ├─ format_add7ccaedbbc78d727aa0768e8331aab.map
│  │  │  │  ├─ index_ad4bc3e1dc85e1863bc57dd66476bf36
│  │  │  │  ├─ index_ad4bc3e1dc85e1863bc57dd66476bf36.map
│  │  │  │  ├─ RendererProxy_adcb364ac131cdde488d7afd761ec12d
│  │  │  │  ├─ RendererProxy_adcb364ac131cdde488d7afd761ec12d.map
│  │  │  │  ├─ Systrace_ad1ad414a4aed969e337642e73cdc549
│  │  │  │  └─ Systrace_ad1ad414a4aed969e337642e73cdc549.map
│  │  │  ├─ ae
│  │  │  │  ├─ errorguard_aef99380e22e76e904ae59c72c34fa4a
│  │  │  │  ├─ errorguard_aef99380e22e76e904ae59c72c34fa4a.map
│  │  │  │  ├─ index_ae83667ff785b85b2fe4e476b5b5f9bc
│  │  │  │  ├─ index_ae83667ff785b85b2fe4e476b5b5f9bc.map
│  │  │  │  ├─ SharedRef_ae1db227d56b73b5fab77aba2b83f18c
│  │  │  │  └─ SharedRef_ae1db227d56b73b5fab77aba2b83f18c.map
│  │  │  ├─ af
│  │  │  │  ├─ AnimatedStyle_af6122adbc892892972aeb9773eb5fed
│  │  │  │  ├─ AnimatedStyle_af6122adbc892892972aeb9773eb5fed.map
│  │  │  │  ├─ TextAncestorContext_af0e4c3e451f9c93c79036bd512d53ba
│  │  │  │  └─ TextAncestorContext_af0e4c3e451f9c93c79036bd512d53ba.map
│  │  │  ├─ b0
│  │  │  │  ├─ useBallCoordinatestest_b0558546c01c16aa8d2946e100e3b2aa
│  │  │  │  ├─ useBallCoordinatestest_b0558546c01c16aa8d2946e100e3b2aa.map
│  │  │  │  ├─ useBallCoordinates_b0c132d87a0609110495ff30a5f4a115
│  │  │  │  └─ useBallCoordinates_b0c132d87a0609110495ff30a5f4a115.map
│  │  │  ├─ b1
│  │  │  │  ├─ AnimatedWithChildren_b1428c91ccb558d42c4a9741aa1cf2f9
│  │  │  │  ├─ AnimatedWithChildren_b1428c91ccb558d42c4a9741aa1cf2f9.map
│  │  │  │  ├─ ImportMetaRegistry_b1447f72f54395c1866d5df2ef53ce4b
│  │  │  │  ├─ ImportMetaRegistry_b1447f72f54395c1866d5df2ef53ce4b.map
│  │  │  │  ├─ index_b12d73ed88f29b14826cf575e3651073
│  │  │  │  ├─ index_b12d73ed88f29b14826cf575e3651073.map
│  │  │  │  ├─ NativeSoundManager_b1469ecdf700e1259580c7f9036eedbd
│  │  │  │  ├─ NativeSoundManager_b1469ecdf700e1259580c7f9036eedbd.map
│  │  │  │  ├─ SharedObject_b1c4c1c91613412e43b844baf629c3c9
│  │  │  │  ├─ SharedObject_b1c4c1c91613412e43b844baf629c3c9.map
│  │  │  │  ├─ ViewConfigIgnore_b1a32e544b644fde08bf988c9fc1bbda
│  │  │  │  └─ ViewConfigIgnore_b1a32e544b644fde08bf988c9fc1bbda.map
│  │  │  ├─ b2
│  │  │  │  ├─ createAnimatedPropsHook_b235055dccddaa8f47c26f056bdf541d
│  │  │  │  ├─ createAnimatedPropsHook_b235055dccddaa8f47c26f056bdf541d.map
│  │  │  │  ├─ TeamOverviewTabScreentest_b26fe69b315e7cb768e0443d80fbff17
│  │  │  │  └─ TeamOverviewTabScreentest_b26fe69b315e7cb768e0443d80fbff17.map
│  │  │  ├─ b3
│  │  │  │  ├─ AnimatedExports_b3c67d6ece4cbe30cb3e3330bb0c2d6d
│  │  │  │  ├─ AnimatedExports_b3c67d6ece4cbe30cb3e3330bb0c2d6d.map
│  │  │  │  ├─ getBundleUrlnative_b3f8ada937b26d4e0b39a9cbecb98bba
│  │  │  │  ├─ getBundleUrlnative_b3f8ada937b26d4e0b39a9cbecb98bba.map
│  │  │  │  ├─ NativeAnimatedTurboModule_b32e899bcb21f01f6e3dbb60c1520dd0
│  │  │  │  ├─ NativeAnimatedTurboModule_b32e899bcb21f01f6e3dbb60c1520dd0.map
│  │  │  │  ├─ parseHermesStack_b3bf5505d80cf7923f5cc27535fd0380
│  │  │  │  ├─ parseHermesStack_b3bf5505d80cf7923f5cc27535fd0380.map
│  │  │  │  ├─ setup_b3cdf3d421f679594f26ffbe5662fc4d
│  │  │  │  ├─ setup_b3cdf3d421f679594f26ffbe5662fc4d.map
│  │  │  │  ├─ ui_b3e750bbc0536807e9dceccee197a3d9
│  │  │  │  └─ ui_b3e750bbc0536807e9dceccee197a3d9.map
│  │  │  ├─ b4
│  │  │  │  ├─ processColor_b4f2c0a3bc525d1083b448624f792e58
│  │  │  │  ├─ processColor_b4f2c0a3bc525d1083b448624f792e58.map
│  │  │  │  ├─ queryKeys_b472d42e89667d33fd39efdf574dac56
│  │  │  │  ├─ queryKeys_b472d42e89667d33fd39efdf574dac56.map
│  │  │  │  ├─ ReactNativeFeatureFlagsBase_b417dba6219d892380cc3aa676a55bfb
│  │  │  │  ├─ ReactNativeFeatureFlagsBase_b417dba6219d892380cc3aa676a55bfb.map
│  │  │  │  ├─ runtimenative_b4db4e0ee40bfca881a5bf10e3f8c66d
│  │  │  │  └─ runtimenative_b4db4e0ee40bfca881a5bf10e3f8c66d.map
│  │  │  ├─ b5
│  │  │  │  ├─ ReactNativeViewConfigRegistry_b55aabe0d122cbdc0dc9eacc93a9dfc3
│  │  │  │  ├─ ReactNativeViewConfigRegistry_b55aabe0d122cbdc0dc9eacc93a9dfc3.map
│  │  │  │  ├─ SharedObject_b5eabaab79117d0fbaffe9cd5d9d856f
│  │  │  │  ├─ SharedObject_b5eabaab79117d0fbaffe9cd5d9d856f.map
│  │  │  │  ├─ SharedRef_b5c96a9661c6510870014a90c2f4556b
│  │  │  │  ├─ SharedRef_b5c96a9661c6510870014a90c2f4556b.map
│  │  │  │  ├─ TouchableOpacity_b502cdf0c3fd02b9411017c2c43552f8
│  │  │  │  └─ TouchableOpacity_b502cdf0c3fd02b9411017c2c43552f8.map
│  │  │  ├─ b6
│  │  │  │  ├─ CoreModule_b66cf51590f1889510f9355d2e312f2a
│  │  │  │  ├─ CoreModule_b66cf51590f1889510f9355d2e312f2a.map
│  │  │  │  ├─ createReactNativeComponentClass_b6ea8fd4bdafe8cc3da0a0fa8f65e414
│  │  │  │  ├─ createReactNativeComponentClass_b6ea8fd4bdafe8cc3da0a0fa8f65e414.map
│  │  │  │  ├─ ScrollView_b63aad43dcc67a8cd33b8f485231b8af
│  │  │  │  ├─ ScrollView_b63aad43dcc67a8cd33b8f485231b8af.map
│  │  │  │  ├─ ShotField_b6752c6ddf811da1aaba74c2eda5f2f6
│  │  │  │  └─ ShotField_b6752c6ddf811da1aaba74c2eda5f2f6.map
│  │  │  ├─ b7
│  │  │  │  ├─ BaseViewConfigios_b7c630144cc034e9ddbf01882ba924f8
│  │  │  │  ├─ BaseViewConfigios_b7c630144cc034e9ddbf01882ba924f8.map
│  │  │  │  ├─ register_b7828a61710585989b8c0f011fba6e4b
│  │  │  │  ├─ register_b7828a61710585989b8c0f011fba6e4b.map
│  │  │  │  ├─ tanstackreactqueryd_b7ad5196e7fffc678452ebd714826439
│  │  │  │  ├─ tanstackreactqueryd_b7ad5196e7fffc678452ebd714826439.map
│  │  │  │  ├─ useBallCoordinates_b7abccb0774357d56cca41fd216730aa
│  │  │  │  └─ useBallCoordinates_b7abccb0774357d56cca41fd216730aa.map
│  │  │  ├─ b8
│  │  │  │  ├─ ExponentConstants_b8ec7979c9bd553710102e0300a75a48
│  │  │  │  ├─ ExponentConstants_b8ec7979c9bd553710102e0300a75a48.map
│  │  │  │  ├─ processBoxShadow_b8a888ab9cfed53dd7a13c9d0576f525
│  │  │  │  ├─ processBoxShadow_b8a888ab9cfed53dd7a13c9d0576f525.map
│  │  │  │  ├─ sha1_b847c524466c4f6e966d599df5195c5c
│  │  │  │  └─ sha1_b847c524466c4f6e966d599df5195c5c.map
│  │  │  ├─ b9
│  │  │  │  ├─ codegenNativeCommands_b9e175ace15ed97eb46fa922abd1f736
│  │  │  │  ├─ codegenNativeCommands_b9e175ace15ed97eb46fa922abd1f736.map
│  │  │  │  ├─ dateRange_b979ce138b572c73e8d1fa22571916e8
│  │  │  │  ├─ dateRange_b979ce138b572c73e8d1fa22571916e8.map
│  │  │  │  ├─ ErrorUtils_b9e473cde5b1d8eb0ce7058e21e3d35b
│  │  │  │  ├─ ErrorUtils_b9e473cde5b1d8eb0ce7058e21e3d35b.map
│  │  │  │  ├─ it_b9ccd9eaeed2a27f6f2564c690c6435d
│  │  │  │  ├─ NativeJSLogger_b9042e2ec3ee3973dc4602cb12122b18
│  │  │  │  ├─ NativeJSLogger_b9042e2ec3ee3973dc4602cb12122b18.map
│  │  │  │  ├─ ReactNativeFeatureFlags_b98f50b19ba639a2a139d802076842bf
│  │  │  │  ├─ ReactNativeFeatureFlags_b98f50b19ba639a2a139d802076842bf.map
│  │  │  │  ├─ TextInput_b9ba7b1b1906e23401a03b084e583348
│  │  │  │  ├─ TextInput_b9ba7b1b1906e23401a03b084e583348.map
│  │  │  │  ├─ UIManager_b9864a2d06a319198b77441e3a590ca2
│  │  │  │  └─ UIManager_b9864a2d06a319198b77441e3a590ca2.map
│  │  │  ├─ ba
│  │  │  │  ├─ AnimatedValueXY_ba10774c0f751e6766d63bb392ca534f
│  │  │  │  ├─ AnimatedValueXY_ba10774c0f751e6766d63bb392ca534f.map
│  │  │  │  ├─ bytesToUuid_ba5fa353ce1ede5a8b6488f211723b8d
│  │  │  │  ├─ bytesToUuid_ba5fa353ce1ede5a8b6488f211723b8d.map
│  │  │  │  ├─ EmptyState_ba642d15c4640d25242b61367d371799
│  │  │  │  ├─ EmptyState_ba642d15c4640d25242b61367d371799.map
│  │  │  │  ├─ TeamFilterChips_ba93f9cc0529539ce02264e9c8eea21a
│  │  │  │  └─ TeamFilterChips_ba93f9cc0529539ce02264e9c8eea21a.map
│  │  │  ├─ bb
│  │  │  │  ├─ AppContainerdev_bb027dce17309104d4cd63f51b270ee1
│  │  │  │  ├─ AppContainerdev_bb027dce17309104d4cd63f51b270ee1.map
│  │  │  │  ├─ NativePlatformConstantsIOS_bb3062b140435995e017a90ad422d24e
│  │  │  │  ├─ NativePlatformConstantsIOS_bb3062b140435995e017a90ad422d24e.map
│  │  │  │  ├─ queryKeys_bb5b582260866318809ddfbe74dfca25
│  │  │  │  ├─ queryKeys_bb5b582260866318809ddfbe74dfca25.map
│  │  │  │  ├─ streams_bb4327bbdcb597147bde801538a7a2fa
│  │  │  │  └─ streams_bb4327bbdcb597147bde801538a7a2fa.map
│  │  │  ├─ bc
│  │  │  │  ├─ adapters_bc93ca037aff5e18000f8fe5de0612fe
│  │  │  │  ├─ adapters_bc93ca037aff5e18000f8fe5de0612fe.map
│  │  │  │  ├─ DuelsWizard_bcc1b84599f783876cd0018eab66aed0
│  │  │  │  ├─ DuelsWizard_bcc1b84599f783876cd0018eab66aed0.map
│  │  │  │  ├─ resolveAssetSource_bc7b7e5f6b154f4025dd5bb53dfed2ae
│  │  │  │  ├─ resolveAssetSource_bc7b7e5f6b154f4025dd5bb53dfed2ae.map
│  │  │  │  ├─ sha1_bc93b776a4b4d8ae4cdfd6ff0e2fe048
│  │  │  │  ├─ sha1_bc93b776a4b4d8ae4cdfd6ff0e2fe048.map
│  │  │  │  ├─ useCollapsibleSections_bc1a3dbcc4c341c2dcb55a3dabf1eb71
│  │  │  │  ├─ useCollapsibleSections_bc1a3dbcc4c341c2dcb55a3dabf1eb71.map
│  │  │  │  ├─ useShotDetails_bccb661fc16aa3d548a2668159cc9f7f
│  │  │  │  ├─ useShotDetails_bccb661fc16aa3d548a2668159cc9f7f.map
│  │  │  │  ├─ UTFSequence_bc8dad1dc476b39f18127a3e8ac53647
│  │  │  │  ├─ UTFSequence_bc8dad1dc476b39f18127a3e8ac53647.map
│  │  │  │  ├─ VirtualizedListContext_bce9d9ab59f9bf585d565d2a96e6cf6f
│  │  │  │  └─ VirtualizedListContext_bce9d9ab59f9bf585d565d2a96e6cf6f.map
│  │  │  ├─ be
│  │  │  │  ├─ FuseboxSessionObserver_be891d0c79dcc6cb18b4b5d4a583fe3a
│  │  │  │  ├─ FuseboxSessionObserver_be891d0c79dcc6cb18b4b5d4a583fe3a.map
│  │  │  │  ├─ Image_be95b924d3175aa9c4c7077090e8d12c
│  │  │  │  ├─ Image_be95b924d3175aa9c4c7077090e8d12c.map
│  │  │  │  ├─ NativeJSLogger_be2272a6811e05b6f0131c6933177399
│  │  │  │  └─ NativeJSLogger_be2272a6811e05b6f0131c6933177399.map
│  │  │  ├─ bf
│  │  │  │  ├─ indexweb_bf2bfc811a82567541525670c66e2b59
│  │  │  │  ├─ indexweb_bf2bfc811a82567541525670c66e2b59.map
│  │  │  │  ├─ index_bf676ae786572f82c2c7031661615f9d
│  │  │  │  ├─ index_bf676ae786572f82c2c7031661615f9d.map
│  │  │  │  ├─ NativePlatformConstantsIOS_bf31fed109d6b8e6bfcc79a68da306f5
│  │  │  │  └─ NativePlatformConstantsIOS_bf31fed109d6b8e6bfcc79a68da306f5.map
│  │  │  ├─ c0
│  │  │  │  ├─ NativeAnimatedHelper_c0a4e30387d8b142428a82f5c5f61a17
│  │  │  │  ├─ NativeAnimatedHelper_c0a4e30387d8b142428a82f5c5f61a17.map
│  │  │  │  ├─ TeamOverviewTabScreen_c00c37310885c1e7665a96b776a58791
│  │  │  │  └─ TeamOverviewTabScreen_c00c37310885c1e7665a96b776a58791.map
│  │  │  ├─ c1
│  │  │  │  ├─ NativeModules_c1cbef770ab250d7da5ce0719c04d11e
│  │  │  │  ├─ NativeModules_c1cbef770ab250d7da5ce0719c04d11e.map
│  │  │  │  ├─ processAspectRatio_c1699696d0cd4b409c4d0fbaf82f32d9
│  │  │  │  ├─ processAspectRatio_c1699696d0cd4b409c4d0fbaf82f32d9.map
│  │  │  │  ├─ queryKeys_c1491728cac7ba227b9534bb916113b6
│  │  │  │  ├─ queryKeys_c1491728cac7ba227b9534bb916113b6.map
│  │  │  │  ├─ ReactNativeFeatureFlags_c1a0371d9fe1e79b709ede2d81a5d31d
│  │  │  │  ├─ ReactNativeFeatureFlags_c1a0371d9fe1e79b709ede2d81a5d31d.map
│  │  │  │  ├─ setup_c181ee5552abba5fff27c902c0f07e2e
│  │  │  │  ├─ setup_c181ee5552abba5fff27c902c0f07e2e.map
│  │  │  │  ├─ useRefEffect_c1e52006bac12aa6eeaec146aa44fda2
│  │  │  │  └─ useRefEffect_c1e52006bac12aa6eeaec146aa44fda2.map
│  │  │  ├─ c2
│  │  │  │  ├─ AssetUtils_c26717d65b88e7d8d53267887cf21d0b
│  │  │  │  ├─ AssetUtils_c26717d65b88e7d8d53267887cf21d0b.map
│  │  │  │  ├─ TurboModuleRegistry_c2f4fc5552a6809c7f2d32e15c30d26b
│  │  │  │  ├─ TurboModuleRegistry_c2f4fc5552a6809c7f2d32e15c30d26b.map
│  │  │  │  ├─ TurboModuleToExpoModuleProxynative_c254a73d673c6d2ab244d79750ff79f2
│  │  │  │  ├─ TurboModuleToExpoModuleProxynative_c254a73d673c6d2ab244d79750ff79f2.map
│  │  │  │  ├─ urls_c2cb47b53ed2a67faf6562e7690c197a
│  │  │  │  └─ urls_c2cb47b53ed2a67faf6562e7690c197a.map
│  │  │  ├─ c3
│  │  │  │  ├─ ImageSourceUtils_c3a0fa343677766a707de64af7f63eea
│  │  │  │  ├─ ImageSourceUtils_c3a0fa343677766a707de64af7f63eea.map
│  │  │  │  ├─ installGlobal_c3249346de13a181b6c569344afa9dcc
│  │  │  │  ├─ installGlobal_c3249346de13a181b6c569344afa9dcc.map
│  │  │  │  ├─ mock_c3372b870b34ef2c7267c8df5585c75b
│  │  │  │  ├─ mock_c3372b870b34ef2c7267c8df5585c75b.map
│  │  │  │  ├─ ShotField_c30196ab9a8a98724ecaffe88960cf7c
│  │  │  │  ├─ ShotField_c30196ab9a8a98724ecaffe88960cf7c.map
│  │  │  │  ├─ SkeletonGrid_c377d41805edbb2d66e37aee8a0ca6bb
│  │  │  │  ├─ SkeletonGrid_c377d41805edbb2d66e37aee8a0ca6bb.map
│  │  │  │  ├─ splitLayoutProps_c371d034ad9bcf273e6c859019314e8c
│  │  │  │  └─ splitLayoutProps_c371d034ad9bcf273e6c859019314e8c.map
│  │  │  ├─ c4
│  │  │  │  ├─ CoreModule_c4ae7bda8fac541413ceb9de502bab49
│  │  │  │  ├─ CoreModule_c4ae7bda8fac541413ceb9de502bab49.map
│  │  │  │  ├─ errorguard_c4750f815ecbc2e73803dc1fdfed79ca
│  │  │  │  ├─ errorguard_c4750f815ecbc2e73803dc1fdfed79ca.map
│  │  │  │  ├─ mock_c4edee94e4f7d549b86e28aedae37531
│  │  │  │  ├─ mock_c4edee94e4f7d549b86e28aedae37531.map
│  │  │  │  ├─ NativeAnimatedModule_c4a883133c319e8f5bc9d1700daebe45
│  │  │  │  ├─ NativeAnimatedModule_c4a883133c319e8f5bc9d1700daebe45.map
│  │  │  │  ├─ streams_c4e1f7985f3e21a21c7e773972b5acd4
│  │  │  │  ├─ streams_c4e1f7985f3e21a21c7e773972b5acd4.map
│  │  │  │  ├─ StyleSheet_c48de528c15edd901a25af05a32d0290
│  │  │  │  └─ StyleSheet_c48de528c15edd901a25af05a32d0290.map
│  │  │  ├─ c5
│  │  │  │  ├─ createAnimatedComponent_c59bdb0d1598d409c4c96cee835a7486
│  │  │  │  ├─ createAnimatedComponent_c59bdb0d1598d409c4c96cee835a7486.map
│  │  │  │  ├─ HoverState_c5328f9d9dbcf29ea7a5910327f3fc5e
│  │  │  │  ├─ HoverState_c5328f9d9dbcf29ea7a5910327f3fc5e.map
│  │  │  │  ├─ setup_c5d91ca3c1286542d4c537c14f066deb
│  │  │  │  └─ setup_c5d91ca3c1286542d4c537c14f066deb.map
│  │  │  ├─ c6
│  │  │  │  ├─ mock_c6bfdaee3ff69f681e1c9336431900a7
│  │  │  │  ├─ mock_c6bfdaee3ff69f681e1c9336431900a7.map
│  │  │  │  ├─ NativeI18nManager_c6a25f2ee37be84d808f05d62623f2d7
│  │  │  │  ├─ NativeI18nManager_c6a25f2ee37be84d808f05d62623f2d7.map
│  │  │  │  ├─ register_c66b02b51774c4b5d634aaa80dec05e2
│  │  │  │  ├─ register_c66b02b51774c4b5d634aaa80dec05e2.map
│  │  │  │  ├─ register_c6fcc094b567448e80e5b939cea67489
│  │  │  │  ├─ register_c6fcc094b567448e80e5b939cea67489.map
│  │  │  │  ├─ useMergeRefs_c6a0d3bf51269c58acde04873fbecaf9
│  │  │  │  └─ useMergeRefs_c6a0d3bf51269c58acde04873fbecaf9.map
│  │  │  ├─ c7
│  │  │  │  ├─ AndroidTextInputNativeComponent_c7ebaf5a13a801d737fb0ea69842108f
│  │  │  │  ├─ AndroidTextInputNativeComponent_c7ebaf5a13a801d737fb0ea69842108f.map
│  │  │  │  ├─ errorguard_c7ba6e81b09b252b7a6edca670741e85
│  │  │  │  ├─ errorguard_c7ba6e81b09b252b7a6edca670741e85.map
│  │  │  │  ├─ InitialWindownative_c7f7ac57207b2347f7834d08151c6155
│  │  │  │  ├─ InitialWindownative_c7f7ac57207b2347f7834d08151c6155.map
│  │  │  │  ├─ NativeSourceCode_c73e7782c66da5f1e3ff22a0f2e024e4
│  │  │  │  ├─ NativeSourceCode_c73e7782c66da5f1e3ff22a0f2e024e4.map
│  │  │  │  ├─ registerWebModule_c7a6db37bb3ecfd7477dd7930f49be6f
│  │  │  │  ├─ registerWebModule_c7a6db37bb3ecfd7477dd7930f49be6f.map
│  │  │  │  ├─ sha1_c76a915ee457bd3befcbacc3a176df8d
│  │  │  │  └─ sha1_c76a915ee457bd3befcbacc3a176df8d.map
│  │  │  ├─ c8
│  │  │  │  ├─ SkeletonList_c859dcdaa5f45735abd91d9eeb913dff
│  │  │  │  └─ SkeletonList_c859dcdaa5f45735abd91d9eeb913dff.map
│  │  │  ├─ c9
│  │  │  │  ├─ dangerousinternal_c902f3303143b9e3d4e85b2b600d535f
│  │  │  │  ├─ dangerousinternal_c902f3303143b9e3d4e85b2b600d535f.map
│  │  │  │  ├─ dismissKeyboard_c9ba5036fcb4adb9785e774fc7639bf0
│  │  │  │  ├─ dismissKeyboard_c9ba5036fcb4adb9785e774fc7639bf0.map
│  │  │  │  ├─ errors_c9cedb3994a593fc3851e1894058e361
│  │  │  │  ├─ errors_c9cedb3994a593fc3851e1894058e361.map
│  │  │  │  ├─ processTransform_c90750d8f007872e748bd26142379724
│  │  │  │  └─ processTransform_c90750d8f007872e748bd26142379724.map
│  │  │  ├─ ca
│  │  │  │  ├─ index_ca3bd4fb1f56495731e37d1e5d8a1696
│  │  │  │  ├─ index_ca3bd4fb1f56495731e37d1e5d8a1696.map
│  │  │  │  ├─ ShotDetailsModal_ca1234821ff52bdee37bc195d1d957f6
│  │  │  │  └─ ShotDetailsModal_ca1234821ff52bdee37bc195d1d957f6.map
│  │  │  ├─ cb
│  │  │  │  ├─ NativeAnimatedAllowlist_cbca7f64cd881a53b6acffb61fee9c2b
│  │  │  │  ├─ NativeAnimatedAllowlist_cbca7f64cd881a53b6acffb61fee9c2b.map
│  │  │  │  ├─ PlatformBaseViewConfig_cb4a67db2c2a56c4b3eab43040d86971
│  │  │  │  ├─ PlatformBaseViewConfig_cb4a67db2c2a56c4b3eab43040d86971.map
│  │  │  │  ├─ processTransformOrigin_cb7f8ed30ebbe2ad8927e01f00f046a3
│  │  │  │  ├─ processTransformOrigin_cb7f8ed30ebbe2ad8927e01f00f046a3.map
│  │  │  │  ├─ register_cbd1e8a466ce7b5afb5f6fd8d14f9f3a
│  │  │  │  ├─ register_cbd1e8a466ce7b5afb5f6fd8d14f9f3a.map
│  │  │  │  ├─ useShotDetails_cbe4819b99c00f1fdb4198bf0660ae44
│  │  │  │  └─ useShotDetails_cbe4819b99c00f1fdb4198bf0660ae44.map
│  │  │  ├─ cc
│  │  │  │  ├─ index_ccfc36c2b326eb455da702da84ae9a40
│  │  │  │  ├─ index_ccfc36c2b326eb455da702da84ae9a40.map
│  │  │  │  ├─ SwitchNativeComponent_cc0b27a7ef266f5055c49dcb0cef029e
│  │  │  │  └─ SwitchNativeComponent_cc0b27a7ef266f5055c49dcb0cef029e.map
│  │  │  ├─ cd
│  │  │  │  ├─ AnimatedColor_cd5bf9f0b327cc890f0e0ecb03af14c0
│  │  │  │  ├─ AnimatedColor_cd5bf9f0b327cc890f0e0ecb03af14c0.map
│  │  │  │  ├─ ShotNavigator_cd1b0fd4d3af34a9985e19deb2bf9e23
│  │  │  │  ├─ ShotNavigator_cd1b0fd4d3af34a9985e19deb2bf9e23.map
│  │  │  │  ├─ useBallCoordinatestest_cd718fd86717c2e0cde2a4d6197101b8
│  │  │  │  └─ useBallCoordinatestest_cd718fd86717c2e0cde2a4d6197101b8.map
│  │  │  ├─ ce
│  │  │  │  ├─ componentsShotNavigatortest_ce8137da8142b914681b69bc0d9188f5
│  │  │  │  ├─ componentsShotNavigatortest_ce8137da8142b914681b69bc0d9188f5.map
│  │  │  │  ├─ register_ce0f98eccddaa5868c6c1cb4c50c255d
│  │  │  │  ├─ register_ce0f98eccddaa5868c6c1cb4c50c255d.map
│  │  │  │  ├─ runtimenative_ce96506ae9b7d86d4491357181ce0c1b
│  │  │  │  ├─ runtimenative_ce96506ae9b7d86d4491357181ce0c1b.map
│  │  │  │  ├─ TouchableWithoutFeedback_ce3e57a40b1545e05ce01071e6f984ec
│  │  │  │  ├─ TouchableWithoutFeedback_ce3e57a40b1545e05ce01071e6f984ec.map
│  │  │  │  ├─ VirtualizedListContext_ceab933b8066a09c37fc5c95fb349341
│  │  │  │  └─ VirtualizedListContext_ceab933b8066a09c37fc5c95fb349341.map
│  │  │  ├─ cf
│  │  │  │  ├─ it_cfb79932a568024dee87597a1b85bc16
│  │  │  │  ├─ PlatformColorValueTypesios_cf0b787c32ecb767e413cbbe0f032dfc
│  │  │  │  ├─ PlatformColorValueTypesios_cf0b787c32ecb767e413cbbe0f032dfc.map
│  │  │  │  ├─ ReactNativeRendererdev_cfb6bdc92f1f8a591f88755ba8fff30c
│  │  │  │  ├─ ReactNativeRendererdev_cfb6bdc92f1f8a591f88755ba8fff30c.map
│  │  │  │  ├─ TeamFilterChips_cfb53142592fe734e0aa72497299b686
│  │  │  │  └─ TeamFilterChips_cfb53142592fe734e0aa72497299b686.map
│  │  │  ├─ d0
│  │  │  │  ├─ AnimatedModulo_d074e60007e55a74b5685345eb05ce19
│  │  │  │  ├─ AnimatedModulo_d074e60007e55a74b5685345eb05ce19.map
│  │  │  │  ├─ Animation_d064acd2b0ff0bbb19888dc7e18b000c
│  │  │  │  ├─ Animation_d064acd2b0ff0bbb19888dc7e18b000c.map
│  │  │  │  ├─ byteCounter_d016340f90866a129a88eb4adc03b78a
│  │  │  │  ├─ byteCounter_d016340f90866a129a88eb4adc03b78a.map
│  │  │  │  ├─ dangerousinternal_d00a3430b05fede565b5c3097616b9f6
│  │  │  │  ├─ dangerousinternal_d00a3430b05fede565b5c3097616b9f6.map
│  │  │  │  ├─ formDots_d05af7023ac470ddf9800e8881709078
│  │  │  │  ├─ formDots_d05af7023ac470ddf9800e8881709078.map
│  │  │  │  ├─ index_d0690fac960a2046081e572cfbecc672
│  │  │  │  ├─ index_d0690fac960a2046081e572cfbecc672.map
│  │  │  │  ├─ NativeDeviceInfo_d08e03e5a08c1b1a829d2b68fa393c42
│  │  │  │  └─ NativeDeviceInfo_d08e03e5a08c1b1a829d2b68fa393c42.map
│  │  │  ├─ d1
│  │  │  │  ├─ AnimatedNode_d145866cad540fc1f756812ff43da49e
│  │  │  │  ├─ AnimatedNode_d145866cad540fc1f756812ff43da49e.map
│  │  │  │  ├─ index_d144abc332eadd636fdbcb15dbac1d4d
│  │  │  │  └─ index_d144abc332eadd636fdbcb15dbac1d4d.map
│  │  │  ├─ d2
│  │  │  │  ├─ AnimatedNode_d20edb360ebf78250144411fe3d3f15b
│  │  │  │  ├─ AnimatedNode_d20edb360ebf78250144411fe3d3f15b.map
│  │  │  │  ├─ AnimatedStyle_d21a572a6a7bf2a0bb0b862590e03fd8
│  │  │  │  ├─ AnimatedStyle_d21a572a6a7bf2a0bb0b862590e03fd8.map
│  │  │  │  ├─ AnimatedSubtraction_d2f102a43ba9b9f1bddaf921e6b988de
│  │  │  │  ├─ AnimatedSubtraction_d2f102a43ba9b9f1bddaf921e6b988de.map
│  │  │  │  ├─ parseErrorStack_d28a67f2a9a7b5f587ea6c6d88f15ede
│  │  │  │  ├─ parseErrorStack_d28a67f2a9a7b5f587ea6c6d88f15ede.map
│  │  │  │  ├─ requireNativeComponent_d2ee7a23a2d5c5119f557f6b47537c4c
│  │  │  │  └─ requireNativeComponent_d2ee7a23a2d5c5119f557f6b47537c4c.map
│  │  │  ├─ d3
│  │  │  │  ├─ matricesDiffer_d3c1d809a9763360a4857fc74e9c9d96
│  │  │  │  ├─ matricesDiffer_d3c1d809a9763360a4857fc74e9c9d96.map
│  │  │  │  ├─ NativeSoundManager_d32d6274b5590f278623cc1c2524bee7
│  │  │  │  └─ NativeSoundManager_d32d6274b5590f278623cc1c2524bee7.map
│  │  │  ├─ d4
│  │  │  │  ├─ AnimatedMock_d4bde323afd1bca10b915a510b5218ba
│  │  │  │  ├─ AnimatedMock_d4bde323afd1bca10b915a510b5218ba.map
│  │  │  │  ├─ dangerousinternal_d428988a0871717e8172ba38ca05c813
│  │  │  │  ├─ dangerousinternal_d428988a0871717e8172ba38ca05c813.map
│  │  │  │  ├─ ImportMetaRegistry_d450ef0161cead9a176e4f1f01a8073f
│  │  │  │  ├─ ImportMetaRegistry_d450ef0161cead9a176e4f1f01a8073f.map
│  │  │  │  ├─ MessageQueue_d40c11873711b40e43987777ac8d19ed
│  │  │  │  ├─ MessageQueue_d40c11873711b40e43987777ac8d19ed.map
│  │  │  │  ├─ NativeSourceCode_d4954601d1970c5e4722e10167aee4c1
│  │  │  │  ├─ NativeSourceCode_d4954601d1970c5e4722e10167aee4c1.map
│  │  │  │  ├─ StyleSheetExports_d4573647b3457b382ef11a5e9e2338e9
│  │  │  │  ├─ StyleSheetExports_d4573647b3457b382ef11a5e9e2338e9.map
│  │  │  │  ├─ useShotDetails_d483a0e89228df102ee6f32003019f62
│  │  │  │  ├─ useShotDetails_d483a0e89228df102ee6f32003019f62.map
│  │  │  │  ├─ ViewNativeComponent_d42d769255a2b41a54c48615772dd47a
│  │  │  │  └─ ViewNativeComponent_d42d769255a2b41a54c48615772dd47a.map
│  │  │  ├─ d5
│  │  │  │  ├─ componentsTeamFilterChipstest_d5e140ad21d31ae19990ba74ea5e713a
│  │  │  │  ├─ componentsTeamFilterChipstest_d5e140ad21d31ae19990ba74ea5e713a.map
│  │  │  │  ├─ getDevServer_d5daa19791d6aeefec58688abfbc96ce
│  │  │  │  ├─ getDevServer_d5daa19791d6aeefec58688abfbc96ce.map
│  │  │  │  ├─ index_d565237f1eb8b61779af73a13d2f4212
│  │  │  │  ├─ index_d565237f1eb8b61779af73a13d2f4212.map
│  │  │  │  ├─ installGlobal_d55246d79ca1e3b9e24b5ef34bd0f0b8
│  │  │  │  ├─ installGlobal_d55246d79ca1e3b9e24b5ef34bd0f0b8.map
│  │  │  │  ├─ ScrollView_d5852d70ab5b61b8546a60256e9c7523
│  │  │  │  └─ ScrollView_d5852d70ab5b61b8546a60256e9c7523.map
│  │  │  ├─ d6
│  │  │  │  ├─ AnimatedWithChildren_d65ee18bd342388ebec93c67bbec3e74
│  │  │  │  ├─ AnimatedWithChildren_d65ee18bd342388ebec93c67bbec3e74.map
│  │  │  │  ├─ getBundleUrlnative_d6e8414b64cc2c28e3dadc276e68184c
│  │  │  │  ├─ getBundleUrlnative_d6e8414b64cc2c28e3dadc276e68184c.map
│  │  │  │  ├─ index_d60343850da5d0b0f533b826ea698e23
│  │  │  │  ├─ index_d60343850da5d0b0f533b826ea698e23.map
│  │  │  │  ├─ LayoutAnimation_d6af271eb31052e4b31b2073c3080d71
│  │  │  │  ├─ LayoutAnimation_d6af271eb31052e4b31b2073c3080d71.map
│  │  │  │  ├─ NativeModalManager_d6bd1998f7482abcfe1de05ebf5da19e
│  │  │  │  ├─ NativeModalManager_d6bd1998f7482abcfe1de05ebf5da19e.map
│  │  │  │  ├─ reactnativeenv_d6a6d8a15c5446f8a118b261bce9b027
│  │  │  │  ├─ reactnativeenv_d6a6d8a15c5446f8a118b261bce9b027.map
│  │  │  │  ├─ StyleSheetExports_d662a71949210926be133964a4e5059f
│  │  │  │  ├─ StyleSheetExports_d662a71949210926be133964a4e5059f.map
│  │  │  │  ├─ TodayScreenspec_d67d31a9047192d15bfb2a6b872dbabe
│  │  │  │  ├─ TodayScreenspec_d67d31a9047192d15bfb2a6b872dbabe.map
│  │  │  │  ├─ TurboModuleRegistry_d6191eb61f640f66d7f7bc63b4831c2a
│  │  │  │  └─ TurboModuleRegistry_d6191eb61f640f66d7f7bc63b4831c2a.map
│  │  │  ├─ d7
│  │  │  │  ├─ NativeSourceCode_d77412527a9075236ad7bf677cb2b864
│  │  │  │  └─ NativeSourceCode_d77412527a9075236ad7bf677cb2b864.map
│  │  │  ├─ d8
│  │  │  │  ├─ ErrorView_d8297a251c51682310266b90b49f2ebd
│  │  │  │  ├─ ErrorView_d8297a251c51682310266b90b49f2ebd.map
│  │  │  │  ├─ ErrorView_d8cc7d0fcfffc15d95f3dce8107a7a30
│  │  │  │  ├─ ErrorView_d8cc7d0fcfffc15d95f3dce8107a7a30.map
│  │  │  │  ├─ NativeDeviceInfo_d8bafe2d1850fce8345a6adf08d68dde
│  │  │  │  └─ NativeDeviceInfo_d8bafe2d1850fce8345a6adf08d68dde.map
│  │  │  ├─ d9
│  │  │  │  ├─ LogBoxNotificationCountBadge_d9969c11cbaa9a86a18a992c0a3adad6
│  │  │  │  ├─ LogBoxNotificationCountBadge_d9969c11cbaa9a86a18a992c0a3adad6.map
│  │  │  │  ├─ processTransform_d94ac38a56a62517b063b803ca2b275f
│  │  │  │  ├─ processTransform_d94ac38a56a62517b063b803ca2b275f.map
│  │  │  │  ├─ RCTDeviceEventEmitter_d9d8115275315e2422b2a328e67ab742
│  │  │  │  ├─ RCTDeviceEventEmitter_d9d8115275315e2422b2a328e67ab742.map
│  │  │  │  ├─ warnOnce_d9e9470506a9a310100c19b258872a17
│  │  │  │  └─ warnOnce_d9e9470506a9a310100c19b258872a17.map
│  │  │  ├─ da
│  │  │  │  ├─ AndroidHorizontalScrollContentViewNativeComponent_da22be9f239a5a8afa774f9f94f8654e
│  │  │  │  ├─ AndroidHorizontalScrollContentViewNativeComponent_da22be9f239a5a8afa774f9f94f8654e.map
│  │  │  │  ├─ flattenStyle_dadbe19a671f6b1c00c340ea38095108
│  │  │  │  ├─ flattenStyle_dadbe19a671f6b1c00c340ea38095108.map
│  │  │  │  ├─ index_da51d2371993430f027d52c4b3f5a00b
│  │  │  │  ├─ index_da51d2371993430f027d52c4b3f5a00b.map
│  │  │  │  ├─ reactnativeenv_da4ed1530f39f84a8fc00e017ff4fe19
│  │  │  │  └─ reactnativeenv_da4ed1530f39f84a8fc00e017ff4fe19.map
│  │  │  ├─ db
│  │  │  │  ├─ CoreModule_db062d5a4d618251fbfccf4d1e887aaa
│  │  │  │  ├─ CoreModule_db062d5a4d618251fbfccf4d1e887aaa.map
│  │  │  │  ├─ NativeI18nManager_db85f12bd867f097b2dbd6ee45f44f53
│  │  │  │  └─ NativeI18nManager_db85f12bd867f097b2dbd6ee45f44f53.map
│  │  │  ├─ dc
│  │  │  │  ├─ shouldUseTurboAnimatedModule_dcdcf4ba9bd7916a610157025937233e
│  │  │  │  ├─ shouldUseTurboAnimatedModule_dcdcf4ba9bd7916a610157025937233e.map
│  │  │  │  ├─ Text_dc7651eeb6684f118979d6db4ab46c42
│  │  │  │  └─ Text_dc7651eeb6684f118979d6db4ab46c42.map
│  │  │  ├─ dd
│  │  │  │  ├─ SharedRef_dd0962dddd6d843e76cf6166ca80c1c5
│  │  │  │  ├─ SharedRef_dd0962dddd6d843e76cf6166ca80c1c5.map
│  │  │  │  ├─ usePressability_dd268d83b32a2476dc74697c5fade3f3
│  │  │  │  └─ usePressability_dd268d83b32a2476dc74697c5fade3f3.map
│  │  │  ├─ de
│  │  │  │  ├─ ImageInjection_de08fefcd6e0c2b2fab2c357a956e6ed
│  │  │  │  ├─ ImageInjection_de08fefcd6e0c2b2fab2c357a956e6ed.map
│  │  │  │  ├─ useBallCoordinatestest_de94262416820aff91e0232c6d1d41c6
│  │  │  │  ├─ useBallCoordinatestest_de94262416820aff91e0232c6d1d41c6.map
│  │  │  │  ├─ useRefEffect_deb7dd94d57af0f6ea9f263afa85f7b0
│  │  │  │  └─ useRefEffect_deb7dd94d57af0f6ea9f263afa85f7b0.map
│  │  │  ├─ df
│  │  │  │  ├─ AnimatedAddition_dfa5691aa83c5538b7b2fcd5527fdc15
│  │  │  │  ├─ AnimatedAddition_dfa5691aa83c5538b7b2fcd5527fdc15.map
│  │  │  │  ├─ ShotField_df4880fca97628e0a3482281abc99934
│  │  │  │  ├─ ShotField_df4880fca97628e0a3482281abc99934.map
│  │  │  │  ├─ useMatchdayMatchesprefetchtest_dfe5d1dfffa6e016c7392d1418d641a6
│  │  │  │  └─ useMatchdayMatchesprefetchtest_dfe5d1dfffa6e016c7392d1418d641a6.map
│  │  │  ├─ e0
│  │  │  │  ├─ AppContainer_e0f5c4af61e5541f4dd9094d52e438fd
│  │  │  │  ├─ AppContainer_e0f5c4af61e5541f4dd9094d52e438fd.map
│  │  │  │  ├─ InitializeCore_e072624a2abb0c367867935449855333
│  │  │  │  ├─ InitializeCore_e072624a2abb0c367867935449855333.map
│  │  │  │  ├─ logger_e03fa87803da068e06e4d31dadc7a718
│  │  │  │  ├─ logger_e03fa87803da068e06e4d31dadc7a718.map
│  │  │  │  ├─ NativePlatformConstantsIOS_e095a6a1bd2a3dd9697467cf4d2c1b57
│  │  │  │  ├─ NativePlatformConstantsIOS_e095a6a1bd2a3dd9697467cf4d2c1b57.map
│  │  │  │  ├─ ReactNativePrivateInterface_e0ae677860ea60c4ca2fabbf31ee3075
│  │  │  │  └─ ReactNativePrivateInterface_e0ae677860ea60c4ca2fabbf31ee3075.map
│  │  │  ├─ e1
│  │  │  │  ├─ AnimatedValue_e1f03d45ef1072213efed6705135f204
│  │  │  │  ├─ AnimatedValue_e1f03d45ef1072213efed6705135f204.map
│  │  │  │  ├─ composeStyles_e18c42854fa728bb570ff57190f40176
│  │  │  │  ├─ composeStyles_e18c42854fa728bb570ff57190f40176.map
│  │  │  │  ├─ DuelsTeamsScreen_e1353f0c41dd72a6bd43b37551bc8b8b
│  │  │  │  ├─ DuelsTeamsScreen_e1353f0c41dd72a6bd43b37551bc8b8b.map
│  │  │  │  ├─ EmptyState_e1bd2f293c653954ca53b510746a0928
│  │  │  │  ├─ EmptyState_e1bd2f293c653954ca53b510746a0928.map
│  │  │  │  ├─ MessageQueue_e11ac3652fdf928ca3821631c5c5aa11
│  │  │  │  ├─ MessageQueue_e11ac3652fdf928ca3821631c5c5aa11.map
│  │  │  │  ├─ Modal_e17795886d344b995f45fca37590123e
│  │  │  │  ├─ Modal_e17795886d344b995f45fca37590123e.map
│  │  │  │  ├─ NativeModule_e17837d2b914430738b8d83995d9736e
│  │  │  │  ├─ NativeModule_e17837d2b914430738b8d83995d9736e.map
│  │  │  │  ├─ setUpJsLoggerfx_e19a88847187f1165dfcd59d04dd6441
│  │  │  │  ├─ setUpJsLoggerfx_e19a88847187f1165dfcd59d04dd6441.map
│  │  │  │  ├─ sha1_e1ba6740472644e44c277837c8e9b180
│  │  │  │  ├─ sha1_e1ba6740472644e44c277837c8e9b180.map
│  │  │  │  ├─ VirtualizeUtils_e15454b7c13c60673e2dbb27d6e5ae55
│  │  │  │  └─ VirtualizeUtils_e15454b7c13c60673e2dbb27d6e5ae55.map
│  │  │  ├─ e2
│  │  │  │  ├─ it_e2c59172df45c8fed4fa4421c29abaf5
│  │  │  │  ├─ NativePlatformConstantsIOS_e2808b86342846386f9a84826d74f3d4
│  │  │  │  ├─ NativePlatformConstantsIOS_e2808b86342846386f9a84826d74f3d4.map
│  │  │  │  ├─ Systrace_e24c52d98e775a55039c6c36bdc3c3c0
│  │  │  │  └─ Systrace_e24c52d98e775a55039c6c36bdc3c3c0.map
│  │  │  ├─ e3
│  │  │  │  ├─ client_e35c2dea13455ec1c135adc3e5a8e508
│  │  │  │  ├─ client_e35c2dea13455ec1c135adc3e5a8e508.map
│  │  │  │  ├─ getBundleUrlnative_e38f5da67e5acb30497d93ac0e3a4da0
│  │  │  │  ├─ getBundleUrlnative_e38f5da67e5acb30497d93ac0e3a4da0.map
│  │  │  │  ├─ installGlobal_e3fd09f70bb45d437f975ea38db046f1
│  │  │  │  ├─ installGlobal_e3fd09f70bb45d437f975ea38db046f1.map
│  │  │  │  ├─ Platformios_e37001acc4ec6b78d89ace94637947d1
│  │  │  │  ├─ Platformios_e37001acc4ec6b78d89ace94637947d1.map
│  │  │  │  ├─ TurboModuleRegistry_e3390364f43ddd4d367acceb5da5c9af
│  │  │  │  └─ TurboModuleRegistry_e3390364f43ddd4d367acceb5da5c9af.map
│  │  │  ├─ e4
│  │  │  │  ├─ EventEmitter_e4418032c8999e53b1f2ca61ab80f8af
│  │  │  │  ├─ EventEmitter_e4418032c8999e53b1f2ca61ab80f8af.map
│  │  │  │  ├─ RCTSingelineTextInputNativeComponent_e4a164e70338a29ae32abadc03498eb0
│  │  │  │  └─ RCTSingelineTextInputNativeComponent_e4a164e70338a29ae32abadc03498eb0.map
│  │  │  ├─ e5
│  │  │  │  ├─ CodedError_e5382ea116a952a8750a6b9c478f46cd
│  │  │  │  ├─ CodedError_e5382ea116a952a8750a6b9c478f46cd.map
│  │  │  │  ├─ indexweb_e52d54a36f3f5577eb5bd48c47dc3c06
│  │  │  │  ├─ indexweb_e52d54a36f3f5577eb5bd48c47dc3c06.map
│  │  │  │  ├─ it_e52a2f791e8a506102c011a68e8591dc
│  │  │  │  ├─ Pressability_e5befbfccf9595babb7b46bb058f55eb
│  │  │  │  ├─ Pressability_e5befbfccf9595babb7b46bb058f55eb.map
│  │  │  │  ├─ RCTDeviceEventEmitter_e5830a77d8952f9aac59aa52c12a46ff
│  │  │  │  ├─ RCTDeviceEventEmitter_e5830a77d8952f9aac59aa52c12a46ff.map
│  │  │  │  ├─ reload_e5a57dfd5ba5cb15de7e325eca2da596
│  │  │  │  └─ reload_e5a57dfd5ba5cb15de7e325eca2da596.map
│  │  │  ├─ e6
│  │  │  │  ├─ jestsetup_e6dc929c63cd403c67fce8d623f872c6
│  │  │  │  ├─ jestsetup_e6dc929c63cd403c67fce8d623f872c6.map
│  │  │  │  ├─ ScrollViewCommands_e60ca63c391885e9575c7e9419b1b00a
│  │  │  │  ├─ ScrollViewCommands_e60ca63c391885e9575c7e9419b1b00a.map
│  │  │  │  ├─ ShotNavigator_e60cad2a3db3ab3745cb112c17687cf1
│  │  │  │  └─ ShotNavigator_e60cad2a3db3ab3745cb112c17687cf1.map
│  │  │  ├─ e7
│  │  │  │  ├─ pointsDiffer_e717e73c420ce00abf1c7d45d8c79a6b
│  │  │  │  ├─ pointsDiffer_e717e73c420ce00abf1c7d45d8c79a6b.map
│  │  │  │  ├─ PressabilityDebug_e73f98942294f5d81ccb04e9ba6ed974
│  │  │  │  ├─ PressabilityDebug_e73f98942294f5d81ccb04e9ba6ed974.map
│  │  │  │  ├─ processFontVariant_e727745272de708ca4c3e0bbed745cd8
│  │  │  │  ├─ processFontVariant_e727745272de708ca4c3e0bbed745cd8.map
│  │  │  │  ├─ useResolveFixture_e7839b3d4e9009e37407c975d3878f91
│  │  │  │  └─ useResolveFixture_e7839b3d4e9009e37407c975d3878f91.map
│  │  │  ├─ e8
│  │  │  │  ├─ AnimatedInterpolation_e8d2ed0cc73637e87b3ec2303ab2ed35
│  │  │  │  ├─ AnimatedInterpolation_e8d2ed0cc73637e87b3ec2303ab2ed35.map
│  │  │  │  ├─ MatchesScreen_e8676ab35f8657810d438b15b745bad4
│  │  │  │  ├─ MatchesScreen_e8676ab35f8657810d438b15b745bad4.map
│  │  │  │  ├─ ShotDetailsModal_e87c3de458665e8d1efe6fc4ac1e7e7b
│  │  │  │  └─ ShotDetailsModal_e87c3de458665e8d1efe6fc4ac1e7e7b.map
│  │  │  ├─ e9
│  │  │  │  ├─ createAnimatedPropsMemoHook_e999b9ef395fb145c49b43729360bbd8
│  │  │  │  ├─ createAnimatedPropsMemoHook_e999b9ef395fb145c49b43729360bbd8.map
│  │  │  │  ├─ NativeSafeAreaContext_e90de9f272f61897ed1e9bd49734d841
│  │  │  │  ├─ NativeSafeAreaContext_e90de9f272f61897ed1e9bd49734d841.map
│  │  │  │  ├─ Text_e94bf5c88908b93ed82a3e0badba2997
│  │  │  │  └─ Text_e94bf5c88908b93ed82a3e0badba2997.map
│  │  │  ├─ ea
│  │  │  │  ├─ AnimatedMock_ea530b5bdcad8830a94af418992b75da
│  │  │  │  ├─ AnimatedMock_ea530b5bdcad8830a94af418992b75da.map
│  │  │  │  ├─ AnimatedView_eae2cd20e349a24f4cde05be56f2077e
│  │  │  │  ├─ AnimatedView_eae2cd20e349a24f4cde05be56f2077e.map
│  │  │  │  ├─ Dimensions_eaa4b9b804ae5b9ad359f21712999c39
│  │  │  │  ├─ Dimensions_eaa4b9b804ae5b9ad359f21712999c39.map
│  │  │  │  ├─ VirtualizeUtils_ea51523a10f456896afddc72d1934869
│  │  │  │  └─ VirtualizeUtils_ea51523a10f456896afddc72d1934869.map
│  │  │  ├─ eb
│  │  │  │  ├─ indexweb_eb236bda7ba9136b12fd0ab007e8958b
│  │  │  │  ├─ indexweb_eb236bda7ba9136b12fd0ab007e8958b.map
│  │  │  │  ├─ jestsetup_ebec46f97200667dcfd7c2e41faa9631
│  │  │  │  ├─ jestsetup_ebec46f97200667dcfd7c2e41faa9631.map
│  │  │  │  ├─ NativeModules_eb0a2dce8024c7b8f55c880fc8e91b84
│  │  │  │  └─ NativeModules_eb0a2dce8024c7b8f55c880fc8e91b84.map
│  │  │  ├─ ec
│  │  │  │  ├─ AnimatedView_ec65c96f6eb8198e2b3b7d7c18336147
│  │  │  │  ├─ AnimatedView_ec65c96f6eb8198e2b3b7d7c18336147.map
│  │  │  │  ├─ field_ec883907dc4e7062931d3ae6d7752e24
│  │  │  │  ├─ field_ec883907dc4e7062931d3ae6d7752e24.map
│  │  │  │  ├─ LegacyEventEmitter_ec4704d450bdbd3cf616bddf4225aa38
│  │  │  │  ├─ LegacyEventEmitter_ec4704d450bdbd3cf616bddf4225aa38.map
│  │  │  │  ├─ NativeDeviceInfo_ecdc194450067273d48ec473415a6fa3
│  │  │  │  ├─ NativeDeviceInfo_ecdc194450067273d48ec473415a6fa3.map
│  │  │  │  ├─ SharedObject_ec380841342dda6bf876afc49a2a8f6b
│  │  │  │  ├─ SharedObject_ec380841342dda6bf876afc49a2a8f6b.map
│  │  │  │  ├─ TimingAnimation_ec59475d0872d63251b9475e07f585a1
│  │  │  │  └─ TimingAnimation_ec59475d0872d63251b9475e07f585a1.map
│  │  │  ├─ ed
│  │  │  │  ├─ BatchedBridge_ed108f34b06f9691305314c67d64d656
│  │  │  │  ├─ BatchedBridge_ed108f34b06f9691305314c67d64d656.map
│  │  │  │  ├─ LogBoxStyle_ed48114624259d71e51ddd6a495b0764
│  │  │  │  ├─ LogBoxStyle_ed48114624259d71e51ddd6a495b0764.map
│  │  │  │  ├─ NativeModalManager_edf9e90f093b8233e96b1b7f6945213a
│  │  │  │  ├─ NativeModalManager_edf9e90f093b8233e96b1b7f6945213a.map
│  │  │  │  ├─ RCTTextInputViewConfig_edab12e2de4edccde2b0d6fe65a557ab
│  │  │  │  ├─ RCTTextInputViewConfig_edab12e2de4edccde2b0d6fe65a557ab.map
│  │  │  │  ├─ requireNativeModule_ed8b9fab1ba4d64e95e51611beee42b6
│  │  │  │  ├─ requireNativeModule_ed8b9fab1ba4d64e95e51611beee42b6.map
│  │  │  │  ├─ TeamOverviewTabScreentest_ed3b9837b7ded036376ff00ad1838999
│  │  │  │  ├─ TeamOverviewTabScreentest_ed3b9837b7ded036376ff00ad1838999.map
│  │  │  │  ├─ TeamOverviewTabScreen_eddc73d3a417ec73fa6d6497f0295e36
│  │  │  │  └─ TeamOverviewTabScreen_eddc73d3a417ec73fa6d6497f0295e36.map
│  │  │  ├─ ee
│  │  │  │  ├─ CompareAdhocScreenspec_ee693e8d92ca3bcd54c7de4cead9d6d9
│  │  │  │  ├─ CompareAdhocScreenspec_ee693e8d92ca3bcd54c7de4cead9d6d9.map
│  │  │  │  ├─ RendererProxy_ee6d2e41dc9d97dd7be106ca3dc299b3
│  │  │  │  ├─ RendererProxy_ee6d2e41dc9d97dd7be106ca3dc299b3.map
│  │  │  │  ├─ streams_eea735e71eccae07957829c3ce0294ea
│  │  │  │  └─ streams_eea735e71eccae07957829c3ce0294ea.map
│  │  │  ├─ ef
│  │  │  │  ├─ AnimatedTransform_eff033758e9fe2761d4cef1f29bcb3d6
│  │  │  │  ├─ AnimatedTransform_eff033758e9fe2761d4cef1f29bcb3d6.map
│  │  │  │  ├─ getBundleUrlnative_eff2deef0d23a90cd0054329513f2637
│  │  │  │  ├─ getBundleUrlnative_eff2deef0d23a90cd0054329513f2637.map
│  │  │  │  ├─ NativeSourceCode_ef4c860085bb982fc777d743e93195ba
│  │  │  │  ├─ NativeSourceCode_ef4c860085bb982fc777d743e93195ba.map
│  │  │  │  ├─ processFilter_ef2e8c3c15f243b043f71ebd67026f0a
│  │  │  │  ├─ processFilter_ef2e8c3c15f243b043f71ebd67026f0a.map
│  │  │  │  ├─ ReactFiberErrorDialog_ef44f282b9796c84ec4439d0dfd626e4
│  │  │  │  ├─ ReactFiberErrorDialog_ef44f282b9796c84ec4439d0dfd626e4.map
│  │  │  │  ├─ reactnativeenv_efea66059b23d8046ad5f2b251e70f4b
│  │  │  │  ├─ reactnativeenv_efea66059b23d8046ad5f2b251e70f4b.map
│  │  │  │  ├─ View_efdeebcc68764de16f1b4d52b75c8fc7
│  │  │  │  └─ View_efdeebcc68764de16f1b4d52b75c8fc7.map
│  │  │  ├─ f0
│  │  │  │  ├─ ImportMetaRegistry_f0497f2f40921aa468058de0a35099f5
│  │  │  │  ├─ ImportMetaRegistry_f0497f2f40921aa468058de0a35099f5.map
│  │  │  │  ├─ tokens_f03c2f463733b9879bb68a0acfa11811
│  │  │  │  └─ tokens_f03c2f463733b9879bb68a0acfa11811.map
│  │  │  ├─ f1
│  │  │  │  ├─ SharedObject_f15a0ddd5b8d09353f4ca020a6904cb2
│  │  │  │  └─ SharedObject_f15a0ddd5b8d09353f4ca020a6904cb2.map
│  │  │  ├─ f2
│  │  │  │  ├─ processFontVariant_f20c1ad91848fcd43c8ba3ed7e98fc36
│  │  │  │  ├─ processFontVariant_f20c1ad91848fcd43c8ba3ed7e98fc36.map
│  │  │  │  ├─ symbolicateStackTrace_f2bb58cc5b9cb9e20bd6b1b8ec8b2c2e
│  │  │  │  └─ symbolicateStackTrace_f2bb58cc5b9cb9e20bd6b1b8ec8b2c2e.map
│  │  │  ├─ f3
│  │  │  │  ├─ field_f3dd94f3c6f03149e5651967294885bf
│  │  │  │  ├─ field_f3dd94f3c6f03149e5651967294885bf.map
│  │  │  │  ├─ insetsDiffer_f3a90fa01e57ad544fc8d4cc007958a0
│  │  │  │  ├─ insetsDiffer_f3a90fa01e57ad544fc8d4cc007958a0.map
│  │  │  │  ├─ scope_f381a43abf584e5ccf7461da0f50bec8
│  │  │  │  └─ scope_f381a43abf584e5ccf7461da0f50bec8.map
│  │  │  ├─ f4
│  │  │  │  ├─ AnimatedInterpolation_f451ec9dad586b3e07d9b98a1ee38b1f
│  │  │  │  ├─ AnimatedInterpolation_f451ec9dad586b3e07d9b98a1ee38b1f.map
│  │  │  │  ├─ CoreModule_f4d1332342d5705cfbfa2c3ee1d628a5
│  │  │  │  ├─ CoreModule_f4d1332342d5705cfbfa2c3ee1d628a5.map
│  │  │  │  ├─ ImageViewNativeComponent_f4efd74deca8923d23106b43340abd43
│  │  │  │  ├─ ImageViewNativeComponent_f4efd74deca8923d23106b43340abd43.map
│  │  │  │  ├─ NativeComponentRegistry_f4ab99a80719b8c1cd30a37c1ee83f45
│  │  │  │  └─ NativeComponentRegistry_f4ab99a80719b8c1cd30a37c1ee83f45.map
│  │  │  ├─ f5
│  │  │  │  ├─ mock_f50ab10d7458493b7fca99fe405887de
│  │  │  │  └─ mock_f50ab10d7458493b7fca99fe405887de.map
│  │  │  ├─ f6
│  │  │  │  ├─ ImportMetaRegistry_f63a8134ce50eb96da1c8abb29c7343a
│  │  │  │  ├─ ImportMetaRegistry_f63a8134ce50eb96da1c8abb29c7343a.map
│  │  │  │  ├─ mock_f6f793c9954dd601c6bf887b74f58860
│  │  │  │  ├─ mock_f6f793c9954dd601c6bf887b74f58860.map
│  │  │  │  ├─ NativeKeyboardObserver_f642ffe64d295941c016ebcf4d0b8d65
│  │  │  │  ├─ NativeKeyboardObserver_f642ffe64d295941c016ebcf4d0b8d65.map
│  │  │  │  ├─ Platform_f6c67a0f68202c5fdc3096865d212bdf
│  │  │  │  └─ Platform_f6c67a0f68202c5fdc3096865d212bdf.map
│  │  │  ├─ f7
│  │  │  │  ├─ index_f745590708f3d5a1171b8be3e070c7ad
│  │  │  │  ├─ index_f745590708f3d5a1171b8be3e070c7ad.map
│  │  │  │  ├─ SafeAreaView_INTERNAL_DO_NOT_USE_f7beb66d358017e266cceb2bce5bd2bf
│  │  │  │  └─ SafeAreaView_INTERNAL_DO_NOT_USE_f7beb66d358017e266cceb2bce5bd2bf.map
│  │  │  ├─ f8
│  │  │  │  ├─ ErrorUtils_f89564fb388ffe1b11c83a1bbc4fe474
│  │  │  │  ├─ ErrorUtils_f89564fb388ffe1b11c83a1bbc4fe474.map
│  │  │  │  ├─ indexweb_f896da76922a300671321663555313cc
│  │  │  │  ├─ indexweb_f896da76922a300671321663555313cc.map
│  │  │  │  ├─ schemas_f802ef23a997e99b9dcfc9c56860721e
│  │  │  │  ├─ schemas_f802ef23a997e99b9dcfc9c56860721e.map
│  │  │  │  ├─ SwitchNativeComponent_f84a8c6a9f1108eae5db80c7f041fba1
│  │  │  │  ├─ SwitchNativeComponent_f84a8c6a9f1108eae5db80c7f041fba1.map
│  │  │  │  ├─ teamStats_f8e456167a88ae149a7992729955ebf7
│  │  │  │  ├─ teamStats_f8e456167a88ae149a7992729955ebf7.map
│  │  │  │  ├─ useMatchdayMatches_f8cb149f82d14a804e45d5cc49e2f0b7
│  │  │  │  └─ useMatchdayMatches_f8cb149f82d14a804e45d5cc49e2f0b7.map
│  │  │  ├─ f9
│  │  │  │  ├─ AnimatedDivision_f9862dbb7925239b8e254616e99a830d
│  │  │  │  ├─ AnimatedDivision_f9862dbb7925239b8e254616e99a830d.map
│  │  │  │  ├─ Easing_f96ded1eb0bab7cb0010e5f51836e4f5
│  │  │  │  ├─ Easing_f96ded1eb0bab7cb0010e5f51836e4f5.map
│  │  │  │  ├─ EmptyState_f946f13870ec82f562070aeba8b213c1
│  │  │  │  ├─ EmptyState_f946f13870ec82f562070aeba8b213c1.map
│  │  │  │  ├─ index_f932180e3f5546f262f720e1fe108c5a
│  │  │  │  ├─ index_f932180e3f5546f262f720e1fe108c5a.map
│  │  │  │  ├─ TextNativeComponent_f9b2fdee701341c974a1ded3c0b0f7db
│  │  │  │  └─ TextNativeComponent_f9b2fdee701341c974a1ded3c0b0f7db.map
│  │  │  ├─ fa
│  │  │  │  ├─ Constants_face8760e5412cc8dc2d4039a4070b05
│  │  │  │  ├─ Constants_face8760e5412cc8dc2d4039a4070b05.map
│  │  │  │  ├─ reactnativeenv_fa179e05c8c74249251798ff1665b7c9
│  │  │  │  ├─ reactnativeenv_fa179e05c8c74249251798ff1665b7c9.map
│  │  │  │  ├─ SoundManager_fa36dd4e7a1145570166fff557f69b65
│  │  │  │  └─ SoundManager_fa36dd4e7a1145570166fff557f69b65.map
│  │  │  ├─ fb
│  │  │  │  ├─ NativeModulesProxynative_fb41c8f3ed42382af528318ae6786ce3
│  │  │  │  └─ NativeModulesProxynative_fb41c8f3ed42382af528318ae6786ce3.map
│  │  │  ├─ fc
│  │  │  │  ├─ Dimensions_fc0e699d915b766ab27427add07704cd
│  │  │  │  ├─ Dimensions_fc0e699d915b766ab27427add07704cd.map
│  │  │  │  ├─ matricesDiffer_fcc3f7f245f5ccd02e53384d17da8130
│  │  │  │  ├─ matricesDiffer_fcc3f7f245f5ccd02e53384d17da8130.map
│  │  │  │  ├─ NativeSoundManager_fc3194c1a54e3c35647a50012c883fdc
│  │  │  │  ├─ NativeSoundManager_fc3194c1a54e3c35647a50012c883fdc.map
│  │  │  │  ├─ Rect_fc6088aeb7e3de24b1d0b7f5ae13d8ce
│  │  │  │  ├─ Rect_fc6088aeb7e3de24b1d0b7f5ae13d8ce.map
│  │  │  │  ├─ warnOnce_fc8ff419887b2c614721a7fa18bc44b6
│  │  │  │  └─ warnOnce_fc8ff419887b2c614721a7fa18bc44b6.map
│  │  │  ├─ fd
│  │  │  │  ├─ RCTEventEmitter_fd1930b9187990fb00c50457061825f7
│  │  │  │  ├─ RCTEventEmitter_fd1930b9187990fb00c50457061825f7.map
│  │  │  │  ├─ RCTMultilineTextInputNativeComponent_fd918dd030848fe15ad2408c97dc9a3b
│  │  │  │  └─ RCTMultilineTextInputNativeComponent_fd918dd030848fe15ad2408c97dc9a3b.map
│  │  │  ├─ fe
│  │  │  │  ├─ processTransformOrigin_fee47029cd372fb3a76dea848c17ddf6
│  │  │  │  ├─ processTransformOrigin_fee47029cd372fb3a76dea848c17ddf6.map
│  │  │  │  ├─ ReactNativeViewConfigRegistry_fe6e4268b8207b1f91a2beebe8192436
│  │  │  │  └─ ReactNativeViewConfigRegistry_fe6e4268b8207b1f91a2beebe8192436.map
│  │  │  └─ ff
│  │  │     ├─ index_ff2360b486ba0a79d5e2df7f500026a4
│  │  │     ├─ index_ff2360b486ba0a79d5e2df7f500026a4.map
│  │  │     ├─ logger_ff4498df2d3aad5f9f1f372071ae54fa
│  │  │     ├─ logger_ff4498df2d3aad5f9f1f372071ae54fa.map
│  │  │     ├─ PermissionsInterface_ffeeee2c737a6126078f9c6a8af22747
│  │  │     ├─ PermissionsInterface_ffeeee2c737a6126078f9c6a8af22747.map
│  │  │     ├─ queryKeys_ff23a4f529ea7f03d6e71dfe1387e5d0
│  │  │     ├─ queryKeys_ff23a4f529ea7f03d6e71dfe1387e5d0.map
│  │  │     ├─ useResolveFixturespec_ff23dca2acf742b2c95316510c0e20d2
│  │  │     └─ useResolveFixturespec_ff23dca2acf742b2c95316510c0e20d2.map
│  │  └─ perf-cache-4e2ef450b05074da7e239b1976a2465e-da39a3ee5e6b4b0d3255bfef95601890
│  ├─ verify-ci-strict.latest.log
│  └─ verify-ci-strict.log
├─ android
│  ├─ .gradle
│  │  ├─ 8.14.3
│  │  │  ├─ checksums
│  │  │  │  ├─ checksums.lock
│  │  │  │  ├─ md5-checksums.bin
│  │  │  │  └─ sha1-checksums.bin
│  │  │  ├─ executionHistory
│  │  │  │  ├─ executionHistory.bin
│  │  │  │  └─ executionHistory.lock
│  │  │  ├─ expanded
│  │  │  ├─ fileChanges
│  │  │  │  └─ last-build.bin
│  │  │  ├─ fileHashes
│  │  │  │  ├─ fileHashes.bin
│  │  │  │  ├─ fileHashes.lock
│  │  │  │  └─ resourceHashesCache.bin
│  │  │  ├─ gc.properties
│  │  │  └─ vcsMetadata
│  │  ├─ buildOutputCleanup
│  │  │  ├─ buildOutputCleanup.lock
│  │  │  ├─ cache.properties
│  │  │  └─ outputFiles.bin
│  │  ├─ file-system.probe
│  │  ├─ noVersion
│  │  │  └─ buildLogic.lock
│  │  └─ vcs-1
│  │     └─ gc.properties
│  ├─ .kotlin
│  │  └─ sessions
│  ├─ app
│  │  ├─ .cxx
│  │  │  ├─ Debug
│  │  │  │  └─ 2s4e6k70
│  │  │  │     ├─ arm64-v8a
│  │  │  │     │  ├─ .cmake
│  │  │  │     │  │  └─ api
│  │  │  │     │  │     └─ v1
│  │  │  │     │  │        ├─ query
│  │  │  │     │  │        │  └─ client-agp
│  │  │  │     │  │        │     ├─ cache-v2
│  │  │  │     │  │        │     ├─ cmakeFiles-v1
│  │  │  │     │  │        │     └─ codemodel-v2
│  │  │  │     │  │        └─ reply
│  │  │  │     │  │           ├─ cache-v2-412e7269bd1b85b179e5.json
│  │  │  │     │  │           ├─ cmakeFiles-v1-a53233f12565b1e35df9.json
│  │  │  │     │  │           ├─ codemodel-v2-38fd29b4185117e4104b.json
│  │  │  │     │  │           ├─ directory-.-Debug-d0094a50bb2071803777.json
│  │  │  │     │  │           ├─ directory-rnasyncstorage_autolinked_build-Debug-2d71ff5146005daaef0a.json
│  │  │  │     │  │           ├─ directory-RNCWebViewSpec_autolinked_build-Debug-bcff72f8c6fa9f8f238a.json
│  │  │  │     │  │           ├─ directory-rnscreens_autolinked_build-Debug-1798153aa4f25b7391e1.json
│  │  │  │     │  │           ├─ directory-RNSentrySpec_autolinked_build-Debug-a5ebf1eccd6c90956451.json
│  │  │  │     │  │           ├─ directory-rnsvg_autolinked_build-Debug-a6c1a0fb4bed5912bc76.json
│  │  │  │     │  │           ├─ directory-safeareacontext_autolinked_build-Debug-6bd9e681d368cd409869.json
│  │  │  │     │  │           ├─ index-2025-11-10T20-24-25-0133.json
│  │  │  │     │  │           ├─ target-appmodules-Debug-fc67eed8314fc7947014.json
│  │  │  │     │  │           ├─ target-react_codegen_rnasyncstorage-Debug-faee3a15155162e5c7ef.json
│  │  │  │     │  │           ├─ target-react_codegen_RNCWebViewSpec-Debug-94e1b63abb38d272b6b8.json
│  │  │  │     │  │           ├─ target-react_codegen_rnscreens-Debug-a174f0e5555580ae46bc.json
│  │  │  │     │  │           ├─ target-react_codegen_RNSentrySpec-Debug-6eefc802d48b6f527200.json
│  │  │  │     │  │           ├─ target-react_codegen_rnsvg-Debug-43dab77af8c3aed7b3d5.json
│  │  │  │     │  │           └─ target-react_codegen_safeareacontext-Debug-9a7ab2725cd5d0115285.json
│  │  │  │     │  ├─ .ninja_log
│  │  │  │     │  ├─ additional_project_files.txt
│  │  │  │     │  ├─ android_gradle_build.json
│  │  │  │     │  ├─ android_gradle_build_mini.json
│  │  │  │     │  ├─ build.ninja
│  │  │  │     │  ├─ build_file_index.txt
│  │  │  │     │  ├─ CMakeCache.txt
│  │  │  │     │  ├─ CMakeFiles
│  │  │  │     │  │  ├─ 3.22.1-g37088a8-dirty
│  │  │  │     │  │  │  ├─ CMakeCCompiler.cmake
│  │  │  │     │  │  │  ├─ CMakeCXXCompiler.cmake
│  │  │  │     │  │  │  ├─ CMakeDetermineCompilerABI_C.bin
│  │  │  │     │  │  │  ├─ CMakeDetermineCompilerABI_CXX.bin
│  │  │  │     │  │  │  ├─ CMakeSystem.cmake
│  │  │  │     │  │  │  ├─ CompilerIdC
│  │  │  │     │  │  │  │  ├─ CMakeCCompilerId.c
│  │  │  │     │  │  │  │  ├─ CMakeCCompilerId.o
│  │  │  │     │  │  │  │  └─ tmp
│  │  │  │     │  │  │  └─ CompilerIdCXX
│  │  │  │     │  │  │     ├─ CMakeCXXCompilerId.cpp
│  │  │  │     │  │  │     ├─ CMakeCXXCompilerId.o
│  │  │  │     │  │  │     └─ tmp
│  │  │  │     │  │  ├─ appmodules.dir
│  │  │  │     │  │  │  └─ f96f8ae52c5250c105371d194a896838
│  │  │  │     │  │  │     └─ generated
│  │  │  │     │  │  │        └─ autolinking
│  │  │  │     │  │  │           └─ src
│  │  │  │     │  │  │              └─ main
│  │  │  │     │  │  │                 └─ jni
│  │  │  │     │  │  ├─ cmake.check_cache
│  │  │  │     │  │  ├─ cmake.verify_globs
│  │  │  │     │  │  ├─ CMakeError.log
│  │  │  │     │  │  ├─ CMakeOutput.log
│  │  │  │     │  │  ├─ CMakeTmp
│  │  │  │     │  │  ├─ rules.ninja
│  │  │  │     │  │  ├─ TargetDirectories.txt
│  │  │  │     │  │  ├─ VerifyGlobs.cmake
│  │  │  │     │  │  └─ _CMakeLTOTest-CXX
│  │  │  │     │  │     ├─ bin
│  │  │  │     │  │     │  ├─ .ninja_deps
│  │  │  │     │  │     │  ├─ .ninja_log
│  │  │  │     │  │     │  ├─ build.ninja
│  │  │  │     │  │     │  ├─ CMakeCache.txt
│  │  │  │     │  │     │  ├─ CMakeFiles
│  │  │  │     │  │     │  │  ├─ boo.dir
│  │  │  │     │  │     │  │  │  └─ main.cpp.o
│  │  │  │     │  │     │  │  ├─ cmake.check_cache
│  │  │  │     │  │     │  │  ├─ foo.dir
│  │  │  │     │  │     │  │  │  └─ foo.cpp.o
│  │  │  │     │  │     │  │  ├─ rules.ninja
│  │  │  │     │  │     │  │  └─ TargetDirectories.txt
│  │  │  │     │  │     │  ├─ cmake_install.cmake
│  │  │  │     │  │     │  └─ libfoo.a
│  │  │  │     │  │     └─ src
│  │  │  │     │  │        ├─ CMakeLists.txt
│  │  │  │     │  │        ├─ foo.cpp
│  │  │  │     │  │        └─ main.cpp
│  │  │  │     │  ├─ cmake_install.cmake
│  │  │  │     │  ├─ compile_commands.json
│  │  │  │     │  ├─ compile_commands.json.bin
│  │  │  │     │  ├─ configure_fingerprint.bin
│  │  │  │     │  ├─ metadata_generation_command.txt
│  │  │  │     │  ├─ prefab_config.json
│  │  │  │     │  ├─ rnasyncstorage_autolinked_build
│  │  │  │     │  │  ├─ CMakeFiles
│  │  │  │     │  │  │  └─ react_codegen_rnasyncstorage.dir
│  │  │  │     │  │  │     └─ react
│  │  │  │     │  │  │        └─ renderer
│  │  │  │     │  │  │           └─ components
│  │  │  │     │  │  │              └─ rnasyncstorage
│  │  │  │     │  │  └─ cmake_install.cmake
│  │  │  │     │  ├─ RNCWebViewSpec_autolinked_build
│  │  │  │     │  │  ├─ CMakeFiles
│  │  │  │     │  │  │  └─ react_codegen_RNCWebViewSpec.dir
│  │  │  │     │  │  │     └─ react
│  │  │  │     │  │  │        └─ renderer
│  │  │  │     │  │  │           └─ components
│  │  │  │     │  │  │              └─ RNCWebViewSpec
│  │  │  │     │  │  └─ cmake_install.cmake
│  │  │  │     │  ├─ rnscreens_autolinked_build
│  │  │  │     │  │  ├─ CMakeFiles
│  │  │  │     │  │  │  └─ react_codegen_rnscreens.dir
│  │  │  │     │  │  │     ├─ C_
│  │  │  │     │  │  │     │  └─ Users
│  │  │  │     │  │  │     │     └─ rikip
│  │  │  │     │  │  │     │        └─ Desktop
│  │  │  │     │  │  │     │           └─ ALPHAMARK
│  │  │  │     │  │  │     │              └─ CREAZIONE_APPLICAZIONI_MOBILE
│  │  │  │     │  │  │     │                 └─ WINALYZE
│  │  │  │     │  │  │     │                    └─ SVILUPPO
│  │  │  │     │  │  │     │                       └─ WinAlyze_2.0
│  │  │  │     │  │  │     └─ ec2dd6654511751cb5cc7f7ceb97ae29
│  │  │  │     │  │  └─ cmake_install.cmake
│  │  │  │     │  ├─ RNSentrySpec_autolinked_build
│  │  │  │     │  │  ├─ CMakeFiles
│  │  │  │     │  │  │  └─ react_codegen_RNSentrySpec.dir
│  │  │  │     │  │  │     └─ react
│  │  │  │     │  │  │        └─ renderer
│  │  │  │     │  │  │           └─ components
│  │  │  │     │  │  │              └─ RNSentrySpec
│  │  │  │     │  │  └─ cmake_install.cmake
│  │  │  │     │  ├─ rnsvg_autolinked_build
│  │  │  │     │  │  ├─ CMakeFiles
│  │  │  │     │  │  │  └─ react_codegen_rnsvg.dir
│  │  │  │     │  │  │     ├─ 1de99405b2e3726da51d7240bdd3faf2
│  │  │  │     │  │  │     ├─ 9f38bb4c76297c5f8a1fefb097cadfc2
│  │  │  │     │  │  │     │  └─ rnsvg
│  │  │  │     │  │  │     ├─ ca8c414a18f31f757d20ef0f65d3dc26
│  │  │  │     │  │  │     └─ C_
│  │  │  │     │  │  │        └─ Users
│  │  │  │     │  │  │           └─ rikip
│  │  │  │     │  │  │              └─ Desktop
│  │  │  │     │  │  │                 └─ ALPHAMARK
│  │  │  │     │  │  │                    └─ CREAZIONE_APPLICAZIONI_MOBILE
│  │  │  │     │  │  │                       └─ WINALYZE
│  │  │  │     │  │  │                          └─ SVILUPPO
│  │  │  │     │  │  │                             └─ WinAlyze_2.0
│  │  │  │     │  │  └─ cmake_install.cmake
│  │  │  │     │  ├─ safeareacontext_autolinked_build
│  │  │  │     │  │  ├─ CMakeFiles
│  │  │  │     │  │  │  └─ react_codegen_safeareacontext.dir
│  │  │  │     │  │  │     └─ C_
│  │  │  │     │  │  │        └─ Users
│  │  │  │     │  │  │           └─ rikip
│  │  │  │     │  │  │              └─ Desktop
│  │  │  │     │  │  │                 └─ ALPHAMARK
│  │  │  │     │  │  │                    └─ CREAZIONE_APPLICAZIONI_MOBILE
│  │  │  │     │  │  │                       └─ WINALYZE
│  │  │  │     │  │  │                          └─ SVILUPPO
│  │  │  │     │  │  │                             └─ WinAlyze_2.0
│  │  │  │     │  │  └─ cmake_install.cmake
│  │  │  │     │  └─ symbol_folder_index.txt
│  │  │  │     ├─ hash_key.txt
│  │  │  │     └─ prefab
│  │  │  │        └─ arm64-v8a
│  │  │  │           └─ prefab
│  │  │  │              └─ lib
│  │  │  │                 └─ aarch64-linux-android
│  │  │  │                    └─ cmake
│  │  │  │                       ├─ fbjni
│  │  │  │                       │  ├─ fbjniConfig.cmake
│  │  │  │                       │  └─ fbjniConfigVersion.cmake
│  │  │  │                       ├─ hermes-engine
│  │  │  │                       │  ├─ hermes-engineConfig.cmake
│  │  │  │                       │  └─ hermes-engineConfigVersion.cmake
│  │  │  │                       └─ ReactAndroid
│  │  │  │                          ├─ ReactAndroidConfig.cmake
│  │  │  │                          └─ ReactAndroidConfigVersion.cmake
│  │  │  └─ tools
│  │  │     └─ debug
│  │  │        └─ arm64-v8a
│  │  │           └─ compile_commands.json
│  │  ├─ build.gradle
│  │  ├─ proguard-rules.pro
│  │  └─ src
│  │     ├─ debug
│  │     │  └─ AndroidManifest.xml
│  │     ├─ debugOptimized
│  │     │  └─ AndroidManifest.xml
│  │     └─ main
│  │        ├─ AndroidManifest.xml
│  │        ├─ java
│  │        │  └─ com
│  │        │     └─ tempo
│  │        │        └─ testtempo
│  │        │           ├─ MainActivity.kt
│  │        │           └─ MainApplication.kt
│  │        └─ res
│  │           ├─ drawable
│  │           │  ├─ ic_launcher_background.xml
│  │           │  └─ rn_edit_text_material.xml
│  │           ├─ drawable-hdpi
│  │           │  └─ splashscreen_logo.png
│  │           ├─ drawable-mdpi
│  │           │  └─ splashscreen_logo.png
│  │           ├─ drawable-xhdpi
│  │           │  └─ splashscreen_logo.png
│  │           ├─ drawable-xxhdpi
│  │           │  └─ splashscreen_logo.png
│  │           ├─ drawable-xxxhdpi
│  │           │  └─ splashscreen_logo.png
│  │           ├─ mipmap-anydpi-v26
│  │           │  ├─ ic_launcher.xml
│  │           │  └─ ic_launcher_round.xml
│  │           ├─ mipmap-hdpi
│  │           │  ├─ ic_launcher.webp
│  │           │  ├─ ic_launcher_foreground.webp
│  │           │  └─ ic_launcher_round.webp
│  │           ├─ mipmap-mdpi
│  │           │  ├─ ic_launcher.webp
│  │           │  ├─ ic_launcher_foreground.webp
│  │           │  └─ ic_launcher_round.webp
│  │           ├─ mipmap-xhdpi
│  │           │  ├─ ic_launcher.webp
│  │           │  ├─ ic_launcher_foreground.webp
│  │           │  └─ ic_launcher_round.webp
│  │           ├─ mipmap-xxhdpi
│  │           │  ├─ ic_launcher.webp
│  │           │  ├─ ic_launcher_foreground.webp
│  │           │  └─ ic_launcher_round.webp
│  │           ├─ mipmap-xxxhdpi
│  │           │  ├─ ic_launcher.webp
│  │           │  ├─ ic_launcher_foreground.webp
│  │           │  └─ ic_launcher_round.webp
│  │           ├─ values
│  │           │  ├─ colors.xml
│  │           │  ├─ strings.xml
│  │           │  └─ styles.xml
│  │           └─ values-night
│  │              └─ colors.xml
│  ├─ build
│  │  ├─ generated
│  │  │  └─ autolinking
│  │  │     ├─ autolinking.json
│  │  │     ├─ package-lock.json.sha
│  │  │     └─ package.json.sha
│  │  └─ reports
│  │     └─ problems
│  │        └─ problems-report.html
│  ├─ build.gradle
│  ├─ gradle
│  │  └─ wrapper
│  │     ├─ gradle-wrapper.jar
│  │     └─ gradle-wrapper.properties
│  ├─ gradle.properties
│  ├─ gradlew
│  ├─ gradlew.bat
│  ├─ local.properties
│  ├─ sentry.properties
│  └─ settings.gradle
├─ app
│  ├─ auth
│  │  ├─ forgot-password.tsx
│  │  ├─ login.tsx
│  │  ├─ register.tsx
│  │  └─ _layout.tsx
│  ├─ components
│  │  ├─ Header.tsx
│  │  ├─ index.ts
│  │  └─ LoadingScreen.tsx
│  ├─ homepage
│  │  ├─ (tabs)
│  │  │  ├─ account.tsx
│  │  │  ├─ duels.tsx
│  │  │  ├─ home.tsx
│  │  │  ├─ today.tsx
│  │  │  └─ _layout.tsx
│  │  ├─ account
│  │  │  └─ __tests__
│  │  │     └─ route.guard.spec.tsx
│  │  ├─ index.tsx
│  │  ├─ layouts
│  │  │  ├─ MainLayout.tsx
│  │  │  └─ TabLayout.tsx
│  │  ├─ price
│  │  │  └─ index.tsx
│  │  ├─ search-bar
│  │  │  ├─ components
│  │  │  │  └─ SearchBar.tsx
│  │  │  ├─ hooks
│  │  │  │  ├─ index.ts
│  │  │  │  └─ useSearch.ts
│  │  │  └─ types
│  │  │     └─ index.ts
│  │  └─ _layout.tsx
│  ├─ index.tsx
│  ├─ league
│  │  ├─ constants
│  │  │  └─ index.ts
│  │  ├─ index.tsx
│  │  ├─ types
│  │  │  └─ index.ts
│  │  ├─ utils
│  │  │  └─ index.ts
│  │  ├─ [id]
│  │  │  ├─ (tabs)
│  │  │  │  ├─ matchday.tsx
│  │  │  │  ├─ performance.tsx
│  │  │  │  ├─ quotes.tsx
│  │  │  │  ├─ referee.tsx
│  │  │  │  ├─ standings.tsx
│  │  │  │  ├─ statistics.tsx
│  │  │  │  ├─ teams.tsx
│  │  │  │  └─ _layout.tsx
│  │  │  ├─ index.tsx
│  │  │  └─ _layout.tsx
│  │  ├─ [id].md
│  │  ├─ _layout.tsx
│  │  └─ _shared
│  │     ├─ LeagueContext.tsx
│  │     ├─ LeagueHeader.tsx
│  │     └─ LeagueTabFrame.tsx
│  ├─ lib
│  │  ├─ translations.ts
│  │  └─ type_name.md
│  ├─ match
│  │  ├─ comparison.tsx
│  │  ├─ completed
│  │  │  ├─ components
│  │  │  │  ├─ index.ts
│  │  │  │  └─ UnavailablePlayers.tsx
│  │  │  └─ [id]
│  │  │     ├─ events
│  │  │     │  └─ index.tsx
│  │  │     ├─ formations
│  │  │     │  └─ index.tsx
│  │  │     └─ statistics
│  │  │        └─ index.tsx
│  │  ├─ index.tsx
│  │  ├─ upcoming
│  │  │  ├─ components
│  │  │  └─ [id]
│  │  │     ├─ analysis
│  │  │     │  └─ index.tsx
│  │  │     ├─ ball-coordinates
│  │  │     │  └─ index.tsx
│  │  │     ├─ combined-formations
│  │  │     │  └─ index.tsx
│  │  │     ├─ compare
│  │  │     │  └─ index.tsx
│  │  │     └─ officials
│  │  │        └─ index.tsx
│  │  ├─ [id]
│  │  │  ├─ (tabs)
│  │  │  │  ├─ analysis.tsx
│  │  │  │  ├─ compare.tsx
│  │  │  │  ├─ coordinates.tsx
│  │  │  │  ├─ events.tsx
│  │  │  │  ├─ formations.tsx
│  │  │  │  ├─ officials.tsx
│  │  │  │  ├─ prova.tsx
│  │  │  │  ├─ statistics.tsx
│  │  │  │  └─ _layout.tsx
│  │  │  ├─ index.tsx
│  │  │  └─ _layout.tsx
│  │  ├─ [id].md
│  │  ├─ _layout.tsx
│  │  └─ _shared
│  │     ├─ MatchContext.tsx
│  │     ├─ MatchHeader.tsx
│  │     ├─ MatchTabFrame.tsx
│  │     └─ utils.ts
│  ├─ player
│  │  ├─ index.tsx
│  │  ├─ utils
│  │  │  └─ index.ts
│  │  ├─ [id]
│  │  │  ├─ (tabs)
│  │  │  │  ├─ form.tsx
│  │  │  │  ├─ statistics.tsx
│  │  │  │  ├─ synopsis.tsx
│  │  │  │  └─ _layout.tsx
│  │  │  ├─ index.tsx
│  │  │  └─ _layout.tsx
│  │  ├─ [id].md
│  │  ├─ _layout.tsx
│  │  └─ _shared
│  │     ├─ PlayerContext.tsx
│  │     ├─ PlayerHeader.tsx
│  │     └─ PlayerTabFrame.tsx
│  ├─ referee
│  │  ├─ [id]
│  │  │  └─ index.tsx
│  │  └─ _layout.tsx
│  ├─ team
│  │  ├─ components
│  │  │  ├─ index.ts
│  │  │  └─ TeamOverviewTab.tsx
│  │  ├─ index.tsx
│  │  ├─ utils
│  │  │  └─ index.ts
│  │  ├─ [id]
│  │  │  ├─ (tabs)
│  │  │  │  ├─ formations.tsx
│  │  │  │  ├─ matches.tsx
│  │  │  │  ├─ overview.tsx
│  │  │  │  ├─ roster.tsx
│  │  │  │  ├─ statistics.tsx
│  │  │  │  └─ _layout.tsx
│  │  │  ├─ index.tsx
│  │  │  └─ _layout.tsx
│  │  ├─ [id].md
│  │  ├─ _layout.tsx
│  │  └─ _shared
│  │     ├─ TeamContext.tsx
│  │     ├─ TeamHeader.tsx
│  │     └─ TeamTabFrame.tsx
│  ├─ _hooks
│  │  ├─ index.ts
│  │  ├─ useAsyncState.ts
│  │  ├─ useClerkAuth.ts
│  │  ├─ useForm.ts
│  │  └─ useToggle.ts
│  └─ _layout.tsx
├─ app.json
├─ assets
│  ├─ fonts
│  │  └─ SpaceMono-Regular.ttf
│  └─ images
│     ├─ adaptive-icon.png
│     ├─ event-icons
│     │  ├─ goal.png
│     │  ├─ missed-penalty.png
│     │  ├─ own-goal.png
│     │  ├─ penalty.png
│     │  ├─ red-card.png
│     │  ├─ second-yellow.png
│     │  ├─ substitution.png
│     │  ├─ var.png
│     │  ├─ yellow-card.png
│     │  └─ yellow-red.png
│     ├─ favicon.png
│     ├─ icon.png
│     ├─ partial-react-logo.png
│     ├─ react-logo.png
│     ├─ react-logo@2x.png
│     ├─ react-logo@3x.png
│     ├─ splash-icon.png
│     ├─ stylized-a-logo.png
│     └─ winalyze-logo.png
├─ babel.config.js
├─ CODEOWNERS
├─ coverage
│  ├─ clover.xml
│  ├─ coverage-final.json
│  ├─ lcov-report
│  │  ├─ base.css
│  │  ├─ block-navigation.js
│  │  ├─ components
│  │  │  ├─ AnalysisModeChips.tsx.html
│  │  │  ├─ BetTypePicker.tsx.html
│  │  │  ├─ BookmakersList.tsx.html
│  │  │  ├─ Breadcrumbs.tsx.html
│  │  │  ├─ CategoryPicker.tsx.html
│  │  │  ├─ CategorySection.tsx.html
│  │  │  ├─ ColumnSummary.tsx.html
│  │  │  ├─ ComparisonBanner.tsx.html
│  │  │  ├─ DuelsWizard.tsx.html
│  │  │  ├─ EmptyState.tsx.html
│  │  │  ├─ ErrorView.tsx.html
│  │  │  ├─ EventIconAdapter.tsx.html
│  │  │  ├─ EventRow.tsx.html
│  │  │  ├─ FeatureDisabledState.tsx.html
│  │  │  ├─ FiltersChips.tsx.html
│  │  │  ├─ FiltersToggle.tsx.html
│  │  │  ├─ FormationField.tsx.html
│  │  │  ├─ FormationRow.tsx.html
│  │  │  ├─ FormationSkeleton.tsx.html
│  │  │  ├─ HalfHeader.tsx.html
│  │  │  ├─ Heatmap.tsx.html
│  │  │  ├─ index.html
│  │  │  ├─ LeagueAveragesCard.tsx.html
│  │  │  ├─ LeagueHeader.tsx.html
│  │  │  ├─ LineInput.tsx.html
│  │  │  ├─ LoadingState.tsx.html
│  │  │  ├─ LocationToggle.tsx.html
│  │  │  ├─ MatchCard.tsx.html
│  │  │  ├─ MatchdayMatches.tsx.html
│  │  │  ├─ MatchesList.tsx.html
│  │  │  ├─ MatchList.tsx.html
│  │  │  ├─ NoEventsState.tsx.html
│  │  │  ├─ Per90Toggle.tsx.html
│  │  │  ├─ PerformanceTable.tsx.html
│  │  │  ├─ PlanCard.tsx.html
│  │  │  ├─ PlayerDot.tsx.html
│  │  │  ├─ PlayerList.tsx.html
│  │  │  ├─ PlayerRow.tsx.html
│  │  │  ├─ PlayersGrid.tsx.html
│  │  │  ├─ PlayerStatsModal.tsx.html
│  │  │  ├─ PositionRatingsField.stories.tsx.html
│  │  │  ├─ PositionRatingsField.tsx.html
│  │  │  ├─ PositionRatingsFieldSkeleton.tsx.html
│  │  │  ├─ PossessionCard.tsx.html
│  │  │  ├─ ProsCons.tsx.html
│  │  │  ├─ RefereeTable.tsx.html
│  │  │  ├─ RosterCard.tsx.html
│  │  │  ├─ RosterList.tsx.html
│  │  │  ├─ ShotDetailsModal.tsx.html
│  │  │  ├─ ShotField.tsx.html
│  │  │  ├─ ShotLegend.tsx.html
│  │  │  ├─ ShotNavigator.tsx.html
│  │  │  ├─ ShotZoneSummary.tsx.html
│  │  │  ├─ SkeletonGrid.tsx.html
│  │  │  ├─ SkeletonList.tsx.html
│  │  │  ├─ SkeletonMatchList.tsx.html
│  │  │  ├─ StandingsRow.tsx.html
│  │  │  ├─ StandingsTable.tsx.html
│  │  │  ├─ StatCard.tsx.html
│  │  │  ├─ StatisticsModal.tsx.html
│  │  │  ├─ StatPicker.tsx.html
│  │  │  ├─ StatsCards.stories.tsx.html
│  │  │  ├─ StatsCards.tsx.html
│  │  │  ├─ StatsCardsSkeleton.tsx.html
│  │  │  ├─ StatsTable.tsx.html
│  │  │  ├─ StatTypeChips.tsx.html
│  │  │  ├─ steps
│  │  │  │  ├─ index.html
│  │  │  │  ├─ Step1.tsx.html
│  │  │  │  ├─ Step2.tsx.html
│  │  │  │  ├─ Step3.tsx.html
│  │  │  │  ├─ Step4.tsx.html
│  │  │  │  ├─ Step5.tsx.html
│  │  │  │  ├─ Step6.tsx.html
│  │  │  │  └─ Step7.tsx.html
│  │  │  ├─ SubstitutionRow.tsx.html
│  │  │  ├─ SubstitutionsFilter.tsx.html
│  │  │  ├─ SubstitutionsList.tsx.html
│  │  │  ├─ SummaryTable.tsx.html
│  │  │  ├─ SuperpowersList.stories.tsx.html
│  │  │  ├─ SuperpowersList.tsx.html
│  │  │  ├─ TeamFilterChips.tsx.html
│  │  │  ├─ TeamHeader.tsx.html
│  │  │  ├─ TeamList.tsx.html
│  │  │  ├─ VarRow.tsx.html
│  │  │  └─ ViewModeToggle.tsx.html
│  │  ├─ constants
│  │  │  ├─ domain.ts.html
│  │  │  ├─ excludeGK.ts.html
│  │  │  ├─ i18n.ts.html
│  │  │  ├─ index.html
│  │  │  ├─ injuries.ts.html
│  │  │  ├─ positions.ts.html
│  │  │  ├─ query.ts.html
│  │  │  ├─ scope.ts.html
│  │  │  ├─ statLabels.ts.html
│  │  │  ├─ texts.ts.html
│  │  │  ├─ thresholds.ts.html
│  │  │  ├─ timing.ts.html
│  │  │  ├─ tokens.ts.html
│  │  │  ├─ ui.ts.html
│  │  │  └─ urls.ts.html
│  │  ├─ context
│  │  │  ├─ index.html
│  │  │  └─ PerformanceProvider.tsx.html
│  │  ├─ favicon.png
│  │  ├─ hooks
│  │  │  ├─ index.html
│  │  │  ├─ useBallCoordinates.ts.html
│  │  │  ├─ useCategoryModal.ts.html
│  │  │  ├─ useCollapsibleSections.ts.html
│  │  │  ├─ useCompareFilters.ts.html
│  │  │  ├─ useCompareFlow.ts.html
│  │  │  ├─ useDebouncedLoading.ts.html
│  │  │  ├─ useIdealFormation.ts.html
│  │  │  ├─ useLeaguesList.ts.html
│  │  │  ├─ useLeagueStatistics.ts.html
│  │  │  ├─ useMatchdayMatches.ts.html
│  │  │  ├─ useMatchEvents.ts.html
│  │  │  ├─ useMatchFormations.ts.html
│  │  │  ├─ useMatchSubstitutions.ts.html
│  │  │  ├─ usePlans.ts.html
│  │  │  ├─ usePlayerForm.ts.html
│  │  │  ├─ usePlayerMatchStats.ts.html
│  │  │  ├─ usePlayerStatistics.ts.html
│  │  │  ├─ usePlayerSynopsis.ts.html
│  │  │  ├─ usePositionRatings.ts.html
│  │  │  ├─ usePreMatchAnalysis.ts.html
│  │  │  ├─ usePreMatchCompare.ts.html
│  │  │  ├─ useProsCons.ts.html
│  │  │  ├─ useQuotesFlow.ts.html
│  │  │  ├─ useReferees.ts.html
│  │  │  ├─ useResolveFixture.ts.html
│  │  │  ├─ useResponsiveDotSize.ts.html
│  │  │  ├─ useRoster.ts.html
│  │  │  ├─ useShotDetails.ts.html
│  │  │  ├─ useShotHeatmap.ts.html
│  │  │  ├─ useStandings.ts.html
│  │  │  ├─ useTeamPerformance.ts.html
│  │  │  ├─ useTeams.ts.html
│  │  │  ├─ useTeamsByLeague.ts.html
│  │  │  ├─ useTeamsList.ts.html
│  │  │  ├─ useTeamStatistics.ts.html
│  │  │  └─ useTodayMatches.ts.html
│  │  ├─ i18n
│  │  │  ├─ index.html
│  │  │  ├─ keys.ts.html
│  │  │  └─ register.ts.html
│  │  ├─ index.html
│  │  ├─ prettify.css
│  │  ├─ prettify.js
│  │  ├─ schemas
│  │  │  ├─ index.html
│  │  │  └─ teamStats.ts.html
│  │  ├─ screen
│  │  │  ├─ index.html
│  │  │  └─ PreMatchAnalysisScreen.tsx.html
│  │  ├─ screens
│  │  │  ├─ DuelsAdhocScreen.tsx.html
│  │  │  ├─ DuelsTeamsScreen.tsx.html
│  │  │  ├─ IdealFormationsTabScreen.tsx.html
│  │  │  ├─ index.html
│  │  │  ├─ MatchBallCoordinatesTabScreen.tsx.html
│  │  │  ├─ MatchdayScreen.tsx.html
│  │  │  ├─ MatchesScreen.tsx.html
│  │  │  ├─ MatchEventsTabScreen.tsx.html
│  │  │  ├─ MatchFormationsTabScreen.tsx.html
│  │  │  ├─ PerformanceScreen.tsx.html
│  │  │  ├─ PlayerFormTabScreen.tsx.html
│  │  │  ├─ PlayerStatisticsTabScreen.tsx.html
│  │  │  ├─ PlayerSynopsisTabScreen.tsx.html
│  │  │  ├─ PreMatchCompareScreen.tsx.html
│  │  │  ├─ PriceScreen.tsx.html
│  │  │  ├─ QuotesScreen.tsx.html
│  │  │  ├─ RefereeScreen.tsx.html
│  │  │  ├─ RosterTabScreen.tsx.html
│  │  │  ├─ StandingsScreen.tsx.html
│  │  │  ├─ StatisticsScreen.tsx.html
│  │  │  ├─ TeamsScreen.tsx.html
│  │  │  ├─ TeamStatisticsTabScreen.tsx.html
│  │  │  └─ TodayScreen.tsx.html
│  │  ├─ services
│  │  │  ├─ adapters.ts.html
│  │  │  ├─ fixtures.ts.html
│  │  │  ├─ getAnalysisMatches.ts.html
│  │  │  ├─ getBallCoordinates.ts.html
│  │  │  ├─ getCompareStats.ts.html
│  │  │  ├─ getDetailedStats.ts.html
│  │  │  ├─ getGoalEvents.ts.html
│  │  │  ├─ getIdealFormation.ts.html
│  │  │  ├─ getLineups.ts.html
│  │  │  ├─ getMatchEvents.ts.html
│  │  │  ├─ getMatchRatings.ts.html
│  │  │  ├─ getOverviewStats.ts.html
│  │  │  ├─ getPlayerFormMatches.ts.html
│  │  │  ├─ getPlayerMatchStats.ts.html
│  │  │  ├─ getPlayerStats.ts.html
│  │  │  ├─ getRoster.ts.html
│  │  │  ├─ getShotCoordinates.ts.html
│  │  │  ├─ getSidelinedCount.ts.html
│  │  │  ├─ getSubstitutionEvents.ts.html
│  │  │  ├─ getSuperpowers.ts.html
│  │  │  ├─ getTeamStats.ts.html
│  │  │  ├─ index.html
│  │  │  ├─ prefetch.ts.html
│  │  │  ├─ queries.ts.html
│  │  │  ├─ queryKeys.ts.html
│  │  │  ├─ schemas.ts.html
│  │  │  └─ teams.ts.html
│  │  ├─ sort-arrow-sprite.png
│  │  ├─ sorter.js
│  │  ├─ types
│  │  │  ├─ filters.ts.html
│  │  │  ├─ index.html
│  │  │  ├─ stubs
│  │  │  │  ├─ app-aliases.d.ts.html
│  │  │  │  ├─ expo-router.d.ts.html
│  │  │  │  ├─ index.html
│  │  │  │  ├─ react-native.d.ts.html
│  │  │  │  ├─ tanstack-react-query.d.ts.html
│  │  │  │  └─ zod.d.ts.html
│  │  │  └─ teamStats.ts.html
│  │  ├─ utils
│  │  │  ├─ analyticsPrivacy.ts.html
│  │  │  ├─ averages.ts.html
│  │  │  ├─ colorLogic.ts.html
│  │  │  ├─ columns.ts.html
│  │  │  ├─ compute.ts.html
│  │  │  ├─ date.ts.html
│  │  │  ├─ dateRange.ts.html
│  │  │  ├─ events.ts.html
│  │  │  ├─ expected.ts.html
│  │  │  ├─ field.ts.html
│  │  │  ├─ format.ts.html
│  │  │  ├─ formation.ts.html
│  │  │  ├─ formatters.ts.html
│  │  │  ├─ formDots.ts.html
│  │  │  ├─ groupBy.ts.html
│  │  │  ├─ heatmap.ts.html
│  │  │  ├─ index.html
│  │  │  ├─ input.ts.html
│  │  │  ├─ persist.ts.html
│  │  │  ├─ positions.ts.html
│  │  │  ├─ profile.ts.html
│  │  │  ├─ rating.ts.html
│  │  │  ├─ shots.ts.html
│  │  │  ├─ sorting.ts.html
│  │  │  ├─ statMapping.ts.html
│  │  │  └─ tableMap.ts.html
│  │  └─ __stubs__
│  │     ├─ core-supabase.ts.html
│  │     └─ index.html
│  └─ lcov.info
├─ DATABASE AGGIORNATO AL 26.12.25.txt
├─ detox.config.js
├─ docs
│  ├─ ADR
│  │  ├─ ADR-0000-example.md
│  │  ├─ ADR-0001-homepage-home1.md
│  │  ├─ ADR-0001-homepage-home2.md
│  │  ├─ ADR-0002-homepage-duels.md
│  │  ├─ ADR-0003-homepage-today.md
│  │  ├─ ADR-0004-homepage-price.md
│  │  ├─ ADR-0005-homepage-account.md
│  │  ├─ ADR-0006-leagues-matchday.md
│  │  ├─ ADR-0007-leagues-standings.md
│  │  ├─ ADR-0008-leagues-teams.md
│  │  ├─ ADR-0009-homepage-price-promotions.md
│  │  ├─ ADR-0009-leagues-statistics.md
│  │  ├─ ADR-0010-leagues-performance-architecture.md
│  │  ├─ ADR-0010-leagues-performance.md
│  │  ├─ ADR-0011-leagues-quotes.md
│  │  ├─ ADR-0011-team-roster.md
│  │  ├─ ADR-0012-team-overview-module.md
│  │  ├─ ADR-0012-team-overview.md
│  │  ├─ ADR-0013-team-statistics.md
│  │  ├─ ADR-0014-team-formations.md
│  │  ├─ ADR-0015-player-synopsis.md
│  │  ├─ ADR-0016-player-statistics.md
│  │  ├─ ADR-0017-player-form.md
│  │  ├─ ADR-0018-match-completed-events.md
│  │  ├─ ADR-0019-match-completed-statistics.md
│  │  ├─ ADR-0020-match-completed-formations.md
│  │  ├─ ADR-0021-match-ball-coordinates.md
│  │  ├─ ADR-0022-match-prematch-compare.md
│  │  ├─ ADR-0023-match-prematch-analysis.md
│  │  ├─ ADR-0024-match-prematch-officials.md
│  │  ├─ ADR-0025-match-prematch-combined-formations.md
│  │  ├─ ADR-0026-leagues-referee.md
│  │  ├─ ADR-00XX-supabase-client-core-adapter.md
│  │  └─ Supabase-wrapper-refactor.md
│  ├─ Pulizia Post-Refactor.md
│  ├─ Refactor.md
│  ├─ REMINDER-LOGGING.md
│  ├─ SUMMARY
│  │  ├─ SUMM-0000-example-summary.md
│  │  ├─ SUMM-0001-homepage-home1.md
│  │  ├─ SUMM-0001-homepage-home2.md
│  │  ├─ SUMM-0002-homepage-duels.md
│  │  ├─ SUMM-0003-homepage-today.md
│  │  ├─ SUMM-0004-homepage-price.md
│  │  ├─ SUMM-0005-homepage-account.md
│  │  ├─ SUMM-0006-leagues-matchday.md
│  │  ├─ SUMM-0007-leagues-standings.md
│  │  ├─ SUMM-0008-leagues-teams.md
│  │  ├─ SUMM-0009-leagues-statistics.md
│  │  ├─ SUMM-0010-leagues-performance.md
│  │  ├─ SUMM-0011-leagues-quotes.md
│  │  ├─ SUMM-0011-team-roster.md
│  │  ├─ SUMM-0012-team-overview.md
│  │  ├─ SUMM-0013-team-statistics.md
│  │  ├─ SUMM-0014-team-formations.md
│  │  ├─ SUMM-0015-player-synopsis.md
│  │  ├─ SUMM-0016-player-statistics.md
│  │  ├─ SUMM-0017-player-form.md
│  │  ├─ SUMM-0018-match-completed-events.md
│  │  ├─ SUMM-0019-match-completed-statistics.md
│  │  ├─ SUMM-0020-match-completed-formations.md
│  │  ├─ SUMM-0021-match-ball-coordinates.md
│  │  ├─ SUMM-0022-match-prematch-compare.md
│  │  ├─ SUMM-0023-match-prematch-analysis.md
│  │  ├─ SUMM-0024-match-prematch-officials.md
│  │  ├─ SUMM-0025-match-prematch-combined-formations.md
│  │  └─ SUMM-0026-leagues-referee.md
│  ├─ Supabase_Auth.md
│  ├─ Supabase_Types.md
│  └─ TODO
│     ├─ QA-0003-homepage-matches.md
│     ├─ TODO-0000-example-todo.md
│     ├─ TODO-0001-homepage-home.md
│     ├─ TODO-0002-homepage-duels.md
│     ├─ TODO-0003-homepage-today.md
│     ├─ TODO-0004-homepage-price.md
│     ├─ TODO-0005-homepage-account.md
│     ├─ TODO-0006-leagues-matchday.md
│     ├─ TODO-0007-leagues-standings.md
│     ├─ TODO-0008-leagues-teams.md
│     ├─ TODO-0009-leagues-statistics.md
│     ├─ TODO-0010-leagues-performance.md
│     ├─ TODO-0011-leagues-quotes.md
│     ├─ TODO-0011-team-roster.md
│     ├─ TODO-0012-team-overview.md
│     ├─ TODO-0013-team-statistics.md
│     ├─ TODO-0014-team-formations.md
│     ├─ TODO-0014-team-roster.md
│     ├─ TODO-0015-player-synopsis.md
│     ├─ TODO-0016-player-statistics.md
│     ├─ TODO-0017-player-form.md
│     ├─ TODO-0018-match-completed-events.md
│     ├─ TODO-0019-match-completed-statistics.md
│     ├─ TODO-0020-match-completed-formations.md
│     ├─ TODO-0021-match-ball-coordinates.md
│     ├─ TODO-0022-match-prematch-compare.md
│     ├─ TODO-0023-match-prematch-analysis.md
│     ├─ TODO-0024-match-prematch-officials.md
│     ├─ TODO-0025-match-prematch-combined-formations.md
│     ├─ TODO-0026-leagues-referee.md
│     └─ TODO-00ZZ-zod-infer-migration.md
├─ e2e
│  ├─ jest.config.js
│  └─ types
│     └─ detox.d.ts
├─ eslint.config.cjs
├─ global.css
├─ InternalBytecode.js
├─ jest.config.cjs
├─ jest.mocks
│  └─ expo-winter.cjs
├─ jest.setup.ts
├─ metro.config.js
├─ package-lock.json
├─ package.json
├─ README.md
├─ README_REFRACTOR_HOME.md
├─ scripts
│  ├─ extract-pdf.js
│  ├─ gen-supabase-types.cjs
│  ├─ module-alias.cjs
│  ├─ module-runner.js
│  ├─ reset-project.js
│  ├─ setup-java.ps1
│  ├─ storybook-match-statistics.js
│  ├─ verify-ci-strict.cjs
│  ├─ verify-ci.cjs
│  ├─ verify-ci.js
│  └─ verify-supabase-types.cjs
├─ src
│  ├─ core
│  │  ├─ analytics
│  │  │  ├─ context.ts
│  │  │  └─ index.ts
│  │  ├─ api
│  │  ├─ auth
│  │  │  ├─ storage.ts
│  │  │  └─ SupabaseAuthProvider.tsx
│  │  ├─ config
│  │  │  └─ env.ts
│  │  ├─ flags
│  │  │  ├─ index.ts
│  │  │  └─ player.ts
│  │  ├─ i18n
│  │  │  └─ index.ts
│  │  ├─ logger
│  │  │  └─ logger.ts
│  │  ├─ queryClient.ts
│  │  ├─ supabase
│  │  │  ├─ client.ts
│  │  │  ├─ errors.ts
│  │  │  ├─ index.d.ts
│  │  │  ├─ index.ts
│  │  │  └─ types.ts
│  │  └─ theme
│  │     ├─ index.ts
│  │     └─ tokens
│  │        ├─ combinedFormations.ts
│  │        ├─ index.ts
│  │        └─ matchStatistics.ts
│  ├─ modules
│  │  ├─ homepage
│  │  │  ├─ account
│  │  │  │  ├─ components
│  │  │  │  │  ├─ AccountMenu.tsx
│  │  │  │  │  ├─ BackupCodesModal.tsx
│  │  │  │  │  ├─ ChangeEmailModal.tsx
│  │  │  │  │  ├─ ChangePasswordModal.tsx
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  └─ LoadingState.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  └─ index.ts
│  │  │  │  ├─ hooks
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ screens
│  │  │  │  │  └─ AccountScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ flags.ts
│  │  │  │  │  ├─ mutations.ts
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ types
│  │  │  │  │  └─ index.ts
│  │  │  │  ├─ utils
│  │  │  │  │  └─ toast.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ AccountMenu.component.spec.tsx
│  │  │  │     ├─ AccountMenu.flags.spec.tsx
│  │  │  │     ├─ AccountScreen.logout.spec.tsx
│  │  │  │     ├─ AccountScreen.menu.spec.tsx
│  │  │  │     ├─ AccountScreen.states.spec.tsx
│  │  │  │     ├─ ChangeEmailModal.spec.tsx
│  │  │  │     ├─ ChangePasswordModal.spec.tsx
│  │  │  │     └─ ErrorView.spec.tsx
│  │  │  ├─ duels
│  │  │  │  ├─ components
│  │  │  │  │  ├─ DuelsWizard.tsx
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  └─ SkeletonGrid.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ scope.ts
│  │  │  │  │  ├─ timing.ts
│  │  │  │  │  └─ urls.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  ├─ useCompareFlow.ts
│  │  │  │  │  ├─ useLeaguesList.ts
│  │  │  │  │  ├─ useResolveFixture.ts
│  │  │  │  │  └─ useTeamsByLeague.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ screens
│  │  │  │  │  ├─ DuelsAdhocScreen.tsx
│  │  │  │  │  └─ DuelsTeamsScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ fixtures.ts
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  ├─ schemas.ts
│  │  │  │  │  └─ teams.ts
│  │  │  │  ├─ types
│  │  │  │  │  └─ stubs
│  │  │  │  │     └─ expo-router.d.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ CompareAdhocScreen.spec.tsx
│  │  │  │     ├─ components.test.tsx
│  │  │  │     ├─ DuelsAdhocScreen.test.tsx
│  │  │  │     ├─ DuelsTeamsScreen.test.tsx
│  │  │  │     ├─ fixtures.edge.spec.ts
│  │  │  │     ├─ fixtures.spec.ts
│  │  │  │     ├─ i18n.register.test.ts
│  │  │  │     ├─ services.queries.test.ts
│  │  │  │     ├─ services.teams.test.ts
│  │  │  │     ├─ useCompareFlow.test.tsx
│  │  │  │     ├─ useLeaguesAndTeams.spec.tsx
│  │  │  │     └─ useResolveFixture.spec.tsx
│  │  │  ├─ home
│  │  │  │  ├─ components
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ LeagueCard.tsx
│  │  │  │  │  ├─ LeaguesHeader.tsx
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  ├─ OptimizedHomeGrid.tsx
│  │  │  │  │  ├─ RecentSearchesList.tsx
│  │  │  │  │  ├─ SearchBar.tsx
│  │  │  │  │  └─ SearchResultsList.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  └─ index.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ useLeagues.ts
│  │  │  │  │  └─ useSearch.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ lib
│  │  │  │  │  └─ recents.ts
│  │  │  │  ├─ screens
│  │  │  │  │  └─ HomeScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ getLeagues.ts
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  ├─ schemas.ts
│  │  │  │  │  └─ search.ts
│  │  │  │  ├─ types
│  │  │  │  │  └─ index.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ EmptyAndErrorStates.test.tsx
│  │  │  │     ├─ HomeScreen.analytics.test.tsx
│  │  │  │     ├─ LeagueCard.test.tsx
│  │  │  │     ├─ OptimizedHomeGrid.test.tsx
│  │  │  │     ├─ recents.util.test.ts
│  │  │  │     ├─ search.test.ts
│  │  │  │     ├─ SearchBar.recents.test.tsx
│  │  │  │     ├─ SearchBar.test.tsx
│  │  │  │     ├─ SearchResultsList.snapshot.test.tsx
│  │  │  │     ├─ useLeagues.test.tsx
│  │  │  │     └─ useSearch.abort.test.tsx
│  │  │  ├─ index.ts
│  │  │  ├─ price
│  │  │  │  ├─ components
│  │  │  │  │  └─ PlanCard.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  └─ tokens.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  └─ usePlans.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ screens
│  │  │  │  │  └─ PriceScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ types
│  │  │  │  │  └─ stubs
│  │  │  │  │     ├─ app-aliases.d.ts
│  │  │  │  │     ├─ react-native.d.ts
│  │  │  │  │     └─ tanstack-react-query.d.ts
│  │  │  │  ├─ utils
│  │  │  │  │  └─ index.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ e2e
│  │  │  │     │  ├─ detox.setup.js
│  │  │  │     │  ├─ jest.config.js
│  │  │  │     │  └─ price.e2e.test.js
│  │  │  │     └─ unit
│  │  │  │        ├─ PlanCard.spec.tsx
│  │  │  │        ├─ PriceScreen.spec.tsx
│  │  │  │        └─ usePlans.spec.tsx
│  │  │  ├─ shared
│  │  │  │  ├─ components
│  │  │  │  │  ├─ TabBar.tsx
│  │  │  │  │  └─ __tests__
│  │  │  │  │     └─ TabBar.spec.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  ├─ tabs.ts
│  │  │  │  │  ├─ ui.ts
│  │  │  │  │  └─ __tests__
│  │  │  │  │     └─ tabs.i18n.spec.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  └─ useTabNavigation.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  └─ index.ts
│  │  │  └─ today
│  │  │     ├─ components
│  │  │     │  ├─ EmptyState.tsx
│  │  │     │  ├─ ErrorView.tsx
│  │  │     │  ├─ LeagueHeader.tsx
│  │  │     │  ├─ LoadingState.tsx
│  │  │     │  ├─ MatchCard.tsx
│  │  │     │  └─ SkeletonList.tsx
│  │  │     ├─ constants
│  │  │     │  └─ index.ts
│  │  │     ├─ hooks
│  │  │     │  ├─ useCollapsibleSections.ts
│  │  │     │  └─ useTodayMatches.ts
│  │  │     ├─ i18n
│  │  │     │  ├─ en.json
│  │  │     │  ├─ it.json
│  │  │     │  └─ register.ts
│  │  │     ├─ index.ts
│  │  │     ├─ screens
│  │  │     │  └─ TodayScreen.tsx
│  │  │     ├─ services
│  │  │     │  ├─ queries.ts
│  │  │     │  ├─ queryKeys.ts
│  │  │     │  └─ schemas.ts
│  │  │     ├─ types
│  │  │     ├─ utils
│  │  │     │  ├─ dateRange.ts
│  │  │     │  ├─ groupBy.ts
│  │  │     │  ├─ persist.ts
│  │  │     │  └─ profile.ts
│  │  │     └─ __tests__
│  │  │        ├─ components.spec.tsx
│  │  │        ├─ fetchTodayMatches.spec.ts
│  │  │        ├─ groupBy.spec.ts
│  │  │        ├─ i18n.register.spec.ts
│  │  │        ├─ persist.spec.ts
│  │  │        ├─ profile.spec.ts
│  │  │        ├─ TodayScreen.spec.tsx
│  │  │        ├─ useCollapsibleSections.spec.tsx
│  │  │        └─ useTodayMatches.spec.tsx
│  │  ├─ leagues
│  │  │  ├─ detail
│  │  │  │  ├─ constants
│  │  │  │  │  └─ tokens.ts
│  │  │  │  ├─ LeagueLayout.tsx
│  │  │  │  └─ screens
│  │  │  ├─ matchday
│  │  │  │  ├─ components
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  ├─ MatchdayMatches.tsx
│  │  │  │  │  └─ SkeletonMatchList.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  └─ tokens.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  └─ useMatchdayMatches.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ README.md
│  │  │  │  ├─ screens
│  │  │  │  │  └─ MatchdayScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ adapters.ts
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ types
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ utils
│  │  │  │  │  └─ format.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ adapters.test.ts
│  │  │  │     ├─ LoadingState.test.tsx
│  │  │  │     ├─ MatchdayMatches.test.tsx
│  │  │  │     ├─ useMatchdayMatches.errors.test.ts
│  │  │  │     ├─ useMatchdayMatches.prefetch.test.ts
│  │  │  │     └─ useMatchdayMatches.test.ts
│  │  │  ├─ performance
│  │  │  │  ├─ components
│  │  │  │  │  ├─ ComparisonBanner.tsx
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  ├─ PerformanceTable.tsx
│  │  │  │  │  └─ ViewModeToggle.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  └─ tokens.ts
│  │  │  │  ├─ context
│  │  │  │  │  └─ PerformanceProvider.tsx
│  │  │  │  ├─ hooks
│  │  │  │  │  └─ useTeamPerformance.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ README.md
│  │  │  │  ├─ screens
│  │  │  │  │  └─ PerformanceScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ utils
│  │  │  │  │  ├─ columns.ts
│  │  │  │  │  └─ format.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ format.test.ts
│  │  │  │     ├─ PerformanceScreen.test.tsx
│  │  │  │     ├─ PerformanceTable.test.tsx
│  │  │  │     ├─ queries.test.ts
│  │  │  │     ├─ useTeamPerformance.test.ts
│  │  │  │     └─ __mocks__
│  │  │  │        └─ expo-image.ts
│  │  │  ├─ quotes
│  │  │  │  ├─ components
│  │  │  │  │  ├─ BetTypePicker.tsx
│  │  │  │  │  ├─ BookmakersList.tsx
│  │  │  │  │  ├─ Breadcrumbs.tsx
│  │  │  │  │  ├─ CategoryPicker.tsx
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  ├─ MatchList.tsx
│  │  │  │  │  ├─ PlayerList.tsx
│  │  │  │  │  ├─ StatPicker.tsx
│  │  │  │  │  ├─ steps
│  │  │  │  │  │  ├─ Step1.tsx
│  │  │  │  │  │  ├─ Step2.tsx
│  │  │  │  │  │  ├─ Step3.tsx
│  │  │  │  │  │  ├─ Step4.tsx
│  │  │  │  │  │  ├─ Step5.tsx
│  │  │  │  │  │  ├─ Step6.tsx
│  │  │  │  │  │  └─ Step7.tsx
│  │  │  │  │  └─ TeamList.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  ├─ domain.ts
│  │  │  │  │  ├─ positions.ts
│  │  │  │  │  ├─ scope.ts
│  │  │  │  │  └─ tokens.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  └─ useQuotesFlow.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  ├─ keys.ts
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ README.md
│  │  │  │  ├─ screens
│  │  │  │  │  └─ QuotesScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ adapters.ts
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ utils
│  │  │  │  │  ├─ analyticsPrivacy.ts
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  └─ positions.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ BetTypePicker.test.tsx
│  │  │  │     ├─ BookmakersList.test.tsx
│  │  │  │     ├─ CategoryPicker.test.tsx
│  │  │  │     ├─ MatchList.test.tsx
│  │  │  │     ├─ PlayerList.test.tsx
│  │  │  │     ├─ positions.test.ts
│  │  │  │     ├─ QuotesScreen.int.test.tsx
│  │  │  │     ├─ sortBookmakers.test.ts
│  │  │  │     ├─ StatPicker.test.tsx
│  │  │  │     ├─ Step1.test.tsx
│  │  │  │     ├─ Step3.test.tsx
│  │  │  │     ├─ Step4.test.tsx
│  │  │  │     ├─ Step7.test.tsx
│  │  │  │     ├─ TeamList.test.tsx
│  │  │  │     ├─ ui-states.test.tsx
│  │  │  │     └─ useQuotesFlow.test.ts
│  │  │  ├─ referee
│  │  │  │  ├─ components
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ LeagueAveragesCard.tsx
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  └─ RefereeTable.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  └─ tokens.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  └─ useReferees.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ README.md
│  │  │  │  ├─ screens
│  │  │  │  │  └─ RefereeScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ adapters.ts
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ types
│  │  │  │  │  └─ index.ts
│  │  │  │  ├─ utils
│  │  │  │  │  ├─ averages.ts
│  │  │  │  │  └─ sorting.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ adapters.test.ts
│  │  │  │     ├─ components.test.tsx
│  │  │  │     ├─ queries.test.ts
│  │  │  │     ├─ RefereeScreen.test.tsx
│  │  │  │     ├─ useReferees.test.tsx
│  │  │  │     └─ utils.test.ts
│  │  │  ├─ standings
│  │  │  │  ├─ components
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  ├─ StandingsRow.tsx
│  │  │  │  │  ├─ StandingsTable.tsx
│  │  │  │  │  └─ ViewModeToggle.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  └─ tokens.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  └─ useStandings.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ README.md
│  │  │  │  ├─ screens
│  │  │  │  │  └─ StandingsScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ utils
│  │  │  │  │  ├─ formatters.ts
│  │  │  │  │  └─ formDots.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ formDots.spec.ts
│  │  │  │     ├─ StandingsScreen.error.spec.tsx
│  │  │  │     ├─ StandingsTable.ui.spec.tsx
│  │  │  │     └─ useStandings.spec.ts
│  │  │  ├─ statistics
│  │  │  │  ├─ components
│  │  │  │  │  ├─ CategorySection.tsx
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  ├─ PlayerRow.tsx
│  │  │  │  │  └─ StatisticsModal.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  ├─ excludeGK.ts
│  │  │  │  │  └─ tokens.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  ├─ useCategoryModal.ts
│  │  │  │  │  └─ useLeagueStatistics.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ README.md
│  │  │  │  ├─ screens
│  │  │  │  │  └─ StatisticsScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ adapters.ts
│  │  │  │  │  ├─ queries.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ utils
│  │  │  │  │  └─ formatters.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ CategorySection.spec.tsx
│  │  │  │     ├─ queryKeys.spec.ts
│  │  │  │     ├─ StatisticsModal.spec.tsx
│  │  │  │     ├─ useCategoryModal.spec.tsx
│  │  │  │     ├─ useLeagueStatistics.spec.ts
│  │  │  │     └─ __snapshots__
│  │  │  └─ teams
│  │  │     ├─ components
│  │  │     │  ├─ EmptyState.tsx
│  │  │     │  ├─ ErrorView.tsx
│  │  │     │  ├─ LoadingState.tsx
│  │  │     │  ├─ SkeletonList.tsx
│  │  │     │  └─ TeamList.tsx
│  │  │     ├─ constants
│  │  │     │  └─ tokens.ts
│  │  │     ├─ hooks
│  │  │     │  ├─ useTeams.ts
│  │  │     │  └─ useTeamsList.ts
│  │  │     ├─ i18n
│  │  │     │  ├─ en.json
│  │  │     │  ├─ it.json
│  │  │     │  └─ register.ts
│  │  │     ├─ index.ts
│  │  │     ├─ README.md
│  │  │     ├─ screens
│  │  │     │  └─ TeamsScreen.tsx
│  │  │     ├─ services
│  │  │     │  ├─ prefetch.ts
│  │  │     │  ├─ queries.ts
│  │  │     │  ├─ queryKeys.ts
│  │  │     │  └─ schemas.ts
│  │  │     ├─ utils
│  │  │     │  └─ README.md
│  │  │     └─ __tests__
│  │  │        ├─ queries.invalidPayload.spec.ts
│  │  │        ├─ TeamList.spec.tsx
│  │  │        ├─ TeamsScreen.spec.tsx
│  │  │        └─ useTeams.spec.tsx
│  │  ├─ match
│  │  │  ├─ completed
│  │  │  │  ├─ ball-coordinates
│  │  │  │  │  ├─ components
│  │  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  │  ├─ ShotDetailsModal.tsx
│  │  │  │  │  │  ├─ ShotField.tsx
│  │  │  │  │  │  ├─ ShotLegend.tsx
│  │  │  │  │  │  ├─ ShotNavigator.tsx
│  │  │  │  │  │  └─ TeamFilterChips.tsx
│  │  │  │  │  ├─ constants
│  │  │  │  │  │  └─ ui.ts
│  │  │  │  │  ├─ hooks
│  │  │  │  │  │  ├─ useBallCoordinates.ts
│  │  │  │  │  │  └─ useShotDetails.ts
│  │  │  │  │  ├─ i18n
│  │  │  │  │  │  ├─ en.json
│  │  │  │  │  │  ├─ it.json
│  │  │  │  │  │  └─ register.ts
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ README.md
│  │  │  │  │  ├─ screens
│  │  │  │  │  │  └─ MatchBallCoordinatesTabScreen.tsx
│  │  │  │  │  ├─ services
│  │  │  │  │  │  ├─ getBallCoordinates.ts
│  │  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  │  └─ schemas.ts
│  │  │  │  │  ├─ types
│  │  │  │  │  │  └─ index.ts
│  │  │  │  │  ├─ utils
│  │  │  │  │  │  ├─ field.ts
│  │  │  │  │  │  └─ shots.ts
│  │  │  │  │  └─ __tests__
│  │  │  │  │     ├─ components.ShotDetailsModal.test.tsx
│  │  │  │  │     ├─ components.ShotLegend.test.tsx
│  │  │  │  │     ├─ components.ShotNavigator.test.tsx
│  │  │  │  │     ├─ components.TeamFilterChips.test.tsx
│  │  │  │  │     ├─ field.utils.test.ts
│  │  │  │  │     ├─ screen.test.tsx
│  │  │  │  │     ├─ shots.utils.test.ts
│  │  │  │  │     ├─ useBallCoordinates.test.tsx
│  │  │  │  │     └─ useShotDetails.test.tsx
│  │  │  │  ├─ events
│  │  │  │  │  ├─ components
│  │  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  │  ├─ EventIconAdapter.tsx
│  │  │  │  │  │  ├─ EventRow.tsx
│  │  │  │  │  │  ├─ FeatureDisabledState.tsx
│  │  │  │  │  │  ├─ HalfHeader.tsx
│  │  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  │  ├─ NoEventsState.tsx
│  │  │  │  │  │  └─ VarRow.tsx
│  │  │  │  │  ├─ constants
│  │  │  │  │  │  └─ ui.ts
│  │  │  │  │  ├─ hooks
│  │  │  │  │  │  └─ useMatchEvents.ts
│  │  │  │  │  ├─ i18n
│  │  │  │  │  │  ├─ en.json
│  │  │  │  │  │  ├─ it.json
│  │  │  │  │  │  └─ register.ts
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ README.md
│  │  │  │  │  ├─ screens
│  │  │  │  │  │  └─ MatchEventsTabScreen.tsx
│  │  │  │  │  ├─ services
│  │  │  │  │  │  ├─ getMatchEvents.ts
│  │  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  │  └─ schemas.ts
│  │  │  │  │  ├─ types
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  └─ stubs
│  │  │  │  │  │     └─ react-native.d.ts
│  │  │  │  │  ├─ utils
│  │  │  │  │  │  └─ events.ts
│  │  │  │  │  └─ __tests__
│  │  │  │  │     ├─ components.ErrorView.test.tsx
│  │  │  │  │     ├─ components.EventRow.test.tsx
│  │  │  │  │     ├─ components.HalfHeader.test.tsx
│  │  │  │  │     ├─ components.VarRow.test.tsx
│  │  │  │  │     ├─ hook.useMatchEvents.test.ts
│  │  │  │  │     ├─ services.getMatchEvents.test.ts
│  │  │  │  │     └─ utils.events.test.ts
│  │  │  │  ├─ formations
│  │  │  │  │  ├─ components
│  │  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  │  ├─ FormationField.tsx
│  │  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  │  ├─ PlayerDot.tsx
│  │  │  │  │  │  ├─ PlayersGrid.tsx
│  │  │  │  │  │  ├─ PlayerStatsModal.tsx
│  │  │  │  │  │  ├─ SubstitutionRow.tsx
│  │  │  │  │  │  ├─ SubstitutionsFilter.tsx
│  │  │  │  │  │  ├─ SubstitutionsList.tsx
│  │  │  │  │  │  └─ TeamHeader.tsx
│  │  │  │  │  ├─ constants
│  │  │  │  │  │  └─ ui.ts
│  │  │  │  │  ├─ hooks
│  │  │  │  │  │  ├─ useMatchFormations.ts
│  │  │  │  │  │  ├─ useMatchSubstitutions.ts
│  │  │  │  │  │  └─ usePlayerMatchStats.ts
│  │  │  │  │  ├─ i18n
│  │  │  │  │  │  ├─ en.json
│  │  │  │  │  │  ├─ it.json
│  │  │  │  │  │  └─ register.ts
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ jest.config.cjs
│  │  │  │  │  ├─ README.md
│  │  │  │  │  ├─ screens
│  │  │  │  │  │  └─ MatchFormationsTabScreen.tsx
│  │  │  │  │  ├─ services
│  │  │  │  │  │  ├─ getGoalEvents.ts
│  │  │  │  │  │  ├─ getLineups.ts
│  │  │  │  │  │  ├─ getPlayerMatchStats.ts
│  │  │  │  │  │  ├─ getSubstitutionEvents.ts
│  │  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  │  └─ schemas.ts
│  │  │  │  │  ├─ types
│  │  │  │  │  │  └─ index.ts
│  │  │  │  │  ├─ utils
│  │  │  │  │  │  ├─ formation.ts
│  │  │  │  │  │  └─ rating.ts
│  │  │  │  │  └─ __tests__
│  │  │  │  │     ├─ formation.utils.test.ts
│  │  │  │  │     ├─ getLineups.service.test.ts
│  │  │  │  │     ├─ MatchFormationsTabScreen.substitutions.test.tsx
│  │  │  │  │     ├─ PlayersGrid.component.test.tsx
│  │  │  │  │     ├─ PlayerStatsModal.component.test.tsx
│  │  │  │  │     └─ useMatchSubstitutions.hook.test.ts
│  │  │  │  ├─ shared
│  │  │  │  └─ statistics
│  │  │  │     ├─ components
│  │  │  │     │  ├─ EmptyState.tsx
│  │  │  │     │  ├─ ErrorView.tsx
│  │  │  │     │  ├─ LoadingState.tsx
│  │  │  │     │  ├─ StatsList.tsx
│  │  │  │     │  └─ StatsRow.tsx
│  │  │  │     ├─ constants
│  │  │  │     │  └─ statDefinitions.ts
│  │  │  │     ├─ hooks
│  │  │  │     │  └─ useMatchStatistics.ts
│  │  │  │     ├─ i18n
│  │  │  │     │  ├─ en.json
│  │  │  │     │  ├─ it.json
│  │  │  │     │  └─ register.ts
│  │  │  │     ├─ index.ts
│  │  │  │     ├─ README.md
│  │  │  │     ├─ screens
│  │  │  │     │  └─ MatchStatisticsTabScreen.tsx
│  │  │  │     ├─ services
│  │  │  │     │  ├─ adapters.ts
│  │  │  │     │  ├─ getMatchStatistics.ts
│  │  │  │     │  ├─ queryKeys.ts
│  │  │  │     │  └─ schemas.ts
│  │  │  │     ├─ types
│  │  │  │     │  └─ index.ts
│  │  │  │     ├─ utils
│  │  │  │     │  └─ format.ts
│  │  │  │     └─ __tests__
│  │  │  │        ├─ getMatchStatistics.test.ts
│  │  │  │        ├─ MatchStatisticsTabScreen.test.tsx
│  │  │  │        ├─ StatsList.test.tsx
│  │  │  │        ├─ StatsRow.test.tsx
│  │  │  │        └─ useMatchStatistics.hook.test.ts
│  │  │  ├─ queryKeys.ts
│  │  │  ├─ shared
│  │  │  └─ upcoming
│  │  │     ├─ analysis
│  │  │     │  ├─ components
│  │  │     │  │  ├─ AnalysisModeChips.tsx
│  │  │     │  │  ├─ ColumnSummary.tsx
│  │  │     │  │  ├─ EmptyState.tsx
│  │  │     │  │  ├─ ErrorView.tsx
│  │  │     │  │  ├─ LineInput.tsx
│  │  │     │  │  ├─ LoadingState.tsx
│  │  │     │  │  ├─ LocationToggle.tsx
│  │  │     │  │  ├─ MatchCard.tsx
│  │  │     │  │  └─ StatTypeChips.tsx
│  │  │     │  ├─ hooks
│  │  │     │  │  └─ usePreMatchAnalysis.ts
│  │  │     │  ├─ i18n
│  │  │     │  │  ├─ en.json
│  │  │     │  │  ├─ it.json
│  │  │     │  │  └─ register.ts
│  │  │     │  ├─ index.ts
│  │  │     │  ├─ README.md
│  │  │     │  ├─ screen
│  │  │     │  │  └─ PreMatchAnalysisScreen.tsx
│  │  │     │  ├─ services
│  │  │     │  │  ├─ getAnalysisMatches.ts
│  │  │     │  │  ├─ queries.ts
│  │  │     │  │  ├─ queryKeys.ts
│  │  │     │  │  └─ schemas.ts
│  │  │     │  ├─ types
│  │  │     │  │  └─ index.ts
│  │  │     │  ├─ utils
│  │  │     │  │  ├─ compute.ts
│  │  │     │  │  ├─ input.ts
│  │  │     │  │  └─ statMapping.ts
│  │  │     │  ├─ __stubs__
│  │  │     │  │  └─ core-supabase.ts
│  │  │     │  └─ __tests__
│  │  │     │     ├─ components.AnalysisModeChips.snapshot.test.tsx
│  │  │     │     ├─ components.MatchCard.snapshot.test.tsx
│  │  │     │     ├─ hooks.usePreMatchAnalysis.test.tsx
│  │  │     │     ├─ services.getAnalysisMatches.test.ts
│  │  │     │     ├─ utils.compute.more.test.ts
│  │  │     │     ├─ utils.compute.test.ts
│  │  │     │     ├─ utils.input.test.ts
│  │  │     │     └─ __snapshots__
│  │  │     │        └─ components.AnalysisModeChips.snapshot.test.tsx.snap
│  │  │     ├─ combined-formations
│  │  │     │  ├─ components
│  │  │     │  │  ├─ ControlCard.tsx
│  │  │     │  │  ├─ EmptyState.tsx
│  │  │     │  │  ├─ ErrorView.tsx
│  │  │     │  │  ├─ Field.tsx
│  │  │     │  │  ├─ index.ts
│  │  │     │  │  ├─ LoadingState.tsx
│  │  │     │  │  ├─ PlayerBadge.tsx
│  │  │     │  │  └─ PredictionsList.tsx
│  │  │     │  ├─ constants
│  │  │     │  │  └─ tokens.ts
│  │  │     │  ├─ hooks
│  │  │     │  │  ├─ useCombinedFormations.ts
│  │  │     │  │  └─ usePredictions.ts
│  │  │     │  ├─ i18n
│  │  │     │  │  ├─ en.json
│  │  │     │  │  ├─ it.json
│  │  │     │  │  └─ register.ts
│  │  │     │  ├─ index.ts
│  │  │     │  ├─ README.md
│  │  │     │  ├─ screen
│  │  │     │  │  ├─ CombinedFormationsScreen.tsx
│  │  │     │  │  └─ index.ts
│  │  │     │  ├─ services
│  │  │     │  │  ├─ adapters.ts
│  │  │     │  │  ├─ fetchFrequentLineups.ts
│  │  │     │  │  ├─ fetchLineupsWithPlayers.ts
│  │  │     │  │  ├─ fetchPlayerStatsAggregates.ts
│  │  │     │  │  ├─ queries.ts
│  │  │     │  │  ├─ queryKeys.ts
│  │  │     │  │  └─ schemas.ts
│  │  │     │  ├─ types
│  │  │     │  │  └─ index.ts
│  │  │     │  ├─ utils
│  │  │     │  │  ├─ formation.ts
│  │  │     │  │  ├─ geometry.ts
│  │  │     │  │  ├─ normalize.ts
│  │  │     │  │  ├─ predictions.ts
│  │  │     │  │  └─ stats.ts
│  │  │     │  └─ __tests__
│  │  │     │     ├─ components.ControlCard.test.tsx
│  │  │     │     ├─ components.Field.test.tsx
│  │  │     │     ├─ formation.test.ts
│  │  │     │     ├─ geometry.test.ts
│  │  │     │     ├─ hooks.useCombinedFormations.test.ts
│  │  │     │     ├─ predictions.test.ts
│  │  │     │     └─ stats.test.ts
│  │  │     ├─ compare
│  │  │     │  ├─ components
│  │  │     │  │  ├─ FiltersChips.tsx
│  │  │     │  │  ├─ PossessionCard.tsx
│  │  │     │  │  ├─ StatCard.tsx
│  │  │     │  │  └─ SummaryTable.tsx
│  │  │     │  ├─ constants
│  │  │     │  │  └─ ui.ts
│  │  │     │  ├─ hooks
│  │  │     │  │  ├─ useCompareFilters.ts
│  │  │     │  │  └─ usePreMatchCompare.ts
│  │  │     │  ├─ i18n
│  │  │     │  │  ├─ en.json
│  │  │     │  │  ├─ it.json
│  │  │     │  │  └─ register.ts
│  │  │     │  ├─ index.ts
│  │  │     │  ├─ README.md
│  │  │     │  ├─ schemas
│  │  │     │  │  └─ teamStats.ts
│  │  │     │  ├─ screens
│  │  │     │  │  └─ PreMatchCompareScreen.tsx
│  │  │     │  ├─ services
│  │  │     │  │  ├─ getCompareStats.ts
│  │  │     │  │  ├─ queries.ts
│  │  │     │  │  ├─ queryKeys.ts
│  │  │     │  │  └─ schemas.ts
│  │  │     │  ├─ types
│  │  │     │  │  ├─ filters.ts
│  │  │     │  │  └─ teamStats.ts
│  │  │     │  ├─ utils
│  │  │     │  │  ├─ colorLogic.ts
│  │  │     │  │  ├─ expected.ts
│  │  │     │  │  ├─ format.ts
│  │  │     │  │  └─ tableMap.ts
│  │  │     │  └─ __tests__
│  │  │     │     ├─ expected.test.ts
│  │  │     │     ├─ FiltersChips.test.tsx
│  │  │     │     ├─ getCompareStats.test.ts
│  │  │     │     ├─ PossessionCard.test.tsx
│  │  │     │     ├─ StatCard.test.tsx
│  │  │     │     ├─ SummaryTable.test.tsx
│  │  │     │     └─ usePreMatchCompare.test.tsx
│  │  │     ├─ officials
│  │  │     │  ├─ components
│  │  │     │  │  ├─ EmptyState.tsx
│  │  │     │  │  ├─ ErrorView.tsx
│  │  │     │  │  ├─ LoadingState.tsx
│  │  │     │  │  ├─ OfficialFormationsCard.tsx
│  │  │     │  │  ├─ PlayerStatsModal.tsx
│  │  │     │  │  └─ UnavailablePlayersCard.tsx
│  │  │     │  ├─ constants
│  │  │     │  │  └─ ui.ts
│  │  │     │  ├─ hooks
│  │  │     │  │  ├─ useOfficialFormations.ts
│  │  │     │  │  ├─ usePlayerStatsModal.ts
│  │  │     │  │  └─ useUnavailablePlayers.ts
│  │  │     │  ├─ i18n
│  │  │     │  │  ├─ en.json
│  │  │     │  │  ├─ it.json
│  │  │     │  │  └─ register.ts
│  │  │     │  ├─ index.ts
│  │  │     │  ├─ README.md
│  │  │     │  ├─ screen
│  │  │     │  │  └─ OfficialsTabScreen.tsx
│  │  │     │  ├─ services
│  │  │     │  │  ├─ fetchFrequentLineups.ts
│  │  │     │  │  ├─ fetchLineupsWithPlayers.ts
│  │  │     │  │  ├─ fetchPlayerStatsForMatch.ts
│  │  │     │  │  ├─ fetchUnavailablePlayers.ts
│  │  │     │  │  ├─ queries.ts
│  │  │     │  │  ├─ queryKeys.ts
│  │  │     │  │  └─ schemas.ts
│  │  │     │  ├─ types
│  │  │     │  │  └─ index.ts
│  │  │     │  ├─ utils
│  │  │     │  │  ├─ formation.ts
│  │  │     │  │  ├─ icons.ts
│  │  │     │  │  ├─ normalize.ts
│  │  │     │  │  └─ rating.ts
│  │  │     │  └─ __tests__
│  │  │     │     ├─ components.edgecases.test.tsx
│  │  │     │     ├─ components.smoke.test.tsx
│  │  │     │     ├─ hooks.useOfficialFormations.test.tsx
│  │  │     │     ├─ hooks.usePlayerStatsModal.test.tsx
│  │  │     │     ├─ hooks.useUnavailablePlayers.test.tsx
│  │  │     │     ├─ services.test.ts
│  │  │     │     └─ utils.test.ts
│  │  │     └─ shared
│  │  ├─ player
│  │  │  ├─ form
│  │  │  │  ├─ components
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  ├─ MatchCard.tsx
│  │  │  │  │  └─ MatchesList.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  ├─ injuries.ts
│  │  │  │  │  └─ ui.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  └─ usePlayerForm.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ README.md
│  │  │  │  ├─ screens
│  │  │  │  │  └─ PlayerFormTabScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ getPlayerFormMatches.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ types
│  │  │  │  │  └─ index.ts
│  │  │  │  ├─ utils
│  │  │  │  │  ├─ date.ts
│  │  │  │  │  └─ rating.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ components.ErrorView.test.tsx
│  │  │  │     ├─ components.LoadingState.test.tsx
│  │  │  │     ├─ components.MatchCard.navigation.test.tsx
│  │  │  │     ├─ components.MatchCard.test.tsx
│  │  │  │     ├─ components.MatchesList.test.tsx
│  │  │  │     ├─ getPlayerFormMatches.test.ts
│  │  │  │     ├─ screens.PlayerFormTabScreen.flag.test.tsx
│  │  │  │     ├─ screens.PlayerFormTabScreen.test.tsx
│  │  │  │     ├─ usePlayerForm.hook.test.ts
│  │  │  │     └─ usePlayerForm.select.test.ts
│  │  │  ├─ statistics
│  │  │  │  ├─ components
│  │  │  │  │  ├─ EmptyState.tsx
│  │  │  │  │  ├─ ErrorView.tsx
│  │  │  │  │  ├─ FiltersToggle.tsx
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ LoadingState.tsx
│  │  │  │  │  ├─ Per90Toggle.tsx
│  │  │  │  │  └─ StatsTable.tsx
│  │  │  │  ├─ constants
│  │  │  │  │  └─ ui.ts
│  │  │  │  ├─ hooks
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  └─ usePlayerStatistics.ts
│  │  │  │  ├─ i18n
│  │  │  │  │  ├─ en.json
│  │  │  │  │  ├─ it.json
│  │  │  │  │  └─ register.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ README.md
│  │  │  │  ├─ screens
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  └─ PlayerStatisticsTabScreen.tsx
│  │  │  │  ├─ services
│  │  │  │  │  ├─ getPlayerStats.ts
│  │  │  │  │  ├─ index.ts
│  │  │  │  │  ├─ queryKeys.ts
│  │  │  │  │  └─ schemas.ts
│  │  │  │  ├─ types
│  │  │  │  │  └─ index.ts
│  │  │  │  └─ __tests__
│  │  │  │     ├─ getPlayerStats.service.test.ts
│  │  │  │     ├─ PlayerStatisticsTabScreen.test.tsx
│  │  │  │     ├─ StatsTable.component.test.tsx
│  │  │  │     └─ usePlayerStatistics.hook.test.ts
│  │  │  └─ synopsis
│  │  │     ├─ components
│  │  │     │  ├─ EmptyState.tsx
│  │  │     │  ├─ ErrorView.tsx
│  │  │     │  ├─ LoadingState.tsx
│  │  │     │  ├─ PositionRatingsField.stories.tsx
│  │  │     │  ├─ PositionRatingsField.tsx
│  │  │     │  ├─ PositionRatingsFieldSkeleton.tsx
│  │  │     │  ├─ ProsCons.tsx
│  │  │     │  ├─ StatsCards.stories.tsx
│  │  │     │  ├─ StatsCards.tsx
│  │  │     │  ├─ StatsCardsSkeleton.tsx
│  │  │     │  ├─ SuperpowersList.stories.tsx
│  │  │     │  └─ SuperpowersList.tsx
│  │  │     ├─ constants
│  │  │     │  ├─ statLabels.ts
│  │  │     │  ├─ thresholds.ts
│  │  │     │  └─ ui.ts
│  │  │     ├─ hooks
│  │  │     │  ├─ usePlayerSynopsis.ts
│  │  │     │  ├─ usePositionRatings.ts
│  │  │     │  └─ useProsCons.ts
│  │  │     ├─ i18n
│  │  │     │  ├─ en.json
│  │  │     │  ├─ it.json
│  │  │     │  └─ register.ts
│  │  │     ├─ index.ts
│  │  │     ├─ README.md
│  │  │     ├─ screens
│  │  │     │  └─ PlayerSynopsisTabScreen.tsx
│  │  │     ├─ services
│  │  │     │  ├─ getDetailedStats.ts
│  │  │     │  ├─ getLineups.ts
│  │  │     │  ├─ getMatchRatings.ts
│  │  │     │  ├─ getOverviewStats.ts
│  │  │     │  ├─ getSidelinedCount.ts
│  │  │     │  ├─ getSuperpowers.ts
│  │  │     │  ├─ queryKeys.ts
│  │  │     │  └─ schemas.ts
│  │  │     ├─ types
│  │  │     │  └─ index.ts
│  │  │     ├─ utils
│  │  │     │  └─ field.ts
│  │  │     └─ __tests__
│  │  │        ├─ components.test.tsx
│  │  │        ├─ PlayerSynopsisTabScreen.test.tsx
│  │  │        ├─ PositionRatingsField.snapshot.test.tsx
│  │  │        ├─ PositionRatingsField.test.tsx
│  │  │        ├─ services.test.ts
│  │  │        ├─ SuperpowersList.struct.test.tsx
│  │  │        ├─ usePlayerSynopsis.test.ts
│  │  │        └─ useProsCons.role.test.ts
│  │  └─ team
│  │     ├─ formations
│  │     │  ├─ components
│  │     │  │  ├─ EmptyState.tsx
│  │     │  │  ├─ ErrorView.tsx
│  │     │  │  ├─ FormationField.tsx
│  │     │  │  ├─ FormationRow.tsx
│  │     │  │  ├─ FormationSkeleton.tsx
│  │     │  │  ├─ LoadingState.tsx
│  │     │  │  └─ PlayerDot.tsx
│  │     │  ├─ constants
│  │     │  │  ├─ query.ts
│  │     │  │  ├─ texts.ts
│  │     │  │  └─ ui.ts
│  │     │  ├─ hooks
│  │     │  │  ├─ useDebouncedLoading.ts
│  │     │  │  ├─ useIdealFormation.ts
│  │     │  │  └─ useResponsiveDotSize.ts
│  │     │  ├─ i18n
│  │     │  │  ├─ en.json
│  │     │  │  ├─ it.json
│  │     │  │  └─ register.ts
│  │     │  ├─ index.ts
│  │     │  ├─ README.md
│  │     │  ├─ screens
│  │     │  │  └─ IdealFormationsTabScreen.tsx
│  │     │  ├─ services
│  │     │  │  ├─ getIdealFormation.ts
│  │     │  │  ├─ queryKeys.ts
│  │     │  │  └─ schemas.ts
│  │     │  ├─ types
│  │     │  │  └─ index.ts
│  │     │  ├─ utils
│  │     │  │  └─ formation.ts
│  │     │  └─ __tests__
│  │     │     ├─ CalmLoading.test.tsx
│  │     │     ├─ formation.utils.test.ts
│  │     │     ├─ FormationField.snapshot.test.tsx
│  │     │     ├─ FormationRow.snapshot.test.tsx
│  │     │     ├─ FormationSkeleton.test.tsx
│  │     │     ├─ getIdealFormation.service.test.ts
│  │     │     ├─ IdealFormationsTabScreen.test.tsx
│  │     │     ├─ PlayerDot.a11y.test.tsx
│  │     │     ├─ PlayerDot.component.test.tsx
│  │     │     ├─ useIdealFormation.hook.test.ts
│  │     │     └─ __snapshots__
│  │     │        ├─ FormationField.snapshot.test.tsx.snap
│  │     │        └─ FormationRow.snapshot.test.tsx.snap
│  │     ├─ matches
│  │     │  ├─ components
│  │     │  │  ├─ EmptyState.tsx
│  │     │  │  ├─ ErrorView.tsx
│  │     │  │  ├─ LoadingState.tsx
│  │     │  │  └─ MatchItem.tsx
│  │     │  ├─ constants
│  │     │  │  └─ index.ts
│  │     │  ├─ hooks
│  │     │  │  └─ useTeamMatches.ts
│  │     │  ├─ i18n
│  │     │  │  ├─ en.json
│  │     │  │  ├─ it.json
│  │     │  │  └─ register.ts
│  │     │  ├─ index.ts
│  │     │  ├─ README.md
│  │     │  ├─ screens
│  │     │  │  └─ TeamMatchesTabScreen.tsx
│  │     │  ├─ services
│  │     │  │  ├─ getTeamMatches.ts
│  │     │  │  ├─ queryKeys.ts
│  │     │  │  └─ schemas.ts
│  │     │  └─ types
│  │     │     └─ index.ts
│  │     ├─ overview
│  │     │  ├─ components
│  │     │  │  ├─ EmptyState.tsx
│  │     │  │  ├─ ErrorView.tsx
│  │     │  │  ├─ InsightsList.tsx
│  │     │  │  ├─ LoadingState.tsx
│  │     │  │  ├─ MatchCard.tsx
│  │     │  │  └─ NextMatchCard.tsx
│  │     │  ├─ constants
│  │     │  │  └─ index.ts
│  │     │  ├─ hooks
│  │     │  │  └─ useTeamOverview.ts
│  │     │  ├─ i18n
│  │     │  │  ├─ en.json
│  │     │  │  ├─ it.json
│  │     │  │  └─ register.ts
│  │     │  ├─ index.ts
│  │     │  ├─ README.md
│  │     │  ├─ screens
│  │     │  │  └─ TeamOverviewTabScreen.tsx
│  │     │  ├─ services
│  │     │  │  ├─ getNextMatch.ts
│  │     │  │  ├─ getPerformanceHighlights.ts
│  │     │  │  ├─ getTeamInsights.ts
│  │     │  │  ├─ getTeamLeaders.ts
│  │     │  │  ├─ getTeamMatches.ts
│  │     │  │  ├─ queryKeys.ts
│  │     │  │  └─ schemas.ts
│  │     │  ├─ tests
│  │     │  │  ├─ hooks
│  │     │  │  │  └─ useTeamOverview.test.tsx
│  │     │  │  ├─ screens
│  │     │  │  │  └─ TeamOverviewTabScreen.test.tsx
│  │     │  │  └─ services
│  │     │  │     ├─ getNextMatch.test.ts
│  │     │  │     ├─ getTeamInsights.test.ts
│  │     │  │     └─ getTeamMatches.test.ts
│  │     │  └─ types
│  │     │     └─ index.ts
│  │     ├─ roster
│  │     │  ├─ components
│  │     │  │  ├─ EmptyState.tsx
│  │     │  │  ├─ ErrorView.tsx
│  │     │  │  ├─ FiltersChips.tsx
│  │     │  │  ├─ LoadingState.tsx
│  │     │  │  ├─ RosterCard.tsx
│  │     │  │  └─ RosterList.tsx
│  │     │  ├─ constants
│  │     │  │  └─ ui.ts
│  │     │  ├─ hooks
│  │     │  │  └─ useRoster.ts
│  │     │  ├─ i18n
│  │     │  │  ├─ en.json
│  │     │  │  ├─ it.json
│  │     │  │  └─ register.ts
│  │     │  ├─ index.ts
│  │     │  ├─ README.md
│  │     │  ├─ screens
│  │     │  │  └─ RosterTabScreen.tsx
│  │     │  ├─ services
│  │     │  │  ├─ getRoster.ts
│  │     │  │  ├─ queryKeys.ts
│  │     │  │  └─ schemas.ts
│  │     │  ├─ tests
│  │     │  │  ├─ getRoster.test.ts
│  │     │  │  ├─ RosterCard.test.tsx
│  │     │  │  ├─ RosterList.test.tsx
│  │     │  │  ├─ RosterTabScreen.branching.test.tsx
│  │     │  │  ├─ RosterTabScreen.test.tsx
│  │     │  │  └─ useRoster.test.ts
│  │     │  ├─ types
│  │     │  │  └─ index.ts
│  │     │  └─ __tests__
│  │     │     ├─ a11y.spec.tsx
│  │     │     ├─ components
│  │     │     ├─ hooks
│  │     │     ├─ navigation.smoke.spec.tsx
│  │     │     ├─ screens
│  │     │     └─ services
│  │     └─ statistics
│  │        ├─ components
│  │        │  ├─ EmptyState.tsx
│  │        │  ├─ ErrorView.tsx
│  │        │  ├─ FiltersToggle.tsx
│  │        │  ├─ Heatmap.tsx
│  │        │  ├─ LoadingState.tsx
│  │        │  ├─ ShotZoneSummary.tsx
│  │        │  └─ StatsTable.tsx
│  │        ├─ constants
│  │        │  └─ ui.ts
│  │        ├─ hooks
│  │        │  ├─ index.ts
│  │        │  ├─ useShotHeatmap.ts
│  │        │  └─ useTeamStatistics.ts
│  │        ├─ i18n
│  │        │  ├─ en.json
│  │        │  ├─ it.json
│  │        │  └─ register.ts
│  │        ├─ index.ts
│  │        ├─ README.md
│  │        ├─ screens
│  │        │  └─ TeamStatisticsTabScreen.tsx
│  │        ├─ services
│  │        │  ├─ getShotCoordinates.ts
│  │        │  ├─ getTeamStats.ts
│  │        │  ├─ queryKeys.ts
│  │        │  └─ schemas.ts
│  │        ├─ types
│  │        ├─ utils
│  │        │  └─ heatmap.ts
│  │        └─ __tests__
│  │           ├─ FiltersToggle.spec.tsx
│  │           ├─ getShotCoordinates.spec.ts
│  │           ├─ getTeamStats.spec.ts
│  │           ├─ heatmap.utils.spec.ts
│  │           ├─ StatsTable.spec.tsx
│  │           ├─ useShotHeatmap.spec.tsx
│  │           └─ useTeamStatistics.spec.tsx
│  ├─ shared
│  │  ├─ components
│  │  │  ├─ EventIcon.tsx
│  │  │  └─ FeatureDisabledView.tsx
│  │  ├─ datetime
│  │  │  └─ timezone.ts
│  │  ├─ i18n
│  │  │  └─ country.ts
│  │  ├─ list
│  │  │  ├─ README.md
│  │  │  └─ VirtualList.tsx
│  │  ├─ theme
│  │  │  └─ compareTokens.ts
│  │  ├─ ui
│  │  └─ utils
│  │     ├─ format.ts
│  │     └─ url.ts
│  └─ types
│     ├─ d3-contour.d.ts
│     ├─ matchTypes.ts
│     ├─ react-native-compat.d.ts
│     ├─ supabase.d.ts
│     └─ supabase.ts
├─ supabase
│  ├─ .temp
│  │  └─ cli-latest
│  ├─ functions
│  │  ├─ clerk-disable-backup-codes
│  │  │  ├─ deno.json
│  │  │  └─ index.ts
│  │  ├─ clerk-update-email
│  │  │  ├─ deno.json
│  │  │  └─ index.ts
│  │  ├─ clerk-verify-backup-code
│  │  │  ├─ deno.json
│  │  │  └─ index.ts
│  │  ├─ clerk-verify-password
│  │  │  ├─ deno.json
│  │  │  └─ index.ts
│  │  ├─ tsconfig.json
│  │  └─ _shared
│  │     └─ cors.ts
│  ├─ migrations
│  │  ├─ 20240322000001_create_team_formations_table.sql
│  │  ├─ 20250103000001_create_profiles_table.sql
│  │  ├─ 20250103000002_fix_profiles_table.sql
│  │  ├─ 20250103000003_remove_profiles_table.sql
│  │  ├─ 20250103000004_remove_profiles_completely.sql
│  │  ├─ 20250103000005_cleanup_auth_triggers.sql
│  │  ├─ 20250103000006_create_basic_rls_policies.sql
│  │  ├─ 20251109_0001_create_plans.sql
│  │  └─ 20251109_0002_seed_plans.sql
│  └─ README.md
├─ TODO.md
├─ tsconfig.json
├─ tsconfig.module-homepage-account.json
├─ tsconfig.module-homepage-duels.json
├─ tsconfig.module-homepage-home.json
├─ tsconfig.module-homepage-matches.json
├─ tsconfig.module-homepage-price.json
├─ tsconfig.module-homepage-today.json
├─ tsconfig.module-leagues-matchday.json
├─ tsconfig.module-leagues-performance.json
├─ tsconfig.module-leagues-quotes.json
├─ tsconfig.module-leagues-referee.json
├─ tsconfig.module-leagues-standings.json
├─ tsconfig.module-leagues-statistics.json
├─ tsconfig.module-leagues-teams.json
├─ tsconfig.module-match-completed-ball-coordinates.json
├─ tsconfig.module-match-completed-events.json
├─ tsconfig.module-match-completed-formations.json
├─ tsconfig.module-match-prematch-analysis.json
├─ tsconfig.module-match-upcoming-analysis.json
├─ tsconfig.module-match-upcoming-combined.json
├─ tsconfig.module-match-upcoming-compare.json
├─ tsconfig.module-match-upcoming-officials.json
├─ tsconfig.module-match.json
├─ tsconfig.module-player-form.json
├─ tsconfig.module-player-statistics.json
├─ tsconfig.module-player-synopsis.json
├─ tsconfig.module-team-formations.json
├─ tsconfig.module-team-overview.json
├─ tsconfig.module-team-roster.json
└─ tsconfig.module-team-statistics.json

```
