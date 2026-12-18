import type { CSSProperties } from 'preact';
import type { BlendMode } from '../../efx-paint/document/efxPaintDocument';

/**
 * 48-06 (N2/N3): the one BlendMode → CSS mix-blend-mode map, shared by the
 * engine shell and the reference ghost wrapper. 'add' maps to the CSS additive
 * 'plus-lighter' (the canvas 'lighter' equivalent). 261218-vgz: extracted from
 * PhysicsPaintCanvasMount so the Studio reference ghost preview reads the same
 * mapping.
 */
export const TRACK_BLEND_TO_CSS_MIX: Record<BlendMode, CSSProperties['mixBlendMode']> = {
  normal: 'normal',
  screen: 'screen',
  multiply: 'multiply',
  overlay: 'overlay',
  add: 'plus-lighter',
};
