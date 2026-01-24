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
  return date.toLocaleDateString('it-IT', {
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

// Helper function to translate position names to Italian
export const translatePosition = (positionName: string | undefined): string => {
  switch (positionName) {
    case 'Goalkeeper':
      return 'Portiere';
    case 'Defender':
      return 'Difensore';
    case 'Midfielder':
      return 'Centrocampista';
    case 'Attacker':
      return 'Attaccante';
    default:
      return positionName || 'N/A';
  }
};

// Helper function to translate detailed position names to Italian
export const translateDetailedPosition = (detailedPositionName: string | undefined): string => {
  switch (detailedPositionName) {
    case 'Goalkeeper':
      return 'Portiere';
    case 'Left Back':
      return 'Terzino Sinistro';
    case 'Centre Back':
      return 'Difensore Centrale';
    case 'Right Back':
      return 'Terzino Destro';
    case 'Defensive Midfield':
      return 'Mediano';
    case 'Central Midfielder':
      return 'Centrocampista Centrale';
    case 'Attacking Midfield':
      return 'Trequartista';
    case 'Centre Forward':
      return 'Punta';
    case 'Left Wing':
      return 'Ala Sinistra';
    case 'Right Wing':
      return 'Ala Destra';
    case 'Left Midfield':
      return 'Esterno Sinistro';
    case 'Right Midfield':
      return 'Esterno Destro';
    case 'Secondary Striker':
      return 'Seconda Punta';
    default:
      return detailedPositionName || '';
  }
};

// Dummy default export to prevent Expo Router from treating this as a route
export default function PlayerUtils() {
  return null;
}
