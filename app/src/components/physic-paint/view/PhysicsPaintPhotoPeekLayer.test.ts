// ============================================================
//  quick 261227-qi8 — the hold-to-peek photo overlay layer source pins.
//
//  Node test (no DOM): the layer is a narrow leaf canvas whose draw
//  effect reads the frame's photo events, the shared decode-once cache
//  and the peek hold; display-only (D-06) — it never creates an Image.
// ============================================================

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(resolve(__dirname, './PhysicsPaintPhotoPeekLayer.tsx'), 'utf8');

describe('PhysicsPaintPhotoPeekLayer source pins (quick 261227-qi8)', () => {
  it('reads the frame placements and plans the draws while the hold is armed', () => {
    expect(source).toContain('getAquarellePhotoEventsForFrame(props.currentFrame)');
    expect(source).toContain('shouldDrawPhotoPeek(aquarellePhotoPeekHeld.value, props.isPlaying, events.length)');
    expect(source).toContain('planPhotoPeekDraws(events, props.width, props.height');
  });

  it('decodes through the shared decode-once cache — never a fresh Image', () => {
    expect(source).toContain('physicPaintStore.getReferenceSourceBytes(');
    expect(source).toContain('physicPaintStore.getDecodedImage(');
    expect(source).not.toContain('new Image(');
  });

  it('clears and redraws each placement graded at its own opacity and grade', () => {
    expect(source).toContain('ctx.clearRect(0, 0, canvas.width, canvas.height);');
    expect(source).toContain('willReadFrequently: true');
    expect(source).toContain('drawReferencePlacementGraded(ctx, op.image, op.placement, op.opacity, op.colorGrade);');
  });

  it('subscribes to the store version clocks and the hold in its own effect deps', () => {
    expect(source).toContain('aquarellePhotoPeekHeld.value, aquarelleStrokesRevision.value, physicPaintVersion.value');
  });

  it('renders the display-only peek canvas', () => {
    expect(source).toContain('<canvas ref={canvasRef} class="physics-paint-photo-peek"');
    expect(source).toContain('aria-hidden="true"');
  });
});
