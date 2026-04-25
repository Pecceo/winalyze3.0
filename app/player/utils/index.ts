import { getLocale } from '@/core/i18n';
import type { AppTheme } from '@/core/theme';

// Helper function to calculate age from date of birth
export const calculateAge = (dateOfBirth: string | null | undefined): number | null => {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

// Helper function to format date
export const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString(getLocale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

// Helper function to get shirt color based on position
export const getShirtColor = (
  positionName: string | undefined,
  theme: AppTheme,
): { color: string; textColor: string } => {
  switch (positionName) {
    case 'Goalkeeper':
      return { color: theme.colors.warning, textColor: theme.colors.black };
    case 'Defender':
      return { color: theme.colors.info, textColor: theme.colors.white };
    case 'Midfielder':
      return { color: theme.colors.success, textColor: theme.colors.black };
    case 'Attacker':
      return { color: theme.colors.danger, textColor: theme.colors.white };
    default:
      return { color: theme.colors.surfaceElevated, textColor: theme.colors.textPrimary };
  }
};

const normalizeLocale = () => {
  const locale = getLocale();
  if (
    locale === 'it' ||
    locale === 'en' ||
    locale === 'de' ||
    locale === 'fr' ||
    locale === 'es' ||
    locale === 'pt'
  ) {
    return locale;
  }
  return 'en';
};

type PositionTranslation = Record<'it' | 'en' | 'de' | 'fr' | 'es' | 'pt', string>;

const GOALKEEPER_TRANSLATION: PositionTranslation = {
  it: 'Portiere',
  en: 'Goalkeeper',
  de: 'Torwart',
  fr: 'Gardien',
  es: 'Portero',
  pt: 'Goleiro',
};

const DEFENDER_TRANSLATION: PositionTranslation = {
  it: 'Difensore',
  en: 'Defender',
  de: 'Verteidiger',
  fr: 'Défenseur',
  es: 'Defensa',
  pt: 'Defensor',
};

const MIDFIELDER_TRANSLATION: PositionTranslation = {
  it: 'Centrocampista',
  en: 'Midfielder',
  de: 'Mittelfeldspieler',
  fr: 'Milieu',
  es: 'Centrocampista',
  pt: 'Meio-campista',
};

const ATTACKER_TRANSLATION: PositionTranslation = {
  it: 'Attaccante',
  en: 'Attacker',
  de: 'Angreifer',
  fr: 'Attaquant',
  es: 'Delantero',
  pt: 'Atacante',
};

const POSITION_TRANSLATIONS: Record<string, PositionTranslation> = {
  Goalkeeper: GOALKEEPER_TRANSLATION,
  Defender: DEFENDER_TRANSLATION,
  Midfielder: MIDFIELDER_TRANSLATION,
  Attacker: ATTACKER_TRANSLATION,
};

const DETAILED_POSITION_TRANSLATIONS: Record<string, PositionTranslation> = {
  Goalkeeper: GOALKEEPER_TRANSLATION,
  Defender: DEFENDER_TRANSLATION,
  Midfielder: MIDFIELDER_TRANSLATION,
  Attacker: ATTACKER_TRANSLATION,
  'Left Back': {
    it: 'Terzino Sinistro',
    en: 'Left Back',
    de: 'Linksverteidiger',
    fr: 'Arrière gauche',
    es: 'Lateral izquierdo',
    pt: 'Lateral esquerdo',
  },
  'Centre Back': {
    it: 'Difensore Centrale',
    en: 'Centre Back',
    de: 'Innenverteidiger',
    fr: 'Défenseur central',
    es: 'Defensa central',
    pt: 'Zagueiro',
  },
  'Right Back': {
    it: 'Terzino Destro',
    en: 'Right Back',
    de: 'Rechtsverteidiger',
    fr: 'Arrière droit',
    es: 'Lateral derecho',
    pt: 'Lateral direito',
  },
  'Defensive Midfield': {
    it: 'Mediano',
    en: 'Defensive Midfield',
    de: 'Defensives Mittelfeld',
    fr: 'Milieu défensif',
    es: 'Mediocentro defensivo',
    pt: 'Volante',
  },
  'Central Midfielder': {
    it: 'Centrocampista Centrale',
    en: 'Central Midfielder',
    de: 'Zentrales Mittelfeld',
    fr: 'Milieu central',
    es: 'Centrocampista central',
    pt: 'Meio-campista central',
  },
  'Central Midfield': {
    it: 'Centrocampista Centrale',
    en: 'Central Midfield',
    de: 'Zentrales Mittelfeld',
    fr: 'Milieu central',
    es: 'Centrocampista central',
    pt: 'Meio-campista central',
  },
  'Attacking Midfield': {
    it: 'Trequartista',
    en: 'Attacking Midfield',
    de: 'Offensives Mittelfeld',
    fr: 'Milieu offensif',
    es: 'Mediapunta',
    pt: 'Meia ofensivo',
  },
  'Centre Forward': {
    it: 'Punta',
    en: 'Centre Forward',
    de: 'Mittelstürmer',
    fr: 'Avant-centre',
    es: 'Delantero centro',
    pt: 'Centroavante',
  },
  'Left Wing': {
    it: 'Ala Sinistra',
    en: 'Left Wing',
    de: 'Linker Flügel',
    fr: 'Ailier gauche',
    es: 'Extremo izquierdo',
    pt: 'Ponta esquerda',
  },
  'Right Wing': {
    it: 'Ala Destra',
    en: 'Right Wing',
    de: 'Rechter Flügel',
    fr: 'Ailier droit',
    es: 'Extremo derecho',
    pt: 'Ponta direita',
  },
  'Left Midfield': {
    it: 'Esterno Sinistro',
    en: 'Left Midfield',
    de: 'Linkes Mittelfeld',
    fr: 'Milieu gauche',
    es: 'Carrilero izquierdo',
    pt: 'Meio-campo esquerdo',
  },
  'Right Midfield': {
    it: 'Esterno Destro',
    en: 'Right Midfield',
    de: 'Rechtes Mittelfeld',
    fr: 'Milieu droit',
    es: 'Carrilero derecho',
    pt: 'Meio-campo direito',
  },
  'Secondary Striker': {
    it: 'Seconda Punta',
    en: 'Secondary Striker',
    de: 'Hängende Spitze',
    fr: 'Deuxième attaquant',
    es: 'Segundo delantero',
    pt: 'Segundo atacante',
  },
  Coach: {
    it: 'Allenatore',
    en: 'Coach',
    de: 'Trainer',
    fr: 'Entraîneur',
    es: 'Entrenador',
    pt: 'Treinador',
  },
  'Assistant Coach': {
    it: 'Vice Allenatore',
    en: 'Assistant Coach',
    de: 'Co-Trainer',
    fr: 'Adjoint',
    es: 'Segundo entrenador',
    pt: 'Auxiliar tecnico',
  },
  'Goalkeeping Coach': {
    it: 'Allenatore dei Portieri',
    en: 'Goalkeeping Coach',
    de: 'Torwarttrainer',
    fr: 'Entraîneur des gardiens',
    es: 'Entrenador de porteros',
    pt: 'Treinador de goleiros',
  },
  'Caretaker Manager': {
    it: 'Allenatore ad interim',
    en: 'Caretaker Manager',
    de: 'Interimstrainer',
    fr: 'Entraîneur intérimaire',
    es: 'Entrenador interino',
    pt: 'Treinador interino',
  },
};

// Helper function to translate position names using current app locale
export const translatePosition = (positionName: string | undefined): string => {
  if (!positionName) return 'N/A';
  const locale = normalizeLocale();
  return POSITION_TRANSLATIONS[positionName]?.[locale] ?? positionName;
};

// Helper function to translate detailed position names using current app locale
export const translateDetailedPosition = (detailedPositionName: string | undefined): string => {
  if (!detailedPositionName) return '';
  const locale = normalizeLocale();
  return DETAILED_POSITION_TRANSLATIONS[detailedPositionName]?.[locale] ?? detailedPositionName;
};

// Dummy default export to prevent Expo Router from treating this as a route
export default function PlayerUtils() {
  return null;
}
