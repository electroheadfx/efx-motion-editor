import { useEffect, useRef } from 'preact/hooks';
import { Minus, Plus } from 'lucide-preact';
import { signal } from '@preact/signals';
import type { ComponentChildren, CSSProperties, JSX, Ref, TargetedInputEvent, TargetedMouseEvent, TargetedPointerEvent } from 'preact';
import { startCoalescing, stopCoalescing } from '../../lib/history';
import {
  commitStepperInput,
  formatStepperValue,
  parseStepperInput,
  NUMERIC_STEPPER_REPEAT_DELAY_MS,
  NUMERIC_STEPPER_REPEAT_INTERVAL_MS,
} from './NumericStepper';
import {
  SLIDER_DUAL_BAND_COLORS,
  sliderDualBandGrab,
  sliderDualBandLayout,
  sliderDualBandPointerValue,
} from './sliderStepperBands';
import type { SliderBand } from './sliderStepperBands';

/**
 * SPECS/slider-stepper — the blended slider+stepper ("BLENDED — VALUE ON TOP").
 *
 * One component owns every slider and stepper surface: the value readout sits
 * ON TOP of the bar (editable, same commit contract as NumericStepper), and the
 * bar itself mixes the two gestures — the middle is the slider track, the bare
 * `−` / `+` glyphs at either end are the stepper. The glyphs are text, never
 * boxed buttons (the mock's Minus/Plus nodes are plain text divs).
 *
 * The commit contract is NumericStepper's: step grid, presets, resolveStep /
 * freeEntry, EU-comma parse, coalescing brackets. `max` clamps commits; when a
 * field has no upper bound the call site passes `sliderMax` for the TRACK only,
 * so dragging gets a range without tightening the commit law.
 */

/**
 * quick 261221-lqu (direct-drag revision, artist ruling 2026-12-21): the
 * optional second value band for the studioBar variant. The blue thumb is the
 * primary value (Brush size px), the yellow thumb the secondary value's reach
 * drawn from the primary end (Max size px) on ONE track scaled to primaryMax
 * (512 px, quick 261224-j3y) — pinned at the track end when the sum passes the
 * max. Each thumb and each readout edits its own band directly; clicking one
 * ACTIVATES that band — the ± steppers step the active band. Absent = every
 * existing slider renders and behaves byte-identical.
 */
export interface SliderDualBandProps {
  primaryValue: number;
  primaryMin: number;
  primaryMax: number;
  secondaryValue: number;
  secondaryMin: number;
  secondaryMax: number;
  active: SliderBand;
  onActiveChange: (band: SliderBand) => void;
  primaryLabel: string;
  secondaryLabel: string;
  /** The blue thumb drag / primary readout writer (Brush size px). */
  onPrimaryChange: (value: number) => void;
  onPrimaryCommit?: (value: number) => void;
  /** The yellow thumb drag / secondary readout writer (Max size px). */
  onSecondaryChange: (value: number) => void;
  onSecondaryCommit?: (value: number) => void;
}

export interface SliderStepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  /**
   * quick 261111-tul: the gesture commit boundary. `onChange` stays a
   * continuous value stream; `onCommit` fires exactly once per gesture at the
   * release boundaries — track pointerup/pointercancel, typed Enter, typed
   * blur, ± press end and keyboard activation — and carries the value the
   * gesture actually reached, never the possibly-stale `value` prop. It fires
   * even when the committed value equals `value` (Selection commits bind to
   * the live brush, not to the selection), and never for Escape, a disabled
   * control, a preset-list end, or a gesture that computed no value. With
   * `onCommit` absent every existing emission, guard, coalescing bracket and
   * rendered output stays byte-identical.
   */
  onCommit?: (value: number) => void;
  step?: number;
  presets?: readonly number[];
  resolveStep?: (value: number) => number;
  freeEntry?: boolean;
  min?: number;
  /** Commit clamp — unchanged semantics from NumericStepper. */
  max?: number;
  /** Track range floor (defaults to `min`). Display only. */
  sliderMin?: number;
  /**
   * Track range ceiling (defaults to `max`). Display only — dragging clamps to
   * it, typed commits still honour `max` (which may be unbounded).
   */
  sliderMax?: number;
  precision?: number;
  ariaLabel: string;
  disabled?: boolean;
  ariaDisabled?: boolean;
  /** The editable value box — dialogs focus it on open. */
  inputRef?: Ref<HTMLInputElement>;
  /** Marks the value box invalid; the error text itself lives outside the field. */
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  onFocus?: (event?: FocusEvent) => void;
  onBlur?: () => void;
  /**
   * Commit the drag only on release (48-06: track opacity recomposites the
   * surface). The knob still follows the pointer through a local draft.
   */
  commitOnRelease?: boolean;
  /**
   * quick 261105-sk3: emit through the shared commit law on every `input`
   * event instead of only on blur/Enter. Default OFF — every other consumer
   * keeps today's commit-on-blur contract. While typing, the raw text owns
   * the value box so a clamp or formatted rewrite never lands mid-word;
   * blur/Enter still run the authoritative parse + clamp + rewrite.
   */
  commitOnInput?: boolean;
  /**
   * quick 261024-p5q: the selected strokes disagree. The readout shows
   * "Mixed", the track neutralizes, and the equality guard is bypassed in
   * every emission path so the first gesture always writes — including a
   * release that lands exactly on the representative value. Every non-mixed
   * path stays byte-identical.
   */
  mixed?: boolean;
  /**
   * 261024-p5q UAT: typed commits and ± steps accept values outside
   * min..max. The track still spans min..max (the knob pins at the end), so
   * the UI states the range without rejecting an out-of-range entry.
   */
  allowOutOfRangeEntry?: boolean;
  /** Second row under the bar — the fade-curve select lives here. */
  below?: ComponentChildren;
  /**
   * quick 261130-i74: STUDIO-ONLY visual variant, default false. Every
   * existing call site renders byte-identical markup. Opted in, the bar is ONE
   * rectangular box that fills left-to-right with the blue progress layer and
   * hosts boxed −/+ cells (the Studio stylesheet owns their chrome) — no thin
   * track line, no knob. The label row, the editable value and the whole
   * commit law (step grid, presets, clamping, keyboard, formatting, testids,
   * ARIA) are unchanged.
   */
  studioBar?: boolean;
  /**
   * quick 261221-lqu: optional second value band for the studioBar variant —
   * the blue thumb is the primary value, the yellow thumb the secondary value's
   * reach; each thumb and readout edits its own band directly and clicking one
   * activates it (the ± steppers follow the active band). Absent = every
   * existing slider renders and behaves byte-identical.
   */
  dualBand?: SliderDualBandProps;
  id?: string;
  class?: string;
}

