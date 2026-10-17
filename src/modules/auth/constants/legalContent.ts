import { AUTH_LEGAL_DOCUMENTS } from './legal';

type LegalInlinePart = {
  text: string;
  href?: string;
};

type LegalParagraphBlock = {
  type: 'paragraph';
  parts: LegalInlinePart[];
};

type LegalListBlock = {
  type: 'list';
  items: LegalInlinePart[][];
};

type LegalBlock = LegalParagraphBlock | LegalListBlock;

type LegalSection = {
  heading: string;
  blocks: LegalBlock[];
};

export type LegalDocumentContent = {
  eyebrow: string;
  title: string;
  description: string;
  sourceUrl: string;
  sections: LegalSection[];
};

export const AUTH_LEGAL_CONTENT = {
  terms: {
    eyebrow: 'Termini e Condizioni',
    title: 'Condizioni di utilizzo di WinAlyze',
    description:
      'Questa pagina descrive le condizioni generali di utilizzo del sito e del progetto WinAlyze.',
    sourceUrl: AUTH_LEGAL_DOCUMENTS.terms.url,
    sections: [
      {
        heading: '1. Oggetto del servizio',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'WinAlyze è un progetto informativo e analitico dedicato al calcio. Il sito e l’app permettono di consultare dati, statistiche, confronti, insight e altre informazioni utili alla lettura di una partita, di una lega, di una squadra o di un giocatore.',
              },
            ],
          },
        ],
      },
      {
        heading: '2. Natura del servizio',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'WinAlyze non è un bookmaker, non accetta giocate, non gestisce scommesse e non promette risultati o vincite.',
              },
            ],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'Dove disponibile, può mostrare quote in modo esclusivamente informativo e comparativo.',
              },
            ],
          },
        ],
      },
      {
        heading: '3. Uso consentito',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'L’utente può utilizzare WinAlyze per finalità informative, personali e di consultazione.',
              },
            ],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'È vietato usare il servizio per finalità illecite, abusive o in violazione della normativa applicabile.',
              },
            ],
          },
        ],
      },
      {
        heading: '4. Accuratezza delle informazioni',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'WinAlyze mira a offrire contenuti utili e ordinati, ma non garantisce che ogni informazione sia sempre completa, aggiornata o priva di errori.',
              },
            ],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'L’utente resta responsabile delle proprie decisioni e dell’uso che fa delle informazioni consultate.',
              },
            ],
          },
        ],
      },
      {
        heading: '5. Account',
        blocks: [
          {
            type: 'paragraph',
            parts: [{ text: 'Per accedere ad alcune funzioni può essere richiesto un account.' }],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'L’utente è responsabile della correttezza dei dati forniti e della riservatezza delle proprie credenziali.',
              },
            ],
          },
        ],
      },
      {
        heading: '6. Disponibilità del servizio',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'Il servizio può essere aggiornato, modificato, limitato o interrotto, in tutto o in parte, per esigenze tecniche, evolutive o organizzative.',
              },
            ],
          },
        ],
      },
      {
        heading: '7. Proprietà intellettuale',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'Marchio, struttura del sito, testi originali, layout e materiali sviluppati per WinAlyze restano riservati, salvo ove diversamente indicato.',
              },
            ],
          },
        ],
      },
      {
        heading: '8. Evoluzione del prodotto',
        blocks: [
          {
            type: 'paragraph',
            parts: [{ text: 'Attualmente WinAlyze è disponibile in una fase iniziale gratuita.' }],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'In futuro alcune funzioni potranno cambiare, essere estese o diventare parte di servizi premium.',
              },
            ],
          },
        ],
      },
      {
        heading: '9. Contatti',
        blocks: [
          {
            type: 'paragraph',
            parts: [{ text: 'Per informazioni generali o richieste sul progetto:' }],
          },
          {
            type: 'list',
            items: [
              [{ text: 'info@winalyze.it', href: 'mailto:info@winalyze.it' }],
              [{ text: 'support@winalyze.it', href: 'mailto:support@winalyze.it' }],
              [{ text: 'privacy@winalyze.it', href: 'mailto:privacy@winalyze.it' }],
            ],
          },
        ],
      },
    ],
  },
  privacy: {
    eyebrow: 'Privacy Policy',
    title: 'Informativa privacy di WinAlyze',
    description:
      'Questa informativa descrive come WinAlyze tratta i dati personali degli utenti che utilizzano il sito, i canali di contatto e l’app collegata.',
    sourceUrl: AUTH_LEGAL_DOCUMENTS.privacy.url,
    sections: [
      {
        heading: '1. Titolare del trattamento',
        blocks: [
          {
            type: 'paragraph',
            parts: [{ text: 'Il titolare del trattamento è Riccardo Pezzei.' }],
          },
          { type: 'paragraph', parts: [{ text: 'Contatti:' }] },
          {
            type: 'list',
            items: [
              [{ text: 'privacy@winalyze.it', href: 'mailto:privacy@winalyze.it' }],
              [{ text: 'support@winalyze.it', href: 'mailto:support@winalyze.it' }],
              [{ text: 'info@winalyze.it', href: 'mailto:info@winalyze.it' }],
            ],
          },
        ],
      },
      {
        heading: '2. Dati trattati',
        blocks: [
          { type: 'paragraph', parts: [{ text: 'WinAlyze può trattare:' }] },
          {
            type: 'list',
            items: [
              [{ text: 'dati di navigazione tecnica del sito;' }],
              [{ text: 'dati inviati volontariamente tramite email o contatti;' }],
              [
                {
                  text: 'dati account necessari al funzionamento dell’app, come UID, username o display name, email, data di nascita, Paese o nazionalità indicata, provider di autenticazione, data di creazione account e ultimo accesso;',
                },
              ],
              [
                {
                  text: 'preferenze utente legate al funzionamento del prodotto, come lingua preferita o campionati preferiti;',
                },
              ],
              [{ text: 'eventuali dati di supporto, privacy o cancellazione account.' }],
              [
                {
                  text: 'dati diagnostici tecnici trasmessi a Sentry in caso di errori o arresti anomali, come messaggi e tracce di errore, versione dell’app, sistema operativo, modello e stato tecnico del dispositivo;',
                },
              ],
            ],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'Attualmente WinAlyze non richiede il numero di telefono nell’app, non usa notifiche push e non utilizza sistemi di antifrode basati su identificativi del dispositivo. Se queste funzionalità verranno introdotte in futuro, la presente informativa sarà aggiornata.',
              },
            ],
          },
        ],
      },
      {
        heading: '3. Finalità del trattamento',
        blocks: [
          { type: 'paragraph', parts: [{ text: 'I dati possono essere trattati per:' }] },
          {
            type: 'list',
            items: [
              [{ text: 'fornire accesso e funzionamento del servizio;' }],
              [{ text: 'salvare preferenze e impostazioni;' }],
              [{ text: 'rispondere a richieste di supporto, privacy o contatto;' }],
              [{ text: 'garantire sicurezza, funzionamento tecnico e continuità del servizio;' }],
              [
                {
                  text: 'analizzare e migliorare prestazioni, stabilità ed esperienza d’uso, ove e quando siano attivati strumenti dedicati.',
                },
              ],
            ],
          },
        ],
      },
      {
        heading: '4. Base giuridica',
        blocks: [
          {
            type: 'paragraph',
            parts: [{ text: 'Il trattamento si fonda, a seconda dei casi, su:' }],
          },
          {
            type: 'list',
            items: [
              [{ text: 'esecuzione del servizio richiesto dall’utente;' }],
              [{ text: 'adempimento di obblighi di legge;' }],
              [
                {
                  text: 'legittimo interesse del titolare alla sicurezza, alla corretta gestione e al miglioramento del servizio;',
                },
              ],
              [
                {
                  text: 'eventuale consenso, ove richiesto per future funzionalità specifiche.',
                },
              ],
            ],
          },
        ],
      },
      {
        heading: '5. Fornitori e strumenti',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'Per l’erogazione del servizio, WinAlyze può avvalersi di fornitori terzi, tra cui:',
              },
            ],
          },
          {
            type: 'list',
            items: [
              [{ text: 'Supabase, per autenticazione, database e infrastruttura applicativa;' }],
              [{ text: 'Sentry, per monitoraggio degli errori e della stabilità tecnica;' }],
              [
                {
                  text: 'IONOS, o altro provider scelto, per dominio, email e hosting delle pagine informative.',
                },
              ],
            ],
          },
        ],
      },
      {
        heading: '6. Conservazione',
        blocks: [
          {
            type: 'paragraph',
            parts: [{ text: 'I dati vengono conservati secondo i seguenti criteri:' }],
          },
          {
            type: 'list',
            items: [
              [{ text: 'dati account e preferenze: finché l’account resta attivo;' }],
              [
                {
                  text: 'dati supporto/privacy: fino a 24 mesi, salvo esigenze ulteriori di tutela;',
                },
              ],
              [
                {
                  text: 'dati di crash reporting e diagnostica tecnica: fino a 12 mesi;',
                },
              ],
              [
                {
                  text: 'dati soggetti a obblighi di legge: per il tempo richiesto dalla normativa applicabile.',
                },
              ],
            ],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'In caso di richiesta di cancellazione account, i dati saranno eliminati o anonimizzati entro il tempo tecnico necessario a completare l’operazione, salvo i casi in cui la conservazione sia richiesta dalla legge.',
              },
            ],
          },
        ],
      },
      {
        heading: '7. Diritti dell’utente',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'L’utente può richiedere accesso, rettifica, cancellazione, limitazione del trattamento e gli altri diritti previsti dalla normativa applicabile, scrivendo a ',
              },
              { text: 'privacy@winalyze.it', href: 'mailto:privacy@winalyze.it' },
              { text: '.' },
            ],
          },
        ],
      },
      {
        heading: '8. Cancellazione account',
        blocks: [
          {
            type: 'paragraph',
            parts: [{ text: 'La richiesta di cancellazione account può essere effettuata:' }],
          },
          {
            type: 'list',
            items: [
              [{ text: 'dall’app, tramite la funzione dedicata quando disponibile;' }],
              [
                { text: 'tramite la pagina pubblica ' },
                {
                  text: 'https://winalyze.it/delete-account',
                  href: 'https://winalyze.it/delete-account',
                },
                { text: ';' },
              ],
              [
                { text: 'scrivendo a ' },
                { text: 'privacy@winalyze.it', href: 'mailto:privacy@winalyze.it' },
                { text: '.' },
              ],
            ],
          },
        ],
      },
      {
        heading: '9. Aggiornamenti',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'La presente informativa può essere aggiornata nel tempo. La versione più recente sarà sempre disponibile su questa pagina.',
              },
            ],
          },
        ],
      },
    ],
  },
  responsibleGaming: {
    eyebrow: 'Gioco Responsabile',
    title: 'Informazioni da usare con consapevolezza',
    description:
      'WinAlyze è uno strumento informativo e analitico. Non è un operatore di gioco e non sostituisce il giudizio personale.',
    sourceUrl: AUTH_LEGAL_DOCUMENTS.responsibleGaming.url,
    sections: [
      {
        heading: '1. Ruolo del prodotto',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'WinAlyze organizza dati, statistiche, confronti e insight. Non accetta giocate, non opera come bookmaker e non promette risultati.',
              },
            ],
          },
        ],
      },
      {
        heading: '2. Uso consapevole',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              {
                text: 'Se utilizzi informazioni sportive anche in contesti legati al betting, è importante mantenere pieno controllo delle tue decisioni.',
              },
            ],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'Le informazioni presenti su WinAlyze non devono essere interpretate come garanzia di esito o promessa di rendimento.',
              },
            ],
          },
        ],
      },
      {
        heading: '3. Principi essenziali',
        blocks: [
          {
            type: 'list',
            items: [
              [{ text: 'non inseguire le perdite;' }],
              [{ text: 'non usare dati o insight come scorciatoia automatica per decidere;' }],
              [
                {
                  text: 'interrompi l’attività se percepisci pressione, urgenza o perdita di lucidità;',
                },
              ],
              [
                {
                  text: 'se senti che il rapporto con il gioco sta diventando problematico, cerca supporto qualificato.',
                },
              ],
            ],
          },
        ],
      },
      {
        heading: '4. Supporto',
        blocks: [
          {
            type: 'paragraph',
            parts: [
              { text: 'Per domande sul prodotto puoi scrivere ai contatti ufficiali WinAlyze.' },
            ],
          },
          {
            type: 'paragraph',
            parts: [
              {
                text: 'Per esigenze personali o sanitarie legate al gioco, è opportuno rivolgersi a servizi pubblici o professionisti specializzati.',
              },
            ],
          },
        ],
      },
    ],
  },
} as const satisfies Record<string, LegalDocumentContent>;
