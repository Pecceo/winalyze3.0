// File: src/modules/player/form/constants/ui.ts
export const colors = {
  // Palette scura con contrasti AA ove possibile
  bg: '#1E2329', // leggermente più scuro per aumentare il contrasto
  text: '#F3F4F6', // vicino a #fff ma meno abbagliante
  textSubtle: 'rgba(243,244,246,0.78)', // testo secondario con buona leggibilità
  primary: '#10B981', // verde accessibile (simile Tailwind emerald-500)
  error: '#DC2626', // rosso più scuro per contrasto
  card: '#14181D', // card più scura per staccare dal bg
  separator: 'rgba(255,255,255,0.1)', // separatore leggermente più visibile
  badgeInfo: '#1F2937', // blu/grigio scuro con testo chiaro
  badgeRed: '#B91C1C', // rosso scuro accessibile
  placeholder: '#0B0F13', // placeholder per immagini
  star: '#F59E0B', // ambra leggibile su sfondo scuro
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
};
