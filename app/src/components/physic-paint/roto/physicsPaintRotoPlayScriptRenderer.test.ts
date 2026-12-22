import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * 261027-klx: the PlayScript renderer is watercolor-only.
 *
 * The engine-1 `renderRotoPlayScriptFrames` surface (stroke schedules, static
 * vs progressive engine renders, color override, merge) is gone, so its tests
 * are gone with it. What must stay pinned:
 *   - the ONE dispatch: a recorded wash timeline bakes through the aquarelle
 *     reveal path, and a script without one is REFUSED (an old Brush envelope
 *     has nothing to bake);
 *   - the coverages the reveal semantics depend on (paper passthrough,
 *     transmittance→alpha, destination-in mask, per-output-frame pose).
 *
 * The runtime half of the dispatch (bake, mask, encode) lives in
 * physicsPaintRotoRevealBake.test.ts; this file keeps the source contract.
 */

const renderer = readFileSync(
  fileURLToPath(new URL('./physicsPaintRotoPlayScriptRenderer.ts', import.meta.url)),
  'utf8',
);

describe('renderRotoRevealFrames dispatch (watercolor-only, 261027-klx)', () => {
  it('dispatches the recorded wash timeline to the aquarelle reveal bake', () => {
    expect(renderer).toContain('const aquarelleEvents = input.script.aquarelleEvents;');
    expect(renderer).toContain('renderRotoRevealFramesAquarelle(input, aquarelleEvents)');
  });

  it('refuses a script with no recorded wash timeline instead of staging an empty reveal', () => {
    // The refusal is the surviving "old Brush script cannot be baked" law.
    expect(renderer).toContain('aquarelleEvents === undefined || aquarelleEvents.length === 0');
    expect(renderer).toContain("throw new Error('Reveal needs a Water color script — this script has no recorded wash timeline.');");
  });

  it('runs the wash through the SAME bake as Play/Apply (paper + growth)', () => {
    expect(renderer).toContain('createAquarelleBake(adapter, {');
    expect(renderer).toContain('...(paper ? { paper: { paperId: paper.paperId, grainStrength: paper.grainStrength, grainScale: paper.grainScale, paperEmboss: paper.paperEmboss } } : {}),');
    expect(renderer).toContain('frameCount: isStatic && !paintSeedVariation ? 1 : input.frameCount');
  });

  it('quick 261222-tgt: forwards the document paper emboss to the adapter and the bake paper', () => {
    // Paper-level emboss rides the same pass-through seam as the paper
    // strength: the adapter applies uPaperEmboss live AND the bake paper
    // fingerprint carries the term so a cached reveal can never serve pixels
    // lit by a superseded emboss.
    const creation = renderer.indexOf('const adapter = createAquarelleEngineAdapter({');
    expect(creation).toBeGreaterThan(-1);
    const paperStrengthAt = renderer.indexOf('paperStrength: paper?.grainStrength,', creation);
    const embossAt = renderer.indexOf('paperEmboss: paper?.paperEmboss,', creation);
    expect(paperStrengthAt).toBeGreaterThan(creation);
    expect(embossAt).toBeGreaterThan(paperStrengthAt);
    expect(renderer).toContain('aquarellePaper?: Readonly<{ paperId: string; grainStrength: number; grainScale: number; paperEmboss?: number }>;');
    expect(renderer).toContain('paperEmboss: paper.paperEmboss } } : {}),');
  });

  it('261030-v1t: the per-frame paint seed re-bakes every output frame and masks its OWN wash', () => {
    // The ON branch: input flag → bake variant + span-length frameCount; the
    // static wash selection stops reusing frames[0]; the mismatch guard covers
    // static ON too (each held frame is a complete replay).
    expect(renderer).toContain('const paintSeedVariation = input.paintSeedVariation === true;');
    expect(renderer).toContain("paintSeedVariation: isStatic ? 'static' : 'progressive'");
    expect(renderer).toContain('const washFrame = isStatic && !paintSeedVariation ? frames[0]! : frames[frameIndex]!;');
    expect(renderer).toContain('(!isStatic || paintSeedVariation) && frames.length !== input.frameCount');
  });

  it('masks with pigment alpha, never the opaque transmittance raster', () => {
    // MODE.transparent capture is opaque transmittance; the mask needs pigment
    // alpha (1 − min(r,g,b)), or the whole photo is revealed.
    expect(renderer).toContain('const converted = transmittanceToAlpha(washCanvas);');
    expect(renderer).toContain('compositeRevealMask(referenceImage, posedCoverage, input.size, input.reference.transform, input.reference.zoom, colorizeMix)');
    expect(renderer).toContain("context.globalCompositeOperation = 'destination-in';");
  });

  it('261029-vbp: tints a scratch copy and transfers it with source-atop BEFORE the destination-in mask', () => {
    // The tint must never land on the output directly: outside the placed photo
    // a 'color' draw deposits alpha, and the final mask would square it instead
    // of leaving 0. The scratch + 'source-atop' transfer is alpha-preserving.
    expect(renderer).toContain('const colorizeMix = resolveRevealColorizeMix(input);');
    expect(renderer).toContain("context.globalCompositeOperation = 'color';");
    expect(renderer).toContain("context.globalCompositeOperation = 'source-atop';");
    expect(renderer).toContain('colorizeMix / 100');
    // The mask remains the LAST op at full alpha — the transfer can never
    // grow the reveal silhouette.
    const transferAt = renderer.indexOf("context.globalCompositeOperation = 'source-atop';");
    const maskAt = renderer.lastIndexOf("context.globalCompositeOperation = 'destination-in';");
    expect(transferAt).toBeGreaterThan(-1);
    expect(maskAt).toBeGreaterThan(transferAt);
    expect(renderer).toContain('const tint = buildRevealTint(referenceImage, coverageAlpha, size, transform, zoom, colorizeMix);');
    expect(renderer).not.toContain('overrideColor');
  });

  it('poses the flattened wash per OUTPUT frame instead of freezing motion per deposit', () => {
    // The cumulative sheet cannot re-warp deposits, so the bake stays unposed
    // and the coverage takes the frame's held pose — a single stroke must move.
    expect(renderer).not.toContain('motion: { ...input.motion, startFrame: input.canonicalStart }');
    // 261030-ey9: the off path still calls poseRevealCoverage for every frame.
    expect(renderer).toContain('poseRevealCoverage(coverage, destination, input.motion)');
    expect(renderer).toContain('computeAquarelleSheetPose(coverage.width, coverage.height, destinationFrame, motion)');
    expect(renderer).toContain('drawAquarelleSheetPose(coverage, coverage.width, coverage.height, pose)');
  });

  it('261030-ey9: the Photo wiggle poses the finished composite ONCE, gated on the flag', () => {
    // Two mutually exclusive branches: OFF poses the coverage, ON masks the raw
    // coverage and poses the finished composite — never both in one frame.
    expect(renderer).toContain('const posedCoverage = input.photoWiggle === true');
    expect(renderer).toContain('function poseRevealedResult(');
    expect(renderer).toContain('poseRevealedResult(masked, destination, input.motion, input.reference.transform, input.reference.zoom)');
    // The pivot is the placed photo's own centre (the drawPlacedReference
    // centre), never the canvas centre.
    expect(renderer).toContain('masked.width / 2 + transform.x * zoom');
    expect(renderer).toContain('masked.height / 2 + transform.y * zoom');
    // All-zero motion returns the composite unchanged — no identity pose.
    expect(renderer).toContain('if (!pose) return masked;');
  });

  it('quick 261213-tpo: passes the document SolidTuning to the reveal adapter beside light and the sheet seed', () => {
    // L6: the reveal bake renders with the committed Render-tab tuning. The
    // input carries it and the ONE adapter creation hands it over before the
    // first stroke — the same pass-through seam as light/paperSeed, never a
    // second resolution, default or copy.
    expect(renderer).toContain('solidTuning?: SolidTuning;');
    const creation = renderer.indexOf('const adapter = createAquarelleEngineAdapter({');
    expect(creation).toBeGreaterThan(-1);
    const lightAt = renderer.indexOf('light: input.light,', creation);
    const paperSeedAt = renderer.indexOf('paperSeed: input.paperSeed,', creation);
    const tuningAt = renderer.indexOf('solidTuning: input.solidTuning,', creation);
    expect(lightAt).toBeGreaterThan(creation);
    expect(paperSeedAt).toBeGreaterThan(lightAt);
    expect(tuningAt).toBeGreaterThan(paperSeedAt);
  });

  it('keeps no engine-1 renderer surface', () => {
    // G1/G2 census surface: a leftover engine-1 export or import would be a
    // second paint path hidden behind dead code.
    expect(renderer).not.toContain('renderRotoPlayScriptFrames');
    expect(renderer).not.toContain('renderProgressiveAlphaFrame');
    // The merge module is named once in a comment (it is what the mask
    // REPLACED); what must be gone is the import and the call it supplied.
    expect(renderer).not.toContain("from './physicsPaintRotoAlphaMerge'");
    expect(renderer).not.toContain('mergeRotoAlphaCanvases(');
    expect(renderer).not.toContain('flattenScriptStrokes');
    // Composed from fragments: the Wave 6 census gates forbid the contiguous
    // retired specifier in app/src; the runtime scan term is unchanged.
    expect(renderer).not.toContain('@efxlab/' + 'efx-physic-' + 'paint');
    expect(renderer).not.toContain('RotoPlayScriptRenderInput');
    expect(renderer).not.toContain('overrideColor');
  });
});
