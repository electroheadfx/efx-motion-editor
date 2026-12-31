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
import {
  knobFractionFromPointer,
  knobPressOnCap,
  knobRelativeFraction,
} from './sliderStepperKnob';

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

/** quick 261231-lng — the Studio slider themes (SPEC §1). */
export type SliderTheme = 'led-ladder' | 'rack-knob';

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
   * quick 261231-lng: the Studio slider themes (SPEC §1-§3). A theme implies
   * the Studio layout family (the studioBar structure); absent = legacy
   * byte-identical. `dualBand` renders in led-ladder only — dual band +
   * rack-knob is NOT a call site (Brush size / Max size are separate knobs in
   * the sidebar). Themed nodes emit ONLY `slider-stepper-themed*` class
   * tokens, so the studio stylesheet's legacy overrides never match them.
   */
  theme?: SliderTheme;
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

/* ---------------------------------------------------------------------------
 * quick 261231-lng — the Studio slider themes (SPEC §2-§3). Themed nodes carry
 * ONLY `slider-stepper-themed*` class tokens; the legacy studio overrides in
 * physicsPaintStudio.css (4487-4524 / 4563-4586) never match them.
 * ------------------------------------------------------------------------- */

/** The led-ladder LED counter — 46x18 dark plate, amber mono tabular digits. */
const THEMED_VALUE_STYLE: CSSProperties = {
  width: '46px',
  height: '18px',
  boxSizing: 'border-box',
  flexShrink: 0,
  borderRadius: '3px',
  background: '#131519',
  border: '1px solid #2e343a',
  outline: 'none',
  padding: '0 5px',
  fontSize: '11px',
  fontWeight: 600,
  fontFamily: 'monospace',
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'right',
  color: '#ffb454',
};

/** The led-ladder label — 11 600; the dual-band labels recolor per band. */
const THEMED_LABEL_STYLE: CSSProperties = {
  fontSize: '11px',
  fontWeight: 600,
};

/** The led-ladder label row — the LED counter sits next to its label at the
 *  left edge (UAT round 2; the legacy label row's flex-start law), the
 *  dual-band pairs follow the same compact flow. */
const THEMED_LABEL_ROW_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'flex-start',
  gap: '6px',
};

/** The led-ladder bar row — [22 px minus][strip][22 px plus], 22 px tall. */
const THEMED_BAR_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'stretch',
  height: '22px',
};

/** The segmented strip — the bare gesture surface (trough, segments, caret). */
const THEMED_BAR_STYLE: CSSProperties = {
  position: 'relative',
  flex: '1 1 0',
  height: '22px',
  minWidth: 0,
  touchAction: 'none',
};

/** The trough the LED segments sit in (y 4, h 14, r 4). */
const THEMED_TROUGH_STYLE: CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  top: '4px',
  height: '14px',
  borderRadius: '4px',
  background: '#15171a',
  border: '1px solid #0c0d0e',
  boxSizing: 'border-box',
  boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.55)',
};

/**
 * The led-ladder 22 px +/- cell — geometry ONLY. The themed stylesheet rules
 * appended to physicsPaintStudio.css own the background (#2b2e32), the 1 px
 * border (#565b61) and the :hover/:active/:disabled states.
 */
const THEMED_CELL_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  width: '22px',
  height: '22px',
  padding: 0,
  flexShrink: 0,
  color: '#d3dae0',
  cursor: 'pointer',
  userSelect: 'none',
  touchAction: 'none',
};

const THEMED_CELL_MINUS_EDGE: CSSProperties = {
  borderRadius: '4px 0 0 4px',
};

const THEMED_CELL_PLUS_EDGE: CSSProperties = {
  borderRadius: '0 4px 4px 0',
};

/**
 * The rack-knob +/- glyph step. The transparent reset and the hover/pressed
 * chrome live in the themed CSS rules — an inline background would out-rank
 * the :hover/:active rules.
 */
const THEMED_KNOB_STEP_STYLE: CSSProperties = {
  fontSize: '12px',
  fontWeight: 600,
  color: '#7b8792',
  padding: 0,
  lineHeight: 1,
  cursor: 'pointer',
};

