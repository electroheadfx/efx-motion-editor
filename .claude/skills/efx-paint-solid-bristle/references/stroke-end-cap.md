# Bristle stroke end-cap law (pen-lift collapse tail)

**Rule (end-cap-du-brush, artist UAT APPROVED 2026-12-25; commits 1d519220c /
bf5358834).** A bristle stroke (`tool === 'brush' && isBristleResponse` — the
eight Medium surface responses + Pen 1B) ENDS AT ITS BODY WIDTH: a pen-lift
pressure collapse never narrows the stroke and never adds a taper. The artist's
ruling: "the end cap like the start cap." Keywords: end cap, end-cap tail, pen
lift, pressure collapse, fast release, small brush size at the end, stub cap,
hairline tail, long row cap, needle, taper, uEndCap, body width, held tail.

- **Tail threshold.** A non-first sample whose would-be footprint radius
  (`tailSampleRadius`: the `radius()` law with the sample's own pressure and
  width) falls below `BRISTLE_END_CAP_FULL_FRAC` (0.9, `bristles.ts`) × the
  body radius — the max of the bounded processed-radius history `s.endRadii`
  (`recordEndRadius`, `END_CAP_SAMPLE_HISTORY` 192) — is an END-CAP TAIL sample:
  HELD in `s.tailSamples`, NOT stamped (`holdTailSample`).
- **Recovery replays exactly.** A later full-width sample replays the held tail
  through the same per-sample path (`advanceSample`, own pressures and
  timestamps, same order) — the body is byte-identical to the undeferred
  stroke — then processes the new sample. Mid-stroke pressure dips recover
  untouched.
- **Ending completes at the body width.** After the queue drains on the ending
  tick, `flushTailSamples(s, true)` replays the tail with every pen sample's
  pressure PINNED to the anchor pressure (`s.pr`, the last processed body
  pressure): the stroke continues at the body width along the recorded tail
  geometry, then the shipped ending block closes it — held look-ahead dabs
  flushed PLAIN first (never under the cap flag: the old "double cap"), then
  `bristleEndCap = true` around the catch-up trace (`uEndCap = 1`: the normal
  end cap, exactly a constant-pressure stroke's end). Live = scripted/replay
  parity — the law reads only the samples, never the pointerId.
- **Tail budget.** Past `BRISTLE_END_CAP_TAIL_MAX` (96) held samples the
  pressure has settled at a lower level: `s.endRadii = []` re-baselines the
  body radius to the tail and the held samples replay with their own pressures
  (a genuinely lighter stroke keeps its width). Bounds the live paint lag.
- **The rest catch-up is skipped while a tail is held** (the pointer is moving,
  not resting; live/scripted parity — the live trace lags half a sample).
- **Do NOT resurrect taper-to-0 designs.** Four taper laws (endpoint cone,
  argmax anchor, half-radius shoulder + capped cone, stretched covering taper)
  were rejected in live UAT 2026-12-24/25. The collapse tail is painted by the
  BODY trace before the ending tick, so an ending-only law can never remove it:
  the tail must be HELD at sample time.
- **Why:** Solid Bristle, Brush size 1 px, Pressure size 50 — the footprint is
  linear in pen pressure (`0.5 + 25·p` px), so fast-release lift samples
  stamped a shrinking tail: the stroke stepped to a narrow constant column
  (26→16, 24→13, 26→19, 31→25 px) or needled to 2–4 px, then the end cap
  closed at that narrow width. UAT APPROVED 2026-12-25 ("its fixed,
  approvated UAT !").
- **Seams:** `Engine.ts` — `processInput` queue loop (hold / recovery / budget),
  `advanceSample`, `recordEndRadius`, `tailSampleRadius`, `holdTailSample`,
  `flushTailSamples`, the ending tail flush before `caughtUp`; `bristles.ts` —
  `BRISTLE_END_CAP_FULL_FRAC` 0.9, `BRISTLE_END_CAP_TAIL_MAX` 96; pin:
  `endCapTail.test.ts` (11 tests, incl. the UAT #3 tiny straight/curved/abrupt
  streams and scripted parity).
