// File: src/modules/match/completed/formations/constants/ui.ts
// Descrizione: Design tokens locali al modulo (colori/spaziatura/radius)
// Responsabilità: Evitare magic numbers e colori inline

export const tokens = {
  colors: {
    bg: '#272C32',
    field: '#272C32',
    fieldLine: '#9CA3AF',
    textPrimary: '#E0E0E0',
    textSecondary: '#9ca3af',
    danger: '#ef4444',
    brand: '#00FF88',
    home: '#3b82f6',
    away: '#ef4444',
    muted: '#6b7280',
    overlay: 'rgba(0,0,0,0.5)',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },
  radius: {
    sm: 6,
    md: 8,
    lg: 12,
  },
} as const;
