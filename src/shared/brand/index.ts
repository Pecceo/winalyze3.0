// src/shared/brand/index.ts
// Descrizione: API pubblica del marchio WinAlyze.

export {
  ARROW_POINTS,
  AREA_PATH,
  ARROW_TIP,
  BRAND_COLORS,
  MARK_VIEWBOX,
  W_POINTS,
  W_STROKE_LENGTH,
  areaClipWidth,
  arrowScale,
  clamp01,
  pulseOpacity,
  pulseRadius,
  wDashoffset,
} from './markGeometry';
export { WinalyzeMark, type WinalyzeMarkProps } from './WinalyzeMark';
export { WinalyzeWordmark, type WinalyzeWordmarkProps } from './WinalyzeWordmark';
export { AnimatedWinalyzeMark, type AnimatedWinalyzeMarkProps } from './AnimatedWinalyzeMark';