const FIELD_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  flex: '1 1 0',
  minWidth: 0,
};

const LABEL_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-start',
  gap: '6px',
  minHeight: '17px',
};

const LABEL_CELL_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  minWidth: 0,
};

/** Follows the sidebar theme; the fallback keeps the pre-quick Studio gray. */
const LABEL_STYLE: CSSProperties = {
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '0.08px',
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

/** The value reads as an input box sitting next to the label (SPECS snapshot). */
const VALUE_STYLE: CSSProperties = {
  width: '46px',
  height: '17px',
  boxSizing: 'border-box',
  flexShrink: 0,
  border: '1px solid var(--sidebar-border-unselected, rgba(159, 165, 174, 0.55))',
  outline: 'none',
  background: 'var(--sidebar-input-bg, rgba(127, 131, 138, 0.18))',
  borderRadius: '3px',
  padding: '0 5px',
  fontSize: '11px',
  fontWeight: 600,
  textAlign: 'center',
  color: 'var(--sidebar-text-primary, #eceff2)',
  fontVariantNumeric: 'tabular-nums',
};

/** quick 261024-p5q: the undetermined readout (mixed selection). */
const MIXED_DISPLAY = 'Mixed';

/** Inline mixed treatment on the existing value box — no CSS file change. */
const MIXED_VALUE_STYLE: CSSProperties = {
  color: '#ef4444',
  fontStyle: 'italic',
};

const BAR_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
};

/** Second row under the bar (fade-curve select) — kept clear of the bar. */
const BELOW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  minWidth: 0,
  marginTop: '4px',
};

/**
 * The one box-drawing element: 22px, radius 4. OPAQUE (UAT): the mock's
 * translucent gray washed out over the audio modal's frosted (blur+saturate)
 * backdrop — the paper bled through and inverted the bar's look. Follows the
 * sidebar input-bg theme var; the `#4c4e51` fallback is the pre-quick composite
 * over `#3e3f41` (0.22 × rgb(127,131,138) over #3e3f41), so Studio (which does
 * not define the var) renders byte-identical.
 */
const BAR_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  boxSizing: 'border-box',
  flex: '1 1 0',
  minWidth: 0,
  height: '22px',
  padding: '0 2px',
  borderRadius: '4px',
  background: 'var(--sidebar-input-bg, #4c4e51)',
};

/** 30px hit cell — the glyph inside carries no box of its own. */
const CELL_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '30px',
  height: '20px',
  flexShrink: 0,
  border: 'none',
  background: 'transparent',
  padding: 0,
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
  fontSize: '13px',
  lineHeight: 1,
  cursor: 'pointer',
  userSelect: 'none',
  touchAction: 'none',
  /* Optical centering: the −/+ glyphs sit ~2px low inside the font's line box. */
  transform: 'translateY(-2px)',
};

const TRACK_STYLE: CSSProperties = {
  position: 'relative',
  flex: '1 1 0',
  height: '100%',
  minWidth: 0,
  touchAction: 'none',
  cursor: 'pointer',
};

/**
 * quick 261130-i74: the Studio bar — one box with a fill layer, flanked by
 * the two ± cells so the three pieces read as ONE control.
 * quick 261221-lqu restyle: a dark rounded track (`borderRadius` 5px; the
 * #222222 background comes from the studio stylesheet's 3-class rule), no
 * hairline borders.
 */
const BAR_STUDIO_STYLE: CSSProperties = {
  ...BAR_STYLE,
  position: 'relative',
  overflow: 'hidden',
  padding: 0,
  borderRadius: '5px',
};

/** The studio row closes the gaps — the cells touch the bar. */
const BAR_ROW_STUDIO_STYLE: CSSProperties = {
  ...BAR_ROW_STYLE,
  gap: 0,
};

