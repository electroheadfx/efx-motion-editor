# Corner tip law

**Corner tip law (2026-12-11, artist UAT approved; commits f6d9c4db2 /
642f07328 / ccc2af713).** Every turn FORESHORTENS and soft-closes the tip — no
fan, no block, no wedge — and never costs draw speed. One chain across the
surface gather, in this order:

- **Span foreshorten, BOTH arms.** Study arm AND the shared non-study arc
  branch, after the v mapping and before the mask read:
  `float span = 0.5 / (1.0 + abs(uTipCurvature) * uRadius); if (abs(v - 0.5) > span) return 0.0;`
  plus the world-across cull `float vw = qs.x * 0.5 + 0.5; if (abs(vw - 0.5) > span) return 0.0;`.
  Identity at zero turn (span 0.5 = the shipped v domain), never widens, no
  tunable constant. Imported chips take the non-study branch — a study-arm-only
  law is a regression for imported tips (the artist's `wc/custom-3b37d3880638`).
- **Look-ahead held-dab buffer (live only).** Live pointer stamps on a surface
  bristle response with a bound chip hold every dab inside the trace's tail
  footprint (one hold arc) with a snapshot of its stamp inputs and queue-time
  frame (`frameAngle` / `frameK` / `holdArc`); ROLLED flushes the prefix whose
  own footprint of travel has elapsed (quiet identity), ALL at rest / end /
  end-cap. Scripted feeds (`SCRIPT_POINTER`) NEVER hold — replay/bake/export
  are byte-identical by construction.
- **Corner COMMIT — seal, never burst.** The corner gate is the heading law's
  own clamp saturation (micro: `|turned| >= curvatureLimit * chord`; trusted
  trace: the net chord). A crossing stamps NOTHING: it SEALS every pending dab
  to the crossing frame and the ordinary rolled cadence drains them. A one-tick
  flush of the whole queue empties the pipeline — it reads as a 5-10 tick
  freeze then burst at the 2nd/3rd bend (the artist's "slowdown"). Zero added
  latency is a hard gate (stamp/held/flush series tick-identical on quiet paths).
- **MITER.** Sealed dabs take their share of the turn by queue position: the
  oldest keeps its queue-time angle, the newest takes the crossing angle,
  shortest-arc between; `frameK` = the crossing's saturated clamp on every
  sealed dab. One crossing frame for all sealed dabs unions into a RECTANGULAR
  block at very large brushes / very angular corners — the miter is the block
  fix.
- **Corner tip noise fade.** Corner-sealed dabs stamp dose 1 into a CORNER-ONLY
  gather permutation that dissolves the chip's along-ends with the Feather law's
  three-scale `cloudMix` (document-anchored, deterministic — no Math.random, no
  per-dab hash; `strokeRandomForMutationId` is app-side only):
  `endD = min(fract(u), 1.0 - fract(u)); fray = smoothstep(0, uTipCornerBand, endD + (cloudMix(css) - 0.5) * 2.0 * uTipCornerBand); t2 *= mix(1.0, fray, uTipCornerFade);`
  Multiply only; dose 0 = exact identity; `TIP_CORNER_FADE_BAND = 0.12`
  (bristles.ts, the artist-picked medium at UAT). The fade text exists ONLY in
  the corner variant, so shipped/neutral and scripted gathers stay byte-identical
  by construction; corner programs compile lazily at first dose > 0 and are
  pre-warmed at the first live surface trace — never in a bake engine.
