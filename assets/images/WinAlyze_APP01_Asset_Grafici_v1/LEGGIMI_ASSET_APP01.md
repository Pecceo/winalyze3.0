# WinAlyze - Asset grafici Auth APP-01 (v1, prima proposta)

## Scopo
Asset **di sfondo**, non schermate intere. Generati da un dettaglio originale del concept WinAlyze dark sport-tech creato in questa chat, poi composti con gradienti, glow e linee prospettiche. Il look è vicino alla direzione approvata, ma **non è una replica pixel-perfect** dello stadio del mockup originale.

## File
- `mockup_originale_APPROVATO_riferimento.png`: il riferimento di design effettivamente approvato (solo per confronto: NON utilizzare come sfondo o renderizzare come schermata).
- `sfondo_auth_stadio_v1.webp` / `.png`: sfondo base 1080x2340 per login e schermate brevi.
- `sfondo_auth_registrazione_v1.webp`: variante più discreta per il modulo lungo.
- `overlay_glow_transparente.png`: bagliori semitrasparenti (1080x2340), opzionale.
- `overlay_linee_transparente.png`: linee prospettiche semitrasparenti (1080x2340), opzionale.
- `stadio_originale_ritaglio.jpg`: origine artistica ritagliata e non ancora pronta come wallpaper.
- `palette_auth.json`: token di riferimento da confrontare con l'identità del repository.

## Utilizzo suggerito in React Native
1. Aggiungere i file `webp` a una cartella dedicata `assets/auth/` **solo dopo aver autorizzato l'implementazione**.
2. `ImageBackground`/`expo-image` full-bleed con `resizeMode="cover"` o image sizing equivalente, rispettando safe-area e scorrimento.
3. Preferire overlay *disegnati via UI* (linear gradient, SVG nativo, View), ove disponibili, anziché sovrapporre più grandi PNG in memoria.
4. NON estrarre testi, bottoni o logo dal concept: usare logo già disponibile in repository e componenti React Native reali.
5. Non implementare nuovi metodi Google/Apple login, password diversa dalla D-05, nuovi campi o logiche inventate dalle varianti di mockup generate. Fa fede **il mockup approvato** del PDF APP-01 v1.1.
6. Per una corrispondenza ancora più stretta allo stadio del mockup, utilizzare successivamente un asset originale e autorizzato ad alta risoluzione, con posizione e ritaglio ottimizzati mediante screenshot iOS/Android.

## Nota prestazioni
File trasparenti e PNG multipli a 1080x2340 possono consumare molta RAM una volta decodificati. La versione consigliata è lo sfondo WebP con glow/linee solo se realmente necessari, eventualmente riprodotti proceduralmente.

## Stato
Asset esterni al repository. Nessun file GitHub/Supabase o codice dell'app modificato. Prima proposta da approvare, distinta dal mockup storico approvato.
