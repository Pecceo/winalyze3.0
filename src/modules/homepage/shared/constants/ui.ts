// File: src/modules/homepage/shared/constants/ui.ts
// Descrizione: Token UI minimi specifici della homepage per TabBar e background.
// Responsabilità: Centralizzare colori e valori di spacing usati dai componenti shared della homepage.
// Utilizzo: Importati dai componenti in src/modules/homepage/shared.

export const HOMEPAGE_UI_TOKENS = {
  colors: {
    background: '#272C32',
    divider: 'rgba(255, 255, 255, 0.1)',
    tabTextActive: '#E0E0E0',
    tabTextInactive: 'rgba(224, 224, 224, 0.6)',
    header: {
      iconTint: '#ffffff',
      accountButtonBgOverlay: 'rgba(255, 255, 255, 0.1)',
      accountButtonBorder: 'rgba(255, 255, 255, 0.2)',
    },
  },
  icons: {
    header: {
      // Icone usate nell'Header della homepage
      account: 'https://i.ibb.co/hFZxtZgC/ICONA-ACCOUNT.png',
      logo: 'https://i.ibb.co/9m1RPg1f/TESTO-WINALYZE-SFONDO-TRASPARENTE.png',
    },
    tabs: {
      leghe: {
        active: 'https://i.ibb.co/spM6nPKX/LEGHE-ATTIVO.png',
        inactive: 'https://i.ibb.co/6cyq6pSq/LEGHE-NON-ATTIVO.png',
      },
      oggi: {
        active: 'https://i.ibb.co/s9g9PGLH/OGGI-ATTIVO.png',
        inactive: 'https://i.ibb.co/xSNBKwCF/OGGI-NON-ATTIVO.png',
      },
      prezzi: {
        active: 'https://i.ibb.co/JjSrmH1q/PREZZI-ATTIVO.png',
        inactive: 'https://i.ibb.co/5m6gnvP/PREZZI-NON-ATTIVO.png',
      },
      account: {
        active: 'https://i.ibb.co/rKShV3Vw/ACCOUNT-ATTIVO.png',
        inactive: 'https://i.ibb.co/ym3whHP1/ACCOUNT-NON-ATTIVO.png',
      },
      duello: {
        active: 'https://i.ibb.co/TMkjXsmX/DUELLO-ATTIVO.png',
        inactive: 'https://i.ibb.co/gbfvyRB0/DUELLO-INATTIVO.png',
      },
    },
  },
} as const;

export type HomepageUiTokens = typeof HOMEPAGE_UI_TOKENS;
