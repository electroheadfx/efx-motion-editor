// ============================================================
//  WatercolorTextureStrip — the TEXTURE axis of the brush surface
//  (quick-261115-oh9).
//
//  A texture is a SETTING of the active brush RESPONSE: it replaces
//  the footprint (tip) and nothing else — never a response scalar,
//  never the multipliers, never the tool. This row is the one pick
//  surface for that axis, shared by the brush library (full) and the
//  top-bar popover (compact).
//
//  Order: Default (no texture — the response's own procedural tip),
//  then the 25 bundled tips, then the machine library's rows in
//  catalog order. The row is split into two labelled sections: "Built-in"
//  (the Default chip + the bundled tips) and "Your tips" (the machine
//  library's imports, omitted while that library is empty).
//  quick 261127-uxj: the bundled tips are APP ASSETS
//  (`wc/default-*`, loaded at boot from `app/src/assets/brush-tips/`);
//  the machine library stays the only source of USER textures and the
//  only delete/rotation authority. quick 261116-inu: import is the
//  ONLY way to obtain a user texture; there are no compile-time
//  built-ins and nothing is project-scoped. A picked texture is a
//  bundled asset or a library row, never an "import".
//
//  Every chip paints the engine's real grayscale mask
//  (watercolorMaskChip → strokeTipData): live, bake and chip resolve
//  the same bytes, so a chip can never show a footprint the engine
//  would not stamp. The Default chip follows the selected response
//  because the chip cache key carries that response id, and the
//  inline ref identity is fresh on every render. A chip also previews
//  its library row's rotation (integer DEGREES; 0 for Default) — the
//  one hop that makes the Textures rotation stepper visible here.
//
//  A pick writes aquarelleSelectedTextureId ONLY, through its
//  compare-then-write setter. The response selection and the
//  multiplier bag stay untouched; never a signal write in the render
//  body; no useState/useEffect (the write happens in the click
//  handler). An optional onPick callback fires after the write —
//  the top-bar popover uses it to dismiss on pick; the floating
//  libraries pass nothing and stay open.
// ============================================================

import {
  baseIdForCloneId,
  listRegisteredMaskIds,
  resolveMask,
  type AquarelleTip,
} from '@efxlab/efx-watercolor';
import {
  brushCatalogGeneration,
  customBrushTips,
  libraryRows,
  unavailableTipIds,
} from '../../../stores/aquarelleBrushCatalog';
import { builtinBrushTips } from '../../../stores/builtinBrushTips';
import {
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  setAquarelleSelectedTextureId,
} from './aquarelleRecordState';
import { blitMaskChip } from './watercolorMaskChip';

export interface TextureEntry {
  /** null is the Default chip: no texture, the response's own tip. */
  readonly id: string | null;
  readonly name: string;
  readonly unavailable: boolean;
}

/**
 * THE ordering law (exported so the tests pin it): Default first, then the 25
 * bundled app assets in manifest order, then the machine library's rows in
 * catalog order. A library row can be unavailable (its stored file is missing
 * or undecodable on this machine); the Default chip never is, and a bundled
 * tip is simply absent when its asset failed to load.
 */
export function textureEntries(
  bundled: readonly AquarelleTip[],
  imports: readonly AquarelleTip[],
  unavailableIds: ReadonlySet<string>,
): TextureEntry[] {
  const toEntry = (tip: AquarelleTip): TextureEntry => ({
    id: tip.id,
    name: tip.name,
    unavailable: unavailableIds.has(tip.id),
  });
  return [
    { id: null, name: 'Default', unavailable: false },
    ...bundled.map(toEntry),
    ...imports.map(toEntry),
  ];
}

/** One labelled group of the strip: the app's own tips, then the user's. */
export interface TextureSection {
  readonly key: 'app' | 'user';
  readonly label: string;
  readonly entries: readonly TextureEntry[];
}

/**
 * The strip's two labelled sections: "Built-in" (the Default chip plus the 22
 * bundled assets) and "Your tips" (the machine library's imports). The user
 * section is omitted while the library is empty, so a fresh install shows only
 * the built-in group instead of an empty heading.
 */
export function textureSections(
  bundled: readonly AquarelleTip[],
  imports: readonly AquarelleTip[],
  unavailableIds: ReadonlySet<string>,
): TextureSection[] {
  const entries = textureEntries(bundled, imports, unavailableIds);
  const appCount = bundled.length + 1;
  const sections: TextureSection[] = [
    { key: 'app', label: 'Built-in', entries: entries.slice(0, appCount) },
  ];
  if (imports.length > 0) {
    sections.push({ key: 'user', label: 'Your tips', entries: entries.slice(appCount) });
  }
  return sections;
}

/**
 * One chip: a 44px mask canvas (the mask's own bitmap scaled by CSS) plus the
 * name, which the compact popover variant hides.
 */
