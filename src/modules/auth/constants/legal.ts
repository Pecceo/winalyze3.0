export const AUTH_LEGAL_DOCUMENTS = {
  privacy: {
    route: '/auth/legal/privacy',
    title: 'Privacy Policy',
    url: 'https://winalyze.it/privacy/',
  },
  terms: {
    route: '/auth/legal/terms',
    title: 'Termini e Condizioni',
    url: 'https://winalyze.it/terms/',
  },
  responsibleGaming: {
    route: '/auth/legal/gioco-responsabile',
    title: 'Gioco Responsabile',
    url: 'https://winalyze.it/gioco-responsabile/',
  },
} as const;

export type AuthLegalDocumentKey = keyof typeof AUTH_LEGAL_DOCUMENTS;

export type SignupLegalConsentPayload = {
  legal_consent: {
    accepted_at: string;
    source: 'register';
    documents: {
      privacy: {
        route: string;
        url: string;
      };
      terms: {
        route: string;
        url: string;
      };
    };
  };
};

export function buildSignupLegalConsentPayload(acceptedAt: string): SignupLegalConsentPayload {
  return {
    legal_consent: {
      accepted_at: acceptedAt,
      source: 'register',
      documents: {
        privacy: {
          route: AUTH_LEGAL_DOCUMENTS.privacy.route,
          url: AUTH_LEGAL_DOCUMENTS.privacy.url,
        },
        terms: {
          route: AUTH_LEGAL_DOCUMENTS.terms.route,
          url: AUTH_LEGAL_DOCUMENTS.terms.url,
        },
      },
    },
  };
}