/** The rack-knob value input — 12.5 600 #bdbdbd centred (UAT round 1). */
const THEMED_KNOB_VALUE_STYLE: CSSProperties = {
  fontSize: '12.5px',
  fontWeight: 600,
  color: '#bdbdbd',
  background: 'transparent',
  border: 0,
  textAlign: 'center',
  width: '34px',
  padding: 0,
};

/** The rack-knob field — the centred column stack. */
const THEMED_KNOB_FIELD_STYLE: CSSProperties = {
  ...FIELD_STYLE,
  alignItems: 'center',
  gap: '2px',
};

/** The 44 x 44 rack-knob dial frame. */
const THEMED_KNOB_DIAL_STYLE: CSSProperties = {
  position: 'relative',
  width: '44px',
  height: '44px',
  touchAction: 'none',
};

/** The rack-knob minus/value/plus row (h 16, gap 2 — compact, UAT round 1). */
const THEMED_KNOB_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '2px',
  height: '16px',
};

/** The rack-knob label — 10.5 500 white, centred over the dial (UAT round 1),
 *  may wrap two lines inside the cell. */
const THEMED_KNOB_LABEL_STYLE: CSSProperties = {
  fontSize: '10.5px',
  fontWeight: 500,
  color: '#ffffff',
  textAlign: 'center',
  lineHeight: 1.2,
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
};

/** quick 261231-lng UAT round 1 (artist): an inactive themed slider greys its
 *  progress (lit LED segments / the knob value arc) instead of gaining a
 *  grey background on the +/- cells. */