function TextureChip(props: {
  entry: TextureEntry;
  responseId: string;
  /** The row's integer-degree rotation; 0 for the Default chip. */
  textureRotation: number;
  /** Registered `${id}#vN` clones of this base (quick 261212-p1x); 0 = none. */
  cloneCount: number;
  selected: boolean;
  compact: boolean;
  onPick?: () => void;
}) {
  const textureId = props.entry.id;
  return (
    <button
      type="button"
      class="watercolor-texture-chip"
      data-testid={`watercolor-texture-chip-${textureId ?? 'default'}`}
      data-texture-id={textureId ?? ''}
      data-selected={props.selected ? 'true' : 'false'}
      data-unavailable={props.entry.unavailable ? 'true' : 'false'}
      aria-pressed={props.selected}
      aria-disabled={props.entry.unavailable}
      disabled={props.entry.unavailable}
      title={props.entry.name}
      onClick={() => {
        // The early return keeps the law true even when a caller invokes the
        // handler directly (the DOM `disabled` attribute covers the pointer).
        if (props.entry.unavailable) return;
        setAquarelleSelectedTextureId(textureId);
        props.onPick?.();
      }}
      style={
        props.entry.unavailable ? { opacity: 0.45, cursor: 'not-allowed' } : undefined
      }
    >
      <canvas
        class="watercolor-texture-chip-canvas"
        width={44}
        height={44}
        ref={(el: HTMLCanvasElement | null) => {
          if (el) blitMaskChip(el, props.responseId, textureId, props.textureRotation);
        }}
      />
      <span
        class="watercolor-texture-chip-name"
        style={props.compact ? { display: 'none' } : undefined}
      >
        {props.entry.name}
      </span>
      {props.cloneCount > 0 ? (
        // quick 261212-p1x (D-04): the passive variation indicator. A display,
        // never a control — no onClick, no selection write; each stroke picks
        // its own clone at pointerdown. 2026-12-14 (artist's ruling): the
        // badge is a plain orange dot — no number; the count lives in the
        // title alone.
        <span
          class="watercolor-texture-chip-clones"
          data-clone-count={props.cloneCount}
          title={`${props.cloneCount} variations`}
        />
      ) : null}
    </button>
  );
}

export function WatercolorTextureStrip(props: { compact?: boolean; onPick?: () => void }) {
  // Narrow signal reads (efx-preact-reactivity rule 5): one read per signal
  // per render, no signal write in this body.
  const bundled = builtinBrushTips.value;
  const imports = customBrushTips.value;
  const unavailableIds = unavailableTipIds.value;
  // quick 261116-inu / Task 10: one read of the rows this render, so each chip
  // can preview its own integer-degree rotation without a per-chip signal read.
  const rotationById = new Map(
    libraryRows.value.map((row) => [row.tip.id, row.textureRotation] as const),
  );
  // quick 261212-p1x: the passive dices count per base — derived once per
  // render by walking the mask registry (every registry replacement bumps
  // `brushCatalogGeneration`, read below, so this re-renders).
  const cloneCountById = new Map<string, number>();
  for (const id of listRegisteredMaskIds()) {
    const baseId = baseIdForCloneId(id);
    if (baseId === null) continue;
    cloneCountById.set(baseId, (cloneCountById.get(baseId) ?? 0) + 1);
  }
  const responseId = aquarelleSelectedTipId.value ?? 'round';
  const pinnedTextureId = aquarelleSelectedTextureId.value;
  // IN-03: show what the BINDING law would stamp, not the raw pick. A texture
  // the registry lost resolves to the response's own tip at the seam — the row
  // must agree, or no chip looks selected while the engine paints Default.
  const selectedTextureId = pinnedTextureId !== null && resolveMask(pinnedTextureId) !== null
    ? pinnedTextureId
    : null;
  // Catalog changes (project open / close, import arrival) must re-render and
  // re-measure the row, so the generation is read — and exposed as data.
  const catalogGeneration = brushCatalogGeneration.value;
  const compact = props.compact === true;
  const sections = textureSections(bundled, imports, unavailableIds);
  return (
    <div
      class="watercolor-texture-strip"
      data-testid="watercolor-texture-strip"
      data-compact={compact ? 'true' : 'false'}
      data-catalog-generation={catalogGeneration}
    >
      {sections.map((section) => (
        <div
          key={section.key}
          class="watercolor-texture-section"
          data-testid={`watercolor-texture-section-${section.key}`}
        >
          <span class="watercolor-texture-section-label">{section.label}</span>
          <div class="watercolor-texture-section-chips">
            {section.entries.map((entry) => (
              <TextureChip
                key={entry.id ?? 'default'}
                entry={entry}
                responseId={responseId}
                textureRotation={entry.id === null ? 0 : rotationById.get(entry.id) ?? 0}
                cloneCount={entry.id === null ? 0 : cloneCountById.get(entry.id) ?? 0}
                selected={entry.id === selectedTextureId}
                compact={compact}
                onPick={props.onPick}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