/** The fill sits behind the track (z-index 1): a muted blue-gray inset pill. */
const PROGRESS_STUDIO_STYLE: CSSProperties = {
  position: 'absolute',
  left: '2px',
  top: '2px',
  bottom: '2px',
  borderRadius: '3px',
  background: '#526571',
  zIndex: 0,
};

/** quick 261221-lqu: the studio restyle track gutter — 2px inset each side plus the 12px thumb. */
const STUDIO_TRACK_GUTTER_PX = 16;

const studioThumbLeft = (fraction: number): string =>
  `calc((100% - ${STUDIO_TRACK_GUTTER_PX}px) * ${fraction} + 2px)`;

const studioFillWidth = (fraction: number): string =>
  `calc((100% - ${STUDIO_TRACK_GUTTER_PX}px) * ${fraction} + 12px)`;

/** The brighter rounded studio thumb at the fill end (single-band case). */
const THUMB_STUDIO_STYLE: CSSProperties = {
  position: 'absolute',
  top: '2px',
  bottom: '2px',
  width: '12px',
  borderRadius: '3px',
  zIndex: 0,
};

/** The active band's thumb wears a thin white ring (click a thumb to activate it). */
const THUMB_ACTIVE_STYLE: CSSProperties = {
  boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.85)',
};

/** The second label/readout pair sits a step apart from the first. */
const DUAL_LABEL_CELL_STYLE: CSSProperties = {
  ...LABEL_CELL_STYLE,
  marginLeft: '10px',
};

const STUDIO_THUMB_COLOR = '#3289cc';

/**
 * Boxed cell, EXTERNAL to the bar (UAT 2026-11-30) and matching its 22px
 * height. Geometry only; the Studio stylesheet owns the chrome. The glyphs
 * are drawn as icons — the text −/+ sit ~2px low in the font's line box, and
 * the optical nudge the shipping cell uses would knock these boxes out of
 * line with the bar.
 */
const CELL_STUDIO_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  width: '26px',
  height: '22px',
  padding: 0,
  flexShrink: 0,
  cursor: 'pointer',
  userSelect: 'none',
  touchAction: 'none',
};

/**
 * UAT 2026-11-30 (round 4): the cell that meets the bar squares its inner
 * corners but KEEPS its full border, so each ± reads as a closed box and the
 * hairline visibly separates it from the bar.
 */
const MINUS_STUDIO_EDGE: CSSProperties = {
  borderTopRightRadius: 0,
  borderBottomRightRadius: 0,
  /** UAT 2026-11-30: the right edge keeps its 1px width but draws no line. */
  borderRightColor: 'transparent',
};

const PLUS_STUDIO_EDGE: CSSProperties = {
  borderTopLeftRadius: 0,
  borderBottomLeftRadius: 0,
};

/** The studio track is the bare gesture surface — no line, no knob. */
const TRACK_STUDIO_STYLE: CSSProperties = {
  position: 'relative',
  zIndex: 1,
  flex: '1 1 0',
  height: '100%',
  minWidth: 0,
  touchAction: 'none',
  cursor: 'pointer',
};

/* Centered on the track midline so the rail shares the −/+ glyph row (UAT:
   fixed px offsets left the line ~1px above the glyph centers). */
const TRACK_LINE_STYLE: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 'calc(50% - 2px)',
  height: '4px',
  width: '100%',
  borderRadius: '2px',
  background: 'var(--sidebar-border-unselected, #363c47)',
};

const PROGRESS_STYLE: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 'calc(50% - 2px)',
  height: '4px',
  borderRadius: '2px',
  background: 'var(--color-accent, #2f67e8)',
};

const KNOB_STYLE: CSSProperties = {
  position: 'absolute',
  top: 'calc(50% - 5.5px)',
  width: '11px',
  height: '11px',
  borderRadius: '9999px',
  background: 'var(--sidebar-slider-thumb, #f1f3f5)',
  outline: '1px solid #ffffff',
  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.4)',
};

function clampToStep(value: number, step: number, min?: number, max?: number): number {
  const snapped = step > 0 ? Math.round(value / step) * step : value;
  let next = Number(snapped.toFixed(6));
  if (min != null) next = Math.max(min, next);
  if (max != null) next = Math.min(max, next);
  return next;
}

function nextPresetFrom(presets: readonly number[], base: number, direction: 1 | -1): number | undefined {
  if (direction === 1) return presets.find((entry) => entry > base);
  for (let index = presets.length - 1; index >= 0; index -= 1) {
    if (presets[index] < base) return presets[index];
  }
  return undefined;
}

