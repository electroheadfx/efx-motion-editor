import type { PhysicPaintRotoBackgroundMetadata } from '../../../types/physicPaint';
import { subscribeProjectPaperCanvas } from '../../../lib/projectPaperRaster';
import { drawRotoFrameComposite, resolveMissingRotoFrameDraw } from '../../../lib/rotoFrameDraw';

type PaperCanvasSubscriber = typeof subscribeProjectPaperCanvas;

export interface RotoPlaybackBackgroundSubscription {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  background: PhysicPaintRotoBackgroundMetadata;
  /** 261222-fhh UAT: pins the procedural fond sheet to the document paper seed. */
  paperSeed?: number | null;
  subscribePaperCanvas?: PaperCanvasSubscriber;
}

export function subscribeRotoPlaybackBackground({
  context,
  width,
  height,
  background,
  paperSeed,
  subscribePaperCanvas = subscribeProjectPaperCanvas,
}: RotoPlaybackBackgroundSubscription): () => void {
  const instruction = resolveMissingRotoFrameDraw('', 0, {
    mode: 'paper',
    metadata: background,
  });

  context.clearRect(0, 0, width, height);
  if (instruction.kind === 'transparent') return () => {};

  const seed = typeof paperSeed === 'number' && Number.isFinite(paperSeed) ? paperSeed : undefined;
  const unsubscribe = subscribePaperCanvas(instruction.paperTexture, width, height, (paperCanvas) => {
    context.clearRect(0, 0, width, height);
    drawRotoFrameComposite(context, instruction, width, height, null, paperCanvas, null);
  }, background.grainScale ?? 1, seed);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    unsubscribe();
  };
}