const THEMED_DISABLED_PROGRESS = '#6e757c';
const THEMED_DISABLED_PROGRESS_EDGE = '#9aa1aa';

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
  theme,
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
  /** quick 261231-lng UAT round 3 (artist): the rack-knob cap press's relative
   *  drag anchor — the pointer x and the pre-press track fraction (the dx
   *  walks the fraction via knobRelativeFraction). Null on a ring press. */
  const knobCapDrag = useRef<{ startX: number; startFraction: number } | null>(null);
  /** quick 261231-lng: the led-ladder rail element + its measured px width.
   *  The segmented strip sizes its LEDs from the width; a signal keeps the
   *  render reactive to resizes (read only inside the led-ladder branch). */
  const railElRef = useRef<HTMLDivElement | null>(null);
  const railWidthRef = useRef(signal(0));
  const railObserverRef = useRef<ResizeObserver | null>(null);
  /** quick 261231-lng: ref callback for the led-ladder rail — measures its px
   *  width into `railWidthRef` and re-measures on resize (ResizeObserver is
   *  guarded for the node test environment). */
  const assignRail = (element: HTMLDivElement | null) => {
    railObserverRef.current?.disconnect();
    railObserverRef.current = null;
    railElRef.current = element;
    if (element === null) return;
    const measure = () => {
      railWidthRef.current.value = element.getBoundingClientRect().width;
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      railObserverRef.current = observer;
    }
  };

  const display = mixed ? MIXED_DISPLAY : formatStepperValue(value, step, precision, presets);
  /** quick 261105-sk3: the draft wins while typing so the clamp/formatted
   *  display can never rewrite the box mid-word. */
  const inputValue = commitOnInput && liveDraft.current !== null ? liveDraft.current : display;

  const trackFloor = sliderMin ?? min ?? 0;
  const trackCeiling = sliderMax ?? max ?? Math.max(value, trackFloor + 1);
  const trackSpan = trackCeiling - trackFloor;

  // quick 261221-lqu: the dual-band props engage only on the studioBar variant;
  // absent (or non-studioBar) leaves every existing slider byte-identical.
  // quick 261231-lng: dualBand also renders in the led-ladder theme (top-bar
  // Brush size); dual band + rack-knob is not a call site.
  const dual = studioBar || theme === 'led-ladder' ? dualBand : undefined;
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
    railObserverRef.current?.disconnect();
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

  /** Map a fraction 0..1 on the track to a value, snapped to the commit grid. */
  const valueFromFraction = (rawFraction: number): number => {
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

  /** Map a pointer x to the track value, snapped to the commit grid. */
  const valueFromPointer = (track: HTMLElement, clientX: number): number | null => {
    const rawFraction = pointerFraction(track, clientX);
    if (rawFraction === null) return null;
    return valueFromFraction(rawFraction);
  };

  /** quick 261231-lng: the rack-knob absolute angle grab — the pointer offset
   *  from the dial centre maps to a fraction (knobFractionFromPointer) and
   *  feeds the same clampToStep law as the track. Null inside the centre dead
   *  zone keeps the current value. */
  const knobValueFromPointer = (dial: HTMLElement, clientX: number, clientY: number): number | null => {
    const rect = dial.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const fraction = knobFractionFromPointer(dx, dy);
    if (fraction === null) return null;
    return valueFromFraction(fraction);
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
    knobCapDrag.current = null;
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

  /** quick 261231-lng: the rack-knob dial presses by ABSOLUTE angle (a
   *  pointerdown jumps straight to the grabbed angle), the move follows the
   *  angle, and pointerup/pointercancel reuse handleTrackPointerUp (one
   *  commit at release). UAT round 3 (artist): a press on the central cap
   *  circle instead starts a RELATIVE horizontal drag — the value moves from
   *  the pre-press fraction by the pointer's dx (knobRelativeFraction), so a
   *  pen can push the value without hitting the arc's end. */
  const handleKnobPointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (disabled || pointerSpan <= 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragging.current = true;
    lastTrackValue.current = null;
    startCoalescing();
    dragBand.current = null;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    if (knobPressOnCap(dx, dy)) {
      knobCapDrag.current = { startX: event.clientX, startFraction: shownFraction };
      return;
    }
    knobCapDrag.current = null;
    emitTrackValue(knobValueFromPointer(event.currentTarget, event.clientX, event.clientY));
  };

  const handleKnobPointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const cap = knobCapDrag.current;
    if (cap !== null) {
      emitTrackValue(valueFromFraction(knobRelativeFraction(cap.startFraction, event.clientX - cap.startX)));
      return;
    }
    emitTrackValue(knobValueFromPointer(event.currentTarget, event.clientX, event.clientY));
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
   *  commit through that band's writer; focusing the box activates the band.
   *  quick 261231-lng: `themed` renders the led-ladder LED counter variant
   *  (themed-only class tokens, 46x18 dark plate, amber mono digits). */
  const dualBandReadout = (band: SliderBand, themed = false) => {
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
          themed
            ? active
              ? `slider-stepper-themed-value slider-stepper-themed-value-${band} slider-stepper-themed-value-active`
              : `slider-stepper-themed-value slider-stepper-themed-value-${band}`
            : active
              ? `slider-stepper-value slider-stepper-value-${band} slider-stepper-value-active`
              : `slider-stepper-value slider-stepper-value-${band}`
        }
        style={
          themed
            ? { ...THEMED_VALUE_STYLE, border: active ? '1px solid #8a5f18' : '1px solid #2e343a' }
            : active
              ? { ...VALUE_STYLE, borderColor: SLIDER_DUAL_BAND_COLORS[band] }
              : VALUE_STYLE
        }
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
  const dualBandLabel = (band: SliderBand, text: string, themed = false) => {
    if (!dual) return null;
    const active = dual.active === band;
    return (
      <button
        type="button"
        class={
          themed
            ? active
              ? 'slider-stepper-themed-label-selectable slider-stepper-themed-label-active'
              : 'slider-stepper-themed-label-selectable slider-stepper-themed-label-inactive'
            : active
              ? 'slider-stepper-label slider-stepper-label-selectable slider-stepper-label-active'
              : 'slider-stepper-label slider-stepper-label-selectable'
        }
        style={
          themed
            ? {
                ...THEMED_LABEL_STYLE,
                color: active ? '#ffffff' : '#8f99a3',
                ...(band === 'secondary' ? { marginLeft: '10px' } : null),
              }
            : LABEL_STYLE
        }
        disabled={disabled}
        aria-pressed={active}
        data-testid={`slider-stepper-label-${band}`}
        onClick={() => dual.onActiveChange(band)}
      >
        {text}
      </button>
    );
  };

  /** quick 261231-lng: the single-band value input, shared by the legacy tree
   *  and both themed trees. The themed variants carry only themed class tokens
   *  and the themed plate style; the commit handlers stay the one legacy law. */
  const valueInput = (variant: 'legacy' | 'led-ladder' | 'rack-knob') => {
    const inputClass =
      variant === 'led-ladder'
        ? 'slider-stepper-themed-value'
        : variant === 'rack-knob'
          ? 'slider-stepper-themed-knob-value'
          : 'slider-stepper-value';
    const baseStyle =
      variant === 'led-ladder'
        ? THEMED_VALUE_STYLE
        : variant === 'rack-knob'
          ? THEMED_KNOB_VALUE_STYLE
          : VALUE_STYLE;
    return (
      <input
        ref={assignValueInput}
        type="text"
        inputMode="decimal"
        class={inputClass}
        style={mixed ? { ...baseStyle, ...MIXED_VALUE_STYLE } : baseStyle}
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
    );
  };

  // UAT 2026-11-30: the Studio cells sit OUTSIDE the bar (flanking it, at the
  // bar's height); the shipping variant keeps them inside. Same element either way.
  // quick 261231-lng: the led-ladder cells use lucide icons (like studioBar) with
  // themed class tokens; the rack-knob step glyphs carry the themed knurl class.
  const cell = (delta: -1 | 1) => {
    const minus = delta === -1;
    const themedCellClass =
      theme === 'led-ladder'
        ? `slider-stepper-themed-cell slider-stepper-themed-cell-${minus ? 'minus' : 'plus'}`
        : theme === 'rack-knob'
          ? 'slider-stepper-themed-knob-step'
          : null;
    const legacyCellStyle = studioBar
      ? { ...CELL_STUDIO_STYLE, ...(minus ? MINUS_STUDIO_EDGE : PLUS_STUDIO_EDGE) }
      : CELL_STYLE;
    const themedCellStyle =
      theme === 'led-ladder'
        ? { ...THEMED_CELL_STYLE, ...(minus ? THEMED_CELL_MINUS_EDGE : THEMED_CELL_PLUS_EDGE) }
        : THEMED_KNOB_STEP_STYLE;
    return (
      <button
        type="button"
        class={
          themedCellClass ??
          (studioBar ? 'slider-stepper-cell slider-stepper-cell-studio' : 'slider-stepper-cell')
        }
        style={themedCellClass ? themedCellStyle : legacyCellStyle}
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
        {theme === 'rack-knob' ? (
          minus ? (
            '-'
          ) : (
            '+'
          )
        ) : studioBar || theme === 'led-ladder' ? (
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

  // quick 261231-lng — the led-ladder theme (SPEC §2): label row + LED counter
  // (single) or the blue/yellow dual band labels + counters, then the 22 px
  // +/- cells flanking the segmented strip. Early return: the legacy tree
  // below stays byte-identical.
  if (theme === 'led-ladder') {
    const railWidth = railWidthRef.current.value;
    const segmentCount = Math.max(8, Math.round(railWidth / 8));
    const segmentWidth = (railWidth - 6 - 2 * (segmentCount - 1)) / segmentCount;
    const litCount = Math.round(shownFraction * segmentCount);
    const blueCount = dualLayout ? Math.round(dualLayout.primaryFraction * segmentCount) : 0;
    const yellowEnd = dualLayout ? Math.round(dualLayout.secondaryEndFraction * segmentCount) : 0;
    const caretFraction = dualLayout
      ? dual?.active === 'secondary'
        ? dualLayout.secondaryEndFraction
        : dualLayout.primaryFraction
      : shownFraction;
    const caretLeft = Math.max(2, Math.min(railWidth - 3, 3 + (railWidth - 6) * caretFraction - 1));
    const segmentColor = (index: number): string => {
      if (dualLayout) {
        if (index < blueCount) {
          if (disabled) return index === blueCount - 1 ? THEMED_DISABLED_PROGRESS_EDGE : THEMED_DISABLED_PROGRESS;
          return index === blueCount - 1 ? '#5fb2ea' : '#3289cc';
        }
        if (index < yellowEnd) {
          if (disabled) return index === yellowEnd - 1 ? THEMED_DISABLED_PROGRESS_EDGE : THEMED_DISABLED_PROGRESS;
          return index === yellowEnd - 1 ? '#ffd166' : '#fbbf24';
        }
        return '#2a2e33';
      }
      if (index < litCount) {
        if (disabled) return index === litCount - 1 ? THEMED_DISABLED_PROGRESS_EDGE : THEMED_DISABLED_PROGRESS;
        return index === litCount - 1 ? '#ffd166' : '#f5a623';
      }
      return '#2a2e33';
    };
    return (
      <div
        id={id}
        class={`${rootClass} slider-stepper-themed slider-stepper-themed-led-ladder`}
        style={FIELD_STYLE}
        data-testid="slider-stepper"
      >
        <div class="slider-stepper-themed-label-row" style={THEMED_LABEL_ROW_STYLE}>
          {dual
            ? [
                dualBandLabel('primary', dual.primaryLabel, true),
                dualBandReadout('primary', true),
                dualBandLabel('secondary', dual.secondaryLabel, true),
                dualBandReadout('secondary', true),
              ]
            : [
                <span class="slider-stepper-themed-label" style={THEMED_LABEL_STYLE}>
                  {label}
                </span>,
                valueInput('led-ladder'),
              ]}
        </div>
        <div class="slider-stepper-themed-bar-row" style={THEMED_BAR_ROW_STYLE}>
          {minusCell}
          <div
            ref={assignRail}
            class="slider-stepper-themed-bar"
            style={{ ...THEMED_BAR_STYLE, cursor: disabled ? 'default' : 'pointer' }}
            data-testid="slider-stepper-track"
            onPointerDown={handleTrackPointerDown}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={handleTrackPointerUp}
            onPointerCancel={handleTrackPointerUp}
          >
            <div class="slider-stepper-themed-trough" style={THEMED_TROUGH_STYLE} />
            {!neutralMixed && railWidth > 0
              ? Array.from({ length: segmentCount }, (_, index) => (
                  <div
                    key={index}
                    class="slider-stepper-themed-segment"
                    style={{
                      position: 'absolute',
                      top: 7,
                      height: 8,
                      borderRadius: 1.5,
                      width: segmentWidth,
                      left: 3 + index * (segmentWidth + 2),
                      background: segmentColor(index),
                    }}
                  />
                ))
              : null}
            {!neutralMixed && railWidth > 0 ? (
              <div
                class="slider-stepper-themed-caret"
                style={{
                  position: 'absolute',
                  top: 1.5,
                  height: 19,
                  width: 2,
                  borderRadius: 1,
                  background: '#ffffff',
                  left: `${caretLeft}px`,
                }}
              />
            ) : null}
          </div>
          {plusCell}
        </div>
        {below ? (
          <div class="slider-stepper-below" style={BELOW_STYLE} data-testid="slider-stepper-below">
            {below}
          </div>
        ) : null}
      </div>
    );
  }

  // quick 261231-lng — the rack-knob theme (SPEC §3): a 44 px dial (arc ring,
  // ticks, cap, needle) over the - / value / + row and a small wrapped label.
  // The pointer grabs by absolute angle (knobFractionFromPointer). Early
  // return: the legacy tree below stays byte-identical.
  if (theme === 'rack-knob') {
    const dialPoint = (angle: number, radius: number): [number, number] => {
      const radians = (angle * Math.PI) / 180;
      return [22 + radius * Math.cos(radians), 22 - radius * Math.sin(radians)];
    };
    const arcPath = (fromAngle: number, toAngle: number, radius: number): string => {
      const [x0, y0] = dialPoint(fromAngle, radius);
      const [x1, y1] = dialPoint(toAngle, radius);
      const largeArc = Math.abs(toAngle - fromAngle) > 180 ? 1 : 0;
      return `M ${x0} ${y0} A ${radius} ${radius} 0 ${largeArc} 1 ${x1} ${y1}`;
    };
    const valueAngle = 225 - 270 * shownFraction;
    const [needleX, needleY] = dialPoint(valueAngle, 12.5);
    const tickAngles = [225, 180, 135, 90, 45, 0, -45];
    return (
      <div
        id={id}
        class={`${rootClass} slider-stepper-themed slider-stepper-themed-rack-knob`}
        style={THEMED_KNOB_FIELD_STYLE}
        data-testid="slider-stepper"
      >
        <span class="slider-stepper-themed-knob-label" style={THEMED_KNOB_LABEL_STYLE}>
          {label}
        </span>
        <div
          class="slider-stepper-themed-knob-dial"
          style={{ ...THEMED_KNOB_DIAL_STYLE, cursor: disabled ? 'default' : 'pointer' }}
          data-testid="slider-stepper-track"
          onPointerDown={handleKnobPointerDown}
          onPointerMove={handleKnobPointerMove}
          onPointerUp={handleTrackPointerUp}
          onPointerCancel={handleTrackPointerUp}
        >
          <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
            <defs>
              <radialGradient id="slider-stepper-knob-cap" cx="0.38" cy="0.30" r="0.75">
                <stop offset={0} stop-color="#565d65" />
                <stop offset={0.55} stop-color="#2e3338" />
                <stop offset={1} stop-color="#1d2124" />
              </radialGradient>
            </defs>
            <path
              class="slider-stepper-themed-knob-arc-track"
              d={arcPath(225, -45, 16.7)}
              fill="none"
              stroke="#2c3036"
              stroke-width={2.6}
              stroke-linecap="round"
            />
            {shownFraction > 0 ? (
              <path
                class="slider-stepper-themed-knob-arc-value"
                d={arcPath(225, valueAngle, 16.7)}
                fill="none"
                stroke={disabled ? THEMED_DISABLED_PROGRESS : '#f5a623'}
                stroke-width={2.6}
                stroke-linecap="round"
              />
            ) : null}
            {tickAngles.map((angle) => {
              const [x0, y0] = dialPoint(angle, 19.4);
              const [x1, y1] = dialPoint(angle, 21.4);
              return (
                <path
                  key={angle}
                  class="slider-stepper-themed-knob-tick"
                  d={`M ${x0} ${y0} L ${x1} ${y1}`}
                  fill="none"
                  stroke="#6e757c"
                  stroke-width={1.4}
                  stroke-linecap="round"
                />
              );
            })}
            <circle
              class="slider-stepper-themed-knob-cap"
              cx={22}
              cy={22}
              r={13.5}
              fill="url(#slider-stepper-knob-cap)"
              stroke="#5c636a"
              stroke-width={1}
            />
            <path
              class="slider-stepper-themed-knob-needle"
              d={`M 22 22 L ${needleX} ${needleY}`}
              fill="none"
              stroke="#f2f6fa"
              stroke-width={2.2}
              stroke-linecap="round"
            />
          </svg>
        </div>
        <div class="slider-stepper-themed-knob-row" style={THEMED_KNOB_ROW_STYLE}>
          {minusCell}
          {valueInput('rack-knob')}
          {plusCell}
        </div>
        {below ? (
          <div class="slider-stepper-below" style={BELOW_STYLE} data-testid="slider-stepper-below">
            {below}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div id={id} class={rootClass} style={FIELD_STYLE} data-testid="slider-stepper">
      <div class="slider-stepper-label-row" style={LABEL_ROW_STYLE}>
        <div class="slider-stepper-label-cell" style={LABEL_CELL_STYLE}>
          {dual ? dualBandLabel('primary', dual.primaryLabel) : (
            <span class="slider-stepper-label" style={LABEL_STYLE}>{label}</span>
          )}
        </div>
        {dual ? dualBandReadout('primary') : valueInput('legacy')}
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
