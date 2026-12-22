# Quick 261222-fhh — artist live UAT feedback (2026-12-22)

Live Studio UAT after the relief grain leveling build (HEAD `e226dc5ea`).
Four defects reported by the artist, with screenshots:

1. **Thick paint still shows paper grain.**
   Image 1: `/Users/lmarques/.claude/image-cache/14644839-b601-42d9-b876-fff6809e8c20/1.jpeg`
   Arrows point at paper-tooth grain visible on the thick yellow / blue / red strokes.
   The thickness must not carry the paper grain.

2. **Superposed strokes: the last brush's own relief is invisible.**
   Image 2: `/Users/lmarques/.claude/image-cache/14644839-b601-42d9-b876-fff6809e8c20/2.png`
   Left = first stroke (rough tooth visible), right = multiple superposed paint.
   "Je ne vois pas le relief du dernier pinceau (oui il lisse les pinceaux en dessous)
   et l'épaisseur a encore le grain du papier" — leveling the old paint is intended,
   but the last brush adds no visible relief of its own, and the thickness still shows
   the paper grain.

3. **Adding a white stroke on top reveals the last brush's relief.**
   Image 3: `/Users/lmarques/.claude/image-cache/14644839-b601-42d9-b876-fff6809e8c20/3.png`
   Same picture with white added on top: the previous brush's relief becomes visible.

4. **First-stroke paper grain is too strong.**
   Image 4 (first stroke): `/Users/lmarques/.claude/image-cache/14644839-b601-42d9-b876-fff6809e8c20/4.png`
   Image 5 (bare paper): `/Users/lmarques/.claude/image-cache/14644839-b601-42d9-b876-fff6809e8c20/5.png`
   On a first stroke the grain reads stronger than the bare paper tooth itself.
