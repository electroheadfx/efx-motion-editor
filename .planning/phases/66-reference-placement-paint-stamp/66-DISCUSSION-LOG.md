# Phase 66: Reference Placement & Paint Stamp - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-16
**Phase:** 66-Reference Placement & Paint Stamp
**Areas discussed:** Paint button UX, Disabled states, Scripted key fate, Stamp geometry

---

## Paint button UX

### Where should the Paint button live in the Photo Reference modal?

| Option | Description | Selected |
|--------|-------------|----------|
| Primary footer button | A full-width primary 'Paint' button at the bottom of the dialog content, below the Import/Replace + Remove actions row. Strongest affordance — Paint is the modal's one action that writes pixels. | ✓ |
| In the actions row | Add 'Paint' as a primary button beside Import/Replace source and Remove in the existing actions row (compact, same row). | |
| Header action | A small Paint action in the modal header next to Close. Always visible but least prominent. | |

**User's choice:** Primary footer button

### What should the button's label and icon be?

| Option | Description | Selected |
|--------|-------------|----------|
| Paint + stamp icon | Label 'Paint' (the spec's name), with a stamp-style icon. Carries the act, avoids brush imagery (no brush path in this flow). | ✓ |
| Paint, text only | Label 'Paint' with no icon — matches the slider/toggle labels which are text-driven. | |
| Stamp | Label 'Stamp' — matches the internal vocabulary but diverges from the requirements' 'Paint button' wording. | |
| Paint to key | Explicit about the target (current track's current key) in the button itself. | |

**User's choice:** Paint + stamp icon

### Should Paint have a keyboard shortcut?

| Option | Description | Selected |
|--------|-------------|----------|
| No shortcut | Click the button only. Paint writes pixels to a key, so accidental triggers are costly — no new key to guard in paint edit mode. | |
| Cmd/Ctrl+Enter | An explicit chord that only fires while the Photo Reference modal is focused. No collision with existing paint-mode single keys. | ✓ |
| P key | Single key while the modal has focus (the modal's keydown handler already handles Escape). Requires the modal to hold focus. | |

**User's choice:** Cmd/Ctrl+Enter

### What feedback should follow a Paint?

| Option | Description | Selected |
|--------|-------------|----------|
| Studio capsule message | A transient operation capsule message (e.g. 'Painted to key') — the established transient surface; nothing persistent added to the modal. | ✓ |
| Silent | No message — the stamped pixels appearing (and the ghost) are the feedback. Nothing added to the UI. | |
| Button pulse only | A brief visual pulse on the Paint button itself; no text anywhere. | |

**User's choice:** Studio capsule message

---

## Disabled states

### When the reference is hidden in Studio (Visible toggle off — the ghost is not drawn), what should Paint do?

| Option | Description | Selected |
|--------|-------------|----------|
| Still paints | The Visible toggle is a display preference for the ghost only. Paint stamps with the transform + overlay opacity regardless of whether the ghost is shown. | |
| Disabled while hidden | Paint is disabled while Visible is off, with a visible reason (e.g. 'Reference hidden in studio') — the ghost is the preview, no ghost no paint. | ✓ |

**User's choice:** Disabled while hidden, with a native-disabled reason (e.g. 'Reference hidden in studio'). The ghost is the preview; no ghost, no paint — it keeps the preview = render contract.

### At overlay opacity 0%, what should the Paint button do?

| Option | Description | Selected |
|--------|-------------|----------|
| Disabled with reason | Paint disabled with a visible reason (e.g. 'Overlay opacity is 0%'). alpha = source alpha × 0 leaves the key byte-identical, so the click would be an invisible no-op. | ✓ |
| Allowed (no-op) | The button stays fresh and fires the composite — by the law it leaves the key pixels untouched. No special case. | |

**User's choice:** Disabled with reason (e.g. 'Overlay opacity is 0%'); alpha = source alpha × 0 leaves the key byte-identical.

### What should Paint do during playback?

| Option | Description | Selected |
|--------|-------------|----------|
| Disabled while playing | The ghost is an editing aid and does not draw during playback (D-14); the playhead is moving so the 'current key' is unstable. Paint disabled with a visible reason while playing. | ✓ |
| Allowed while playing | Allow Paint during playback — the stamp targets whatever real key is at the playhead at click time. | |

**User's choice:** Disabled while playing, with a visible reason (ghost is not drawn during playback; current key is unstable).

### How should the disabled reasons be worded (shown as the button title/visible reason)?

| Option | Description | Selected |
|--------|-------------|----------|
| Specific per state | Empty cell → 'No key at this frame'; generated/interpolated cell → 'Interpolated cell — select a real key'; no source → 'No source imported' (existing copy). | ✓ |
| One generic reason | One generic reason for both empty and generated cells: 'No current key'. | |
| You decide copy | Leave the exact copy strings to the planner/executor (Claude's discretion), only the disabled states are locked here. | |

**User's choice:** Specific per state ('No key at this frame' / 'Interpolated cell — select a real key' / 'No source imported'), shown as native-disabled title on the button.

---

## Scripted key fate

### When the current real key already has a live aquarelle script (strokes), what should a Paint do to that script?

| Option | Description | Selected |
|--------|-------------|----------|
| Raster-only the key | The stamp composites onto the key's rendered image (exactly what the ghost shows) and the key's aquarelle script is purged — Raster-action precedent (both script stores + durable base cleared). Key becomes a flat raster; later strokes start a fresh script over it. Undo (Phase 67) must restore the script too. | ✓ |
| Keep script, re-pin base | The stamp folds into the base under the script (stamp the recovered durable base, keep strokes); re-render = stamped base × strokes. Inside the stroke coverage the stamp would sit UNDER the existing paint — not exactly what the ghost shows over the rendered key. | |
| Block on scripted keys | Paint is disabled on scripted keys with a visible reason (e.g. 'Key has a script — rasterize first'); the user rasterizes explicitly via the Raster action before painting. | |

**User's choice:** Raster-only the key. The stamp composites onto the key's rendered image (exactly what the ghost shows) and the key's aquarelle script is purged (Raster-action precedent: both script stores + durable base cleared). Undo (Phase 67) must restore the script too.

### Purging a key's script is destructive. Should Paint on a scripted key ask for confirmation first?

| Option | Description | Selected |
|--------|-------------|----------|
| Confirm when scripted | If the current key carries a script, the Paint click first opens a Cancel-first confirmation (like the Raster header action): the script will be cleared. Keys without a script stamp immediately. | ✓ |
| No confirmation | Paint always stamps immediately; the script purge is part of the Paint action with no dialog. The transient capsule message reports the result. | |
| Hint only, no dialog | No dialog — the Paint button's title/disabled-reason text mentions the script will be cleared when the current key is scripted. | |

**User's choice:** Confirm when scripted. First Paint on a key carrying a script opens a Cancel-first confirmation (Raster header action precedent): the script will be cleared. Keys without a script (and later Paints after the purge) stamp immediately.

---

## Stamp geometry

### When the placed source is larger than the key (or spills past its edges), what should the stamp do?

| Option | Description | Selected |
|--------|-------------|----------|
| Clip at key bounds | The source is drawn at its natural size × transform, same as the ghost; anything beyond the key's edges is simply not written. No auto-fit, no rescale — what you place is what you get. | ✓ |
| Auto-fit larger source | When the placed source is larger than the key, scale it down to fit the key before compositing (and record that adapted transform). Changes what the ghost shows unless the ghost also adapts. | |
| Expand the key | Grow the key image to the source's bounds when it spills over (new key resolution). Conflicts with 'source-over at the key's resolution' and key identity. | |

**User's choice:** Clip at key bounds. Drawn at natural size × transform, same as the ghost; pixels beyond the key edges are not written. No auto-fit, no key resize.

### What resampling law should the stamp use for scale and rotation?

| Option | Description | Selected |
|--------|-------------|----------|
| Prefiltered downscale | Area/prefiltered downscale (mipmap-like) and bilinear rotation — no aliasing when a 4K decal shrinks to a 1080p key. The ghost and the stamp share the mapping; resampling stays high quality. | ✓ |
| Bilinear only | Plain bilinear everywhere (Canvas 2D drawImage defaults, matched to the ghost's drawImage path). Simplest and closest to preview, but strong downscale can alias/shimmer on fine decal detail. | |
| You decide | Let the planner/researcher pick the sampling law that satisfies 'no aliasing/shimmer' and preview = render parity. | |

**User's choice:** Prefiltered downscale (area/mipmap-like) + bilinear rotation, with the ghost sharing the same sampling/mapping so preview = render holds at any zoom.

---

## Claude's Discretion

- Exact confirmation dialog markup/copy for the scripted-key confirmation beyond the Cancel-first contract.
- Exact stamp-style icon glyph and CSS; the capsule message copy.
- Exact wording where the user gave examples ("e.g.") for the disabled reasons.
- Where the composite code lives; the concrete resampling implementation satisfying D-11; how ghost and stamp share the sampling code.
- How the composited key image is re-encoded into the key payload (WebP-lossless bytes contract, width/height), subject to the determinism law.
- How "the key's resolution" resolves in px (key payload width/height) — the shared mapping converts project px → key px.

## Deferred Ideas

- **Pending todo reviewed, not folded:** `261024-frame-fade-compositing.md` — "Frame fade — compositing/export cumulative-frame crossfade". Matched on keywords only (`opacity`, `source`, score 0.6); already reviewed and not folded in Phases 63–65; unrelated to the reference stamp.
- No ideas outside the phase scope were raised during discussion.
