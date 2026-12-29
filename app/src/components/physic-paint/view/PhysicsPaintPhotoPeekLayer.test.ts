// ============================================================
//  quick 261227-qi8 / 261228-jgk — the hold-to-peek photo overlay
//  layer source pins.
//
//  Node test (no DOM): the layer is a narrow leaf canvas whose draw
//  effect reads the reference-first photo source, the shared decode-once
//  cache and the peek hold; display-only (D-06) — it never creates an
//  Image.
// ============================================================

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(resolve(__dirname, './PhysicsPaintPhotoPeekLayer.tsx'), 'utf8');

describe('PhysicsPaintPhotoPeekLayer source pins (quick 261227-qi8, 261228-jgk)', () => {
  it('resolves the reference first and falls back to the recorded placements cumulatively', () => {
    // quick 261228-jgk: the peek shows the same photo source the reveal print
    // uses — the document photo reference first, the recorded placements
    // cumulatively otherwise; never the old frame-anchored selector.
    expect(source).toContain('resolvePhotoReferencePlacementAt(props.layerId, props.currentFrame, props.projectWidth)');
    expect(source).toContain('reference ? [reference] : getRecordedAquarellePhotoEvents()');
    expect(source).not.toContain('getAquarellePhotoEventsForFrame');
    expect(source).toContain('shouldDrawPhotoPeek(aquarellePhotoPeekHeld.value, props.isPlaying, events.length)');
    expect(source).toContain('planPhotoPeekDraws(events, props.width, props.height');
  });

  it('declares the layerId and projectWidth props', () => {
    expect(source).toContain('layerId: string | null');
    expect(source).toContain('projectWidth: number');
  });

  it('decodes through the shared decode-once cache — never a fresh Image', () => {
    expect(source).toContain('physicPaintStore.getReferenceSourceBytes(');
    expect(source).toContain('physicPaintStore.getDecodedImage(');
    expect(source).not.toContain('new Image(');
  });

  it('clears and redraws each placement at full opacity graded with its own grade', () => {
    expect(source).toContain('ctx.clearRect(0, 0, canvas.width, canvas.height);');
    expect(source).toContain('willReadFrequently: true');
    expect(source).toContain('drawReferencePlacementGraded(ctx, op.image, op.placement, op.opacity, op.colorGrade);');
  });

  it('subscribes to the store version clocks and the hold in its own effect deps', () => {
    expect(source).toContain('aquarellePhotoPeekHeld.value, aquarelleStrokesRevision.value, efxPaintVersion.value, physicPaintVersion.value');
    expect(source).toContain('props.layerId, props.projectWidth');
  });

  it('renders the display-only peek canvas', () => {
    expect(source).toContain('<canvas ref={canvasRef} class="physics-paint-photo-peek"');
    expect(source).toContain('aria-hidden="true"');
  });
});
