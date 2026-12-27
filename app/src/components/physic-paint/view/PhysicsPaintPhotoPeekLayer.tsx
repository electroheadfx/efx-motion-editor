// ============================================================
//  quick 261227-qi8 — the hold-to-peek photo overlay layer.
//
//  A narrow leaf canvas (the reference ghost layer's idiom, 50-04):
//  props are concrete values, the component subscribes to the store
//  version clocks and aquarellePhotoPeekHeld in ITS OWN effect — never
//  the Studio root render body — and draws the current frame's photo
//  placements above the composite while bare H is held.
//
//  DISPLAY-ONLY (D-06): never imported by the compositor, flattened
//  cache, preview renderer or export renderer — the peek is a painting
//  aid, never the sheet, capture or export. Inert without placements
//  and during playback (shouldDrawPhotoPeek); cleared on release.
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import { physicPaintStore, physicPaintVersion } from '../../../stores/physicPaintStore';
import { drawReferencePlacementGraded } from '../roto/physicsPaintReferenceColorGrade';
import {
  aquarellePhotoPeekHeld,
  planPhotoPeekDraws,
  shouldDrawPhotoPeek,
} from './aquarellePhotoPeek';
import { aquarelleStrokesRevision, getAquarellePhotoEventsForFrame } from './aquarelleRecordState';

export interface PhysicsPaintPhotoPeekLayerProps {
  readonly currentFrame: number;
  readonly isPlaying: boolean;
  readonly width: number;
  readonly height: number;
}

export function PhysicsPaintPhotoPeekLayer(props: PhysicsPaintPhotoPeekLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    // Release clears the overlay.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const events = getAquarellePhotoEventsForFrame(props.currentFrame);
    if (!shouldDrawPhotoPeek(aquarellePhotoPeekHeld.value, props.isPlaying, events.length)) return;
    const ops = planPhotoPeekDraws(events, props.width, props.height, (sourceRef) => {
      const bytes = physicPaintStore.getReferenceSourceBytes(sourceRef);
      return bytes ? physicPaintStore.getDecodedImage(bytes) : null;
    });
    for (const op of ops) {
      drawReferencePlacementGraded(ctx, op.image, op.placement, op.opacity, op.colorGrade);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the store version
    // clocks and the peek hold are read inside the effect (narrow leaf
    // subscription, never the Studio root); a placement edit, a decode settle
    // or the hold toggle re-runs the draw.
  }, [props.currentFrame, props.isPlaying, props.width, props.height, aquarellePhotoPeekHeld.value, aquarelleStrokesRevision.value, physicPaintVersion.value]);

  return (
    <canvas ref={canvasRef} class="physics-paint-photo-peek" width={props.width} height={props.height} aria-hidden="true" />
  );
}
