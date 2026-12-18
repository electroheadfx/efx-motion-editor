import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { TRACK_BLEND_TO_CSS_MIX } from './blendModeCss';

/**
 * 261218-vgz: one shared BlendMode -> CSS mix-blend-mode map. The engine shell
 * (PhysicsPaintCanvasMount) and the reference ghost wrapper
 * (PhysicsPaintStudioView) both read it; no local duplicate declarations.
 */
describe('TRACK_BLEND_TO_CSS_MIX (261218-vgz-01)', () => {
  it('maps every BlendMode to its CSS mix-blend-mode value (add -> plus-lighter)', () => {
    expect(TRACK_BLEND_TO_CSS_MIX).toEqual({
      normal: 'normal',
      screen: 'screen',
      multiply: 'multiply',
      overlay: 'overlay',
      add: 'plus-lighter',
    });
  });

  it('is the single source: PhysicsPaintCanvasMount imports it instead of declaring it', () => {
    const mount = readFileSync(
      fileURLToPath(new URL('./engine/PhysicsPaintCanvasMount.tsx', import.meta.url)),
      'utf8',
    );
    expect(mount).toContain("import { TRACK_BLEND_TO_CSS_MIX } from '../blendModeCss';");
    expect(mount).not.toContain('const TRACK_BLEND_TO_CSS_MIX');
  });
});