export function SliderStepper({
  label,
  value,
  onChange,
  onCommit,
  step = 1,
  presets,
  resolveStep,
  freeEntry,
  min,
  max,
  sliderMin,
  sliderMax,
  precision,
  ariaLabel,
  disabled = false,
  ariaDisabled,
  inputRef,
  ariaInvalid,
  ariaDescribedBy,
  onFocus,
  onBlur,
  commitOnRelease,
  commitOnInput = false,
  mixed = false,
  allowOutOfRangeEntry = false,
  studioBar = false,
  dualBand,
  below,
  id,
  class: className,
}: SliderStepperProps): JSX.Element {
  const valueRef = useRef<HTMLInputElement | null>(null);
  const delayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pressing = useRef(false);
  const dragging = useRef(false);
  /** quick 261105-sk3: the raw text while typing (null = not typing). The
   *  controlled `value` prop must never clamp or reformat a half-typed number,
   *  so the draft owns the box until blur/Enter/Escape clears it. Preact 11
   *  patches `dom.value` only when the vnode value differs from the live DOM
   *  value (diff/index.js), so returning the draft keeps the box untouched. */
  const liveDraft = useRef<string | null>(null);
  /** commitOnRelease: the knob's draft while dragging (null = not dragging).
   *  Held in a ref-wrapped signal so it survives re-renders (48-06). */
  const draftRef = useRef(signal<number | null>(null));
  const draft = draftRef.current;
  // The 261111-tul gesture refs are allocated AFTER `draftRef` on purpose:
  // they are handler-only state, so keeping the render-read refs at their
  // pre-quick hook offsets keeps the dialog harness's traversal band stable.
  /** quick 261111-tul: the Enter/Escape marker. Enter already committed and
   *  Escape must not commit, so the blur each one triggers consumes the marker
   *  and stays silent. Cleared per gesture (onFocus resets it, and a blur
   *  always consumes it), so it can never suppress a later gesture's commit. */
  const suppressBlurCommit = useRef(false);
  /** quick 261111-tul: the live track gesture's last computed value. The
   *  release commits THIS, never the `value` prop — the parent may not have
   *  re-rendered the last move into the prop yet (T-TUL-01). */
  const lastTrackValue = useRef<number | null>(null);
  /** quick 261111-tul: the last value a ± press gesture reached (repeat ticks
   *  included), committed once at press end. Cleared at press start and read
   *  before the press-end early return, so the second press-end route
   *  (pointerup + pointerleave) finds null (T-TUL-02). */
  const pressValue = useRef<number | null>(null);
  /** UAT 2026-11-30: the click that focuses the value selected the whole
   *  readout; the browser's default mouseup collapses that to a caret. Set by
   *  the focus, consumed by that gesture's mouseup, cleared on blur. */
  const keepSelectOnMouseUp = useRef(false);
  /** quick 261221-lqu: the dual-band thumb the live track drag grabbed
   *  ('primary' = blue Brush size, 'secondary' = yellow Max size reach; null =
   *  the single-band path). */
  const dragBand = useRef<SliderBand | null>(null);

  const display = mixed ? MIXED_DISPLAY : formatStepperValue(value, step, precision, presets);
  /** quick 261105-sk3: the draft wins while typing so the clamp/formatted
   *  display can never rewrite the box mid-word. */
  const inputValue = commitOnInput && liveDraft.current !== null ? liveDraft.current : display;

  const trackFloor = sliderMin ?? min ?? 0;
  const trackCeiling = sliderMax ?? max ?? Math.max(value, trackFloor + 1);
  const trackSpan = trackCeiling - trackFloor;

  // quick 261221-lqu: the dual-band props engage only on the studioBar variant;
  // absent (or non-studioBar) leaves every existing slider byte-identical.
  const dual = studioBar ? dualBand : undefined;
  const dualLayout = dual
    ? sliderDualBandLayout({
        primaryValue: dual.primaryValue,
        primaryMax: dual.primaryMax,
        secondaryValue: dual.secondaryValue,
        secondaryMax: dual.secondaryMax,
      })
    : null;
  const pointerSpan = dualLayout ? dualLayout.trackMax : trackSpan;

  const atPresetEnd = (direction: 1 | -1): boolean =>
    presets != null && presets.length > 0 && nextPresetFrom(presets, value, direction) === undefined;

  useEffect(() => () => {
    if (delayTimer.current !== null) clearTimeout(delayTimer.current);
    if (repeatTimer.current !== null) clearInterval(repeatTimer.current);
  }, []);

  const clearRepeat = () => {
    if (delayTimer.current !== null) {
      clearTimeout(delayTimer.current);
      delayTimer.current = null;
    }
    if (repeatTimer.current !== null) {
      clearInterval(repeatTimer.current);
      repeatTimer.current = null;
    }
  };

  /** Returns the value this step reached, or null when no step ran (the
   *  preset-list end already performed its cleanup). The equality guard still
   *  governs `onChange` only: the returned value feeds the gesture commit even
   *  when it equals `value` (the equal-value law). */
  const stepBy = (direction: 1 | -1): number | null => {
    const typed = parseStepperInput(valueRef.current?.value ?? '');
    const base = Number.isFinite(typed) ? typed : value;
    if (presets && presets.length > 0) {
      const next = nextPresetFrom(presets, base, direction);
      if (next === undefined) {
        clearRepeat();
        pressing.current = false;
        stopCoalescing();
        return null;
      }
      if (next !== value || mixed) onChange(next);
      return next;
    }
    const effectiveStep = resolveStep ? resolveStep(base) : step;
    const next = allowOutOfRangeEntry
      ? clampToStep(base + direction * effectiveStep, effectiveStep)
      : clampToStep(base + direction * effectiveStep, effectiveStep, min, max);
    if (next !== value || mixed) onChange(next);
    return next;
  };

  const handlePressStart = (direction: 1 | -1) => (event: TargetedPointerEvent<HTMLButtonElement>) => {
    // Reset FIRST so a disabled / preset-end press can never inherit the
    // previous gesture's value (T-TUL-03).
    pressValue.current = null;
    if (disabled || (presets != null && presets.length > 0 && nextPresetFrom(presets, value, direction) === undefined)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pressing.current = true;
    clearRepeat();
    startCoalescing();
    pressValue.current = stepBy(direction);
    delayTimer.current = setTimeout(() => {
      repeatTimer.current = setInterval(() => {
        const stepped = stepBy(direction);
        // A null return means the preset end already ran its cleanup; keep
        // the last value the hold actually reached.
        if (stepped !== null) pressValue.current = stepped;
      }, NUMERIC_STEPPER_REPEAT_INTERVAL_MS);
    }, NUMERIC_STEPPER_REPEAT_DELAY_MS);
  };

  const handlePressEnd = () => {
    // Read and clear BEFORE the early return: one commit per press gesture,
    // including hold-to-repeat, while the follow-on pointerup/pointerleave
    // route finds null and adds nothing (T-TUL-02).
    const committed = pressValue.current;
    pressValue.current = null;
    if (onCommit && committed !== null) onCommit(committed);
    if (!pressing.current) return;
    pressing.current = false;
    clearRepeat();
    stopCoalescing();
  };

  const handleClick = (direction: 1 | -1) => (event: TargetedMouseEvent<HTMLButtonElement>) => {
    if (disabled || event.detail !== 0) return;
    if (presets != null && presets.length > 0 && nextPresetFrom(presets, value, direction) === undefined) return;
    // Keyboard/AT activation has no press lifecycle: its single step commits
    // immediately. A real click (detail !== 0) returned above and belongs to
    // the pointer path, so it never double-commits here.
    const stepped = stepBy(direction);
    if (onCommit && stepped !== null) onCommit(stepped);
  };

  /** Map a pointer x on the track to a fraction 0..1 (null on a zero-width track). */
  const pointerFraction = (track: HTMLElement, clientX: number): number | null => {
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return null;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  };

  /** Map a pointer x to the track value, snapped to the commit grid. */
  const valueFromPointer = (track: HTMLElement, clientX: number): number | null => {
    const rawFraction = pointerFraction(track, clientX);
    if (rawFraction === null) return null;
    const raw = trackFloor + rawFraction * trackSpan;
    if (presets && presets.length > 0) {
      let best = presets[0];
      let bestDistance = Math.abs(raw - best);
      for (const entry of presets) {
        const distance = Math.abs(raw - entry);
        if (distance < bestDistance || (distance === bestDistance && entry < best)) {
          best = entry;
          bestDistance = distance;
        }
      }
      return best;
    }
    const effectiveStep = resolveStep ? resolveStep(raw) : step;
    return clampToStep(raw, effectiveStep, min, max);
  };

  /** Dual band: the dragged band's value at a pointer fraction on the 512 px track (trackMax = primaryMax). */
  const dualPointerValue = (band: SliderBand, fraction: number): number => {
    const d = dual!;
    return sliderDualBandPointerValue({
      fraction,
      active: band,
      primaryValue: d.primaryValue,
      primaryMin: d.primaryMin,
      primaryMax: d.primaryMax,
      secondaryMin: d.secondaryMin,
      secondaryMax: d.secondaryMax,
      step,
    });
  };

  const emitTrackValue = (next: number | null) => {
    if (next === null) return;
    // The gesture value is recorded on ONE boundary whether or not the knob
    // follows a local draft, so release behaves identically with commitOnRelease.
    if (onCommit) lastTrackValue.current = next;
    if (commitOnRelease) {
      draft.value = next;
      return;
    }
    if (next !== value || mixed) onChange(next);
  };

  /** Dual band: emit the dragged band's continuous change and remember the gesture value. */
  const emitDualTrackValue = (band: SliderBand, next: number | null) => {
    if (next === null || !dual) return;
    lastTrackValue.current = next;
    if (band === 'primary') dual.onPrimaryChange(next);
    else dual.onSecondaryChange(next);
  };

  const handleTrackPointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (disabled || pointerSpan <= 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragging.current = true;
    lastTrackValue.current = null;
    startCoalescing();
    if (dual && dualLayout) {
      // Direct drag (artist ruling 2026-12-21): the pointer grabs the nearest
      // thumb — blue = Brush size, yellow = Max size — and the grabbed
      // band becomes the active one (the ± steppers then step it).
      const fraction = pointerFraction(event.currentTarget, event.clientX);
      const band: SliderBand =
        fraction === null
          ? dual.active
          : sliderDualBandGrab({
              fraction,
              primaryFraction: dualLayout.primaryFraction,
              secondaryEndFraction: dualLayout.secondaryEndFraction,
              active: dual.active,
            });
      dragBand.current = band;
      dual.onActiveChange(band);
      if (fraction !== null) emitDualTrackValue(band, dualPointerValue(band, fraction));
      return;
    }
    dragBand.current = null;
    emitTrackValue(valueFromPointer(event.currentTarget, event.clientX));
  };

  const handleTrackPointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    if (dual && dualLayout && dragBand.current !== null) {
      const fraction = pointerFraction(event.currentTarget, event.clientX);
      if (fraction !== null) emitDualTrackValue(dragBand.current, dualPointerValue(dragBand.current, fraction));
      return;
    }
    emitTrackValue(valueFromPointer(event.currentTarget, event.clientX));
  };

  const handleTrackPointerUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    const band = dragBand.current;
    dragBand.current = null;
    if (dual && dualLayout && band !== null) {
      const committed = lastTrackValue.current;
      lastTrackValue.current = null;
      if (committed !== null) {
        if (band === 'primary') dual.onPrimaryCommit?.(committed);
        else dual.onSecondaryCommit?.(committed);
      }
      stopCoalescing();
      return;
    }
    if (commitOnRelease && draft.value !== null) {
      const next = draft.value;
      draft.value = null;
      if (next !== value || mixed) onChange(next);
    }
    // pointercancel routes here too (the track wires it to this handler): a
    // cancelled drag commits the value it reached — the gesture already
    // applied it live through onChange, so the commit only mirrors a real
    // change. A gesture that computed no value leaves the ref null: silence.
    const committed = lastTrackValue.current;
    lastTrackValue.current = null;
    if (onCommit && committed !== null) onCommit(committed);
    stopCoalescing();
  };

  /** The one commit-option object — blur/Enter and the live input path must
   *  share it so a typed emit can never diverge from the authoritative parse
   *  (quick 261105-sk3, T-261105-SK3-01). */
  const commitOptions = () => ({
    step,
    presets,
    resolveStep,
    freeEntry,
    min: allowOutOfRangeEntry ? undefined : min,
    max: allowOutOfRangeEntry ? undefined : max,
  });

  /** Returns the value the typed commit reports (quick 261111-tul). An
   *  unparseable entry reports the displayed/unchanged `value` — the box
   *  reverts, so the commit reports what the box now shows. A parseable entry
   *  reports the committed value even when it equals `value`: the equal-value
   *  law belongs to `onCommit`, while `onChange` keeps its equality guard. */
  const commitInput = (element: HTMLInputElement): number => {
    const next = commitStepperInput(element.value, commitOptions());
    if (next !== null) {
      if (next !== value || mixed) onChange(next);
      element.value = formatStepperValue(next, step, precision, presets);
      liveDraft.current = null;
      return next;
    }
    element.value = display;
    liveDraft.current = null;
    return value;
  };

  /** quick 261105-sk3: the live commit. The raw text is stored FIRST so empty
   *  and unparseable input also stays in the box; the emit then runs through
   *  the same commit law as blur. Never assigns `element.value`. */
  const handleLiveInput = (event: TargetedInputEvent<HTMLInputElement>) => {
    const element = event.currentTarget;
    liveDraft.current = element.value;
    const next = commitStepperInput(element.value, commitOptions());
    if (next === null) return;
    if (next !== value || mixed) onChange(next);
  };

  // 48-06: while a release-commit drag is live the knob follows `draft.value`
  // (a signal, so the move re-renders it) — the parent value only moves on release.
  // 261024-p5q: a mixed selection is neutral until the first draft exists.
  const neutralMixed = mixed && draft.value === null;
  const shownFraction = (() => {
    if (neutralMixed) return 0;
    const shown = draft.value ?? value;
    const span = trackSpan;
    if (span <= 0) return 0;
    return Math.min(1, Math.max(0, (shown - trackFloor) / span));
  })();

  const rootClass = [
    'slider-stepper',
    mixed ? 'slider-stepper-mixed' : null,
    className ?? null,
  ].filter((token): token is string => token !== null).join(' ');

  const assignValueInput = (element: HTMLInputElement | null) => {
    valueRef.current = element;
    if (typeof inputRef === 'function') inputRef(element);
    else if (inputRef) (inputRef as { current: HTMLInputElement | null }).current = element;
  };

  /** quick 261221-lqu: one dual-band readout box — its own band's value, typed
   *  commit through that band's writer; focusing the box activates the band. */
  const dualBandReadout = (band: SliderBand) => {
    if (!dual) return null;
    const isPrimary = band === 'primary';
    const bandValue = isPrimary ? dual.primaryValue : dual.secondaryValue;
    const bandMin = isPrimary ? dual.primaryMin : dual.secondaryMin;
    const bandMax = isPrimary ? dual.primaryMax : dual.secondaryMax;
    const bandLabel = isPrimary ? dual.primaryLabel : dual.secondaryLabel;
    const bandChange = isPrimary ? dual.onPrimaryChange : dual.onSecondaryChange;
    const bandCommit = isPrimary ? dual.onPrimaryCommit : dual.onSecondaryCommit;
    const bandDisplay = formatStepperValue(bandValue, step, precision, presets);
    const active = dual.active === band;
    const commitBandInput = (element: HTMLInputElement): number => {
      const next = commitStepperInput(element.value, { step, presets, resolveStep, freeEntry, min: bandMin, max: bandMax });
      if (next !== null) {
        if (next !== bandValue) bandChange(next);
        element.value = formatStepperValue(next, step, precision, presets);
        return next;
      }
      element.value = bandDisplay;
      return bandValue;
    };
    return (
      <input
        type="text"
        inputMode="decimal"
        class={
          active
            ? `slider-stepper-value slider-stepper-value-${band} slider-stepper-value-active`
            : `slider-stepper-value slider-stepper-value-${band}`
        }
        style={active ? { ...VALUE_STYLE, borderColor: SLIDER_DUAL_BAND_COLORS[band] } : VALUE_STYLE}
        value={bandDisplay}
        disabled={disabled}
        aria-label={bandLabel}
        data-testid={`slider-stepper-value-${band}`}
        onFocus={(event) => {
          suppressBlurCommit.current = false;
          dual.onActiveChange(band);
          startCoalescing();
          event.currentTarget.select();
          keepSelectOnMouseUp.current = true;
          onFocus?.(event);
        }}
        onMouseUp={(event) => {
          if (!keepSelectOnMouseUp.current) return;
          keepSelectOnMouseUp.current = false;
          event.preventDefault();
        }}
        onBlur={(event) => {
          keepSelectOnMouseUp.current = false;
          const committed = commitBandInput(event.currentTarget);
          const suppressed = suppressBlurCommit.current;
          suppressBlurCommit.current = false;
          if (bandCommit && !suppressed) bandCommit(committed);
          stopCoalescing();
          onBlur?.();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            const committed = commitBandInput(event.currentTarget);
            suppressBlurCommit.current = true;
            if (bandCommit) bandCommit(committed);
            event.currentTarget.blur();
          } else if (event.key === 'Escape') {
            event.currentTarget.value = bandDisplay;
            suppressBlurCommit.current = true;
            event.currentTarget.blur();
          }
        }}
      />
    );
  };

  /** The dual-band labels select their band (artist ruling 2026-12-24):
   *  the chosen band's thumb comes to the top z-index and owns
   *  coincident-thumb drags. Only the selected label is white; the other
   *  keeps the studio label gray (studio stylesheet). */
  const dualBandLabel = (band: SliderBand, text: string) => {
    if (!dual) return null;
    return (
      <button
        type="button"
        class={
          dual.active === band
            ? 'slider-stepper-label slider-stepper-label-selectable slider-stepper-label-active'
            : 'slider-stepper-label slider-stepper-label-selectable'
        }
        style={LABEL_STYLE}
        disabled={disabled}
        aria-pressed={dual.active === band}
        data-testid={`slider-stepper-label-${band}`}
        onClick={() => dual.onActiveChange(band)}
      >
        {text}
      </button>
    );
  };

  // UAT 2026-11-30: the Studio cells sit OUTSIDE the bar (flanking it, at the
  // bar's height); the shipping variant keeps them inside. Same element either way.
  const cell = (delta: -1 | 1) => {
    const minus = delta === -1;
    return (
      <button
        type="button"
        class={studioBar ? 'slider-stepper-cell slider-stepper-cell-studio' : 'slider-stepper-cell'}
        style={
          studioBar
            ? { ...CELL_STUDIO_STYLE, ...(minus ? MINUS_STUDIO_EDGE : PLUS_STUDIO_EDGE) }
            : CELL_STYLE
        }
        tabIndex={-1}
        disabled={disabled || atPresetEnd(delta)}
        aria-label={`${minus ? 'Decrease' : 'Increase'} ${ariaLabel}`}
        data-testid={minus ? 'slider-stepper-minus' : 'slider-stepper-plus'}
        onPointerDown={handlePressStart(delta)}
        onPointerUp={handlePressEnd}
        onPointerCancel={handlePressEnd}
        onPointerLeave={handlePressEnd}
        onClick={handleClick(delta)}
      >
        {studioBar ? (
          minus ? (
            <Minus size={12} aria-hidden="true" />
          ) : (
            <Plus size={12} aria-hidden="true" />
          )
        ) : minus ? (
          '−'
        ) : (
          '+'
        )}
      </button>
    );
  };
  const minusCell = cell(-1);
  const plusCell = cell(1);

  return (
    <div id={id} class={rootClass} style={FIELD_STYLE} data-testid="slider-stepper">
      <div class="slider-stepper-label-row" style={LABEL_ROW_STYLE}>
        <div class="slider-stepper-label-cell" style={LABEL_CELL_STYLE}>
          {dual ? dualBandLabel('primary', dual.primaryLabel) : (
            <span class="slider-stepper-label" style={LABEL_STYLE}>{label}</span>
          )}
        </div>
        {dual ? dualBandReadout('primary') : (
        <input
          ref={assignValueInput}
          type="text"
          inputMode="decimal"
          class="slider-stepper-value"
          style={mixed ? { ...VALUE_STYLE, ...MIXED_VALUE_STYLE } : VALUE_STYLE}
          value={inputValue}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-disabled={ariaDisabled ? 'true' : undefined}
          aria-invalid={ariaInvalid ? 'true' : undefined}
          aria-describedby={ariaDescribedBy}
          data-testid="slider-stepper-value"
          onFocus={(event) => {
            // A marker orphaned by a blur that never fired (e.g. the element
            // left the document) must not swallow this gesture's commit.
            suppressBlurCommit.current = false;
            startCoalescing();
            // Focusing selects the whole readout: typing replaces it directly.
            event.currentTarget.select();
            keepSelectOnMouseUp.current = true;
            onFocus?.(event);
          }}
          onMouseUp={(event) => {
            // Keep the all-selected readout the focus just made: the default
            // mouseup would collapse it to a caret. A drag or a later click
            // never sets the marker, so normal caret placement still works.
            if (!keepSelectOnMouseUp.current) return;
            keepSelectOnMouseUp.current = false;
            event.preventDefault();
          }}
          onBlur={(event) => {
            keepSelectOnMouseUp.current = false;
            const committed = commitInput(event.currentTarget);
            // Enter/Escape already settled this gesture: the blur they trigger
            // consumes the marker instead of committing a second time.
            const suppressed = suppressBlurCommit.current;
            suppressBlurCommit.current = false;
            if (onCommit && !suppressed) onCommit(committed);
            stopCoalescing();
            onBlur?.();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              const committed = commitInput(event.currentTarget);
              suppressBlurCommit.current = true;
              if (onCommit) onCommit(committed);
              event.currentTarget.blur();
            } else if (event.key === 'Escape') {
              event.currentTarget.value = display;
              liveDraft.current = null;
              // Escape is a refusal, never a commit — silence its blur too.
              suppressBlurCommit.current = true;
              event.currentTarget.blur();
            }
          }}
          {...(commitOnInput ? { onInput: handleLiveInput } : {})}
        />
        )}
        {dual ? (
          <div class="slider-stepper-label-cell" style={DUAL_LABEL_CELL_STYLE}>
            {dualBandLabel('secondary', dual.secondaryLabel)}
          </div>
        ) : null}
        {dual ? dualBandReadout('secondary') : null}
      </div>
      <div class="slider-stepper-bar-row" style={studioBar ? BAR_ROW_STUDIO_STYLE : BAR_ROW_STYLE}>
        {studioBar ? minusCell : null}
        <div
          class={studioBar ? 'slider-stepper-bar slider-stepper-bar-studio' : 'slider-stepper-bar'}
          style={studioBar ? BAR_STUDIO_STYLE : BAR_STYLE}
          data-testid="slider-stepper-bar"
        >
          {studioBar && dual && dualLayout ? (
            <div
              class="slider-stepper-progress slider-stepper-progress-studio slider-stepper-progress-dual"
              data-testid="slider-stepper-progress-dual"
              style={{
                ...PROGRESS_STUDIO_STYLE,
                width: studioFillWidth(dualLayout.secondaryEndFraction),
              }}
            />
          ) : null}
          {studioBar && dual && dualLayout ? (
            <div
              class={
                dual.active === 'primary'
                  ? 'slider-stepper-thumb-studio slider-stepper-thumb-primary slider-stepper-thumb-active'
                  : 'slider-stepper-thumb-studio slider-stepper-thumb-primary'
              }
              data-testid="slider-stepper-thumb-primary"
              style={{
                ...THUMB_STUDIO_STYLE,
                zIndex: dual.active === 'primary' ? 1 : 0,
                background: SLIDER_DUAL_BAND_COLORS.primary,
                left: studioThumbLeft(dualLayout.primaryFraction),
                ...(dual.active === 'primary' ? THUMB_ACTIVE_STYLE : null),
              }}
            />
          ) : null}
          {studioBar && dual && dualLayout && (dualLayout.secondaryWidthFraction > 0 || dual.active === 'secondary') ? (
            <div
              class={
                dual.active === 'secondary'
                  ? 'slider-stepper-thumb-studio slider-stepper-thumb-secondary slider-stepper-thumb-active'
                  : 'slider-stepper-thumb-studio slider-stepper-thumb-secondary'
              }
              data-testid="slider-stepper-thumb-secondary"
              style={{
                ...THUMB_STUDIO_STYLE,
                zIndex: dual.active === 'secondary' ? 1 : 0,
                background: SLIDER_DUAL_BAND_COLORS.secondary,
                left: studioThumbLeft(dualLayout.secondaryEndFraction),
                ...(dual.active === 'secondary' ? THUMB_ACTIVE_STYLE : null),
              }}
            />
          ) : null}
          {studioBar && !dual ? (
            <div
              class="slider-stepper-progress slider-stepper-progress-studio"
              style={{
                ...PROGRESS_STUDIO_STYLE,
                width: neutralMixed ? '0px' : studioFillWidth(shownFraction),
              }}
            />
          ) : null}
          {studioBar && !dual && !neutralMixed ? (
            <div
              class="slider-stepper-thumb-studio"
              data-testid="slider-stepper-thumb-studio"
              style={{
                ...THUMB_STUDIO_STYLE,
                background: STUDIO_THUMB_COLOR,
                left: studioThumbLeft(shownFraction),
              }}
            />
          ) : null}
          {studioBar ? null : minusCell}
          <div
            class={studioBar ? 'slider-stepper-track slider-stepper-track-studio' : 'slider-stepper-track'}
            style={studioBar ? TRACK_STUDIO_STYLE : TRACK_STYLE}
            data-testid="slider-stepper-track"
            onPointerDown={handleTrackPointerDown}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={handleTrackPointerUp}
            onPointerCancel={handleTrackPointerUp}
          >
            {studioBar ? null : <div class="slider-stepper-track-line" style={TRACK_LINE_STYLE} />}
            {studioBar ? null : (
              <div
                class="slider-stepper-progress"
                style={{
                  ...PROGRESS_STYLE,
                  width: neutralMixed
                    ? '0px'
                    : `calc((100% - 11px) * ${shownFraction} + 5.5px)`,
                }}
              />
            )}
            {studioBar ? null : (
              <div
                class="slider-stepper-knob"
                style={{ ...KNOB_STYLE, left: `calc((100% - 11px) * ${shownFraction})` }}
              />
            )}
          </div>
          {studioBar ? null : plusCell}
        </div>
        {studioBar ? plusCell : null}
      </div>
      {below ? (
        <div class="slider-stepper-below" style={BELOW_STYLE} data-testid="slider-stepper-below">
          {below}
        </div>
      ) : null}
    </div>
  );
}
