// ============================================================
//  WatercolorBrushThumb — the shared response preview.
//
//  The seven Medium (acrylic) factory responses render the artist's
//  cropped swatch (`brushResponseThumbAssets`); every other response
//  and every catalog tip keeps the procedural canvas thumb
//  (`watercolorStrokeThumb`). Extracted from WatercolorBrushLibrary so
//  the Brush tab's user-response rows can render the default Round
//  preview without importing the library back (no cycle).
// ============================================================

import { brushResponseThumbImage } from './brushResponseThumbAssets';
import {
  STROKE_THUMB_HEIGHT,
  STROKE_THUMB_WIDTH,
  blitStrokeThumb,
  getStrokeThumb,
} from './watercolorStrokeThumb';

/**
 * The response preview. `presetId` is the RESPONSE id — a bundled
 * image asset when the artist supplied one, else the procedural
 * stroke canvas. Paint-once cache fill for the canvas path.
 */
export function WatercolorBrushThumb(props: {
  presetId: string;
  class?: string;
  testId?: string;
}) {
  const imageSrc = brushResponseThumbImage(props.presetId);
  if (imageSrc !== null) {
    return (
      <img
        class={props.class ?? 'watercolor-brush-thumb'}
        data-testid={props.testId}
        src={imageSrc}
        alt=""
        draggable={false}
      />
    );
  }
  getStrokeThumb(props.presetId);
  return (
    <canvas
      class={props.class ?? 'watercolor-brush-thumb'}
      data-testid={props.testId}
      width={STROKE_THUMB_WIDTH}
      height={STROKE_THUMB_HEIGHT}
      ref={(el: HTMLCanvasElement | null) => {
        if (el) blitStrokeThumb(el, props.presetId);
      }}
    />
  );
}
