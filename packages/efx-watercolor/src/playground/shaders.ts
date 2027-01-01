import { displayBasisGLSL, pigmentFromDisplayGLSL } from './spectral';
// Solid Bristle Q2 (261206-dui) / live tuning (quick 261207-hnq): the DISPLAY
// arm of the one calibration-delivery rule. Since quick 261207-hnq the seven
// tuning values ship as SURFACE-program uniforms (defaults in
// DEFAULT_SOLID_TUNING), so only the constants that stay compile-time are
// imported here: the study's shade clamp, the softened normal steepness and
// the gather-aligned tooth band.
import {
  RELIEF_CREST_GAIN,
  SOLID_NORMAL_STEEP,
  SOLID_NORMAL_STEEP_FAR,
  SOLID_SHADE_MAX,
  SOLID_SHADE_MIN,
  SOLID_TOOTH_HI,
  SOLID_TOOTH_LO,
} from './bristles';
import { PRINT_PRESS_FULL, PRINT_PRESS_POW, RIDGE_GAIN, RIDGE_PRESS_POW, RIDGE_WIDTH, TILT_ASYMMETRY, TOOTH_BURIAL_THICKNESS } from './toothGate';
import {
  DECAL_NORMAL_GAIN,
  DECAL_RELIEF_PAPER_HEIGHT_MID,
  DECAL_RELIEF_TOOTH_WEIGHT,
  DECAL_SHADE_GAIN,
} from './decalRelief';

/** GLSL float literal for an interpolated constant: GLSL ES has no implicit
 *  int -> float conversion, so a whole number must carry its `.0`. */
const glslFloat = (value: number): string => (Number.isInteger(value) ? `${value}.0` : String(value));

// Texture layout
//   velocity  RG16F  (sim grid)       water flow, in sim texels / second
//   wet       R16F   (document grid)  standing water on the paper
//   ink       2 × RGBA16F (document)   mobile pigment: A = absorbance coeffs 0..3,
//                                      B.rgb = coeffs 4..6, B.a = scattering (S)
//   fixed     2 × RGBA16F (document)   pigment settled into the paper (B.a = settled S)
//   paper     RGBA8  (document)        r = lit relief, g = height, b = mottle, a = fleck
//   relief    R16F   (document)        paint thickness, lit by displayFS's emboss term

const HEADER = `#version 300 es
precision highp float;
in vec2 vUv;
`;

/** Circular stamp; MRT so one draw writes both pigment textures. */
export const splatFS = `${HEADER}
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
uniform float uAspect, uRadius, uHardness;
uniform vec2 uPoint;
uniform vec4 uColor0, uColor1;
void main(){
  vec2 p = vUv - uPoint; p.x *= uAspect;
  float d = dot(p, p) / (uRadius * uRadius);
  float f = exp(-pow(d, uHardness));
  o0 = uColor0 * f;
  o1 = uColor1 * f;
}`;

// Textured brush dab. The tip texture's square (-1..1) is mapped onto an ellipse of
// the brush's aspect, rotated by uAxis. uRound mixes toward a plain soft ellipse
// (used for the water footprint); uGrain gates the deposit by the paper's height so
// a dry brush only touches the peaks of the tooth.
export const stampFS = `${HEADER}
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
uniform sampler2D uTip, uPaper;
uniform float uAspect, uRadius, uTipAspect, uRound, uGrain, uGrainThr;
uniform float uRough, uJitter;
// quick 261116-inu: the recorded texture rotation, in RADIANS (the engine
// converts the stroke's integer degrees at bind time).
uniform float uTipRotation;
uniform vec2 uPoint, uAxis;
uniform vec4 uColor0, uColor1;
void main(){
  vec2 p = vUv - uPoint; p.x *= uAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  q.y /= uTipAspect;
  // Rotate the TIP-SPACE sampling coordinates only. The discard test and every
  // footprint value below keep using the UNROTATED q, so the stamp's silhouette
  // is unchanged and only the texture inside it turns.
  float a = uTipRotation;
  vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  if (abs(q.x) > 1.0 || abs(q.y) > 1.0) discard;
  // Dry media (uRough > 0): every dab reads a different slice of the tip, so
  // the silhouette breaks up randomly instead of repeating one contour.
  float e0 = fract(sin(dot(uPoint, vec2(12.9898, 78.233))) * 43758.5453);
  float e1 = fract(e0 * 63.7264 + 0.37);
  vec2 uv = clamp(tq * 0.5 + 0.5 + (vec2(e0, e1) - 0.5) * uJitter, 0.0, 1.0);
  float t = texture(uTip, uv).r;
  // Re-threshold the tip into a hard, crumbly mask. uRough = 0 keeps the
  // smooth alpha every wet brush expects.
  float th = uRough * 0.45;
  float dry = smoothstep(th, th + 0.02, t);
  float sharp = mix(t, dry, step(0.0001, uRough));
  float d = dot(q, q);
  float round = 1.0 - smoothstep(0.15, 1.0, d);
  float f = mix(sharp, round, uRound);
  float h = texture(uPaper, vUv).g;
  f *= mix(1.0, smoothstep(uGrainThr - 0.08, uGrainThr + 0.08, h), uGrain);
  o0 = uColor0 * f;
  o1 = uColor1 * f;
}`;

// Phase 64 (MED-14): the paint-thickness deposit. Mirrors the footprint HALF of
// stampFS exactly — the same uniforms, tip-space mapping, rotation, dry
// re-threshold and paper-tooth gate — and writes ONE output: the footprint mask
// scaled by the deposit amount. 261220-gs6: pure thickness — no tooth term, no
// coverage sample; the paper tooth is display-time and thickness-gated in
// displaySource (reliefTooth). The engine's test compares the two uniform sets,
// so a tip change can never diverge between the pigment stamp and the thickness
// deposit. Nothing but the per-dab deposit and Lift's erosion draw it.
// 261222-fhh Law 2: the equalization helpers shared by the layer merge and the
// direct gather path — interpolated into TOOTH_GATE_GLSL (display + layer merge)
// and bristleReliefUnifiedSource (direct path). Declared BEFORE TOOTH_GATE_GLSL,
// which uses paintedWeight and evalBase.
export const TOOTH_LEVEL_GLSL = `
// paintedWeight: 9-tap sampleOldMean weight — a tap only counts when painted.
float paintedWeight(float t, float b){ return smoothstep(0.0, 0.50*b, t); }
// evalBase: equalize the old relief tS toward the local painted mean tAvgS by
// level*coverage, then toward tAvgS*keep by replace weight.
float evalBase(float tS, float tAvgS, float cov, float repW, float lvl, float keep){
  float tEq = mix(tS, tAvgS, clamp(lvl * cov, 0.0, 1.0));
  return mix(tEq, tAvgS * keep, clamp(repW, 0.0, 1.0));
}`;
// 261220-gs6: the ONE shared thickness-gated paper-tooth gate. `above` is the
// thickness fraction buried (clamp01(thickness / TOOTH_BURIAL_THICKNESS)):
// full tooth at thickness 0 (bare paper), exactly zero at and above the burial
// thickness — thick impasto shows only its own relief. Interpolated ONLY in
// displaySource (toothHelpers); the deposits are pure. The 67-04 tooth
// calibration is interpolated here once.
export const TOOTH_GATE_GLSL = `const float DECAL_RELIEF_TOOTH_WEIGHT = ${glslFloat(DECAL_RELIEF_TOOTH_WEIGHT)};
const float DECAL_RELIEF_PAPER_HEIGHT_MID = ${glslFloat(DECAL_RELIEF_PAPER_HEIGHT_MID)};
const float TOOTH_BURIAL_THICKNESS = ${glslFloat(TOOTH_BURIAL_THICKNESS)};
// 261220-gs6: the ONE thickness-gated paper-tooth law (per-paint thickness ->
// tooth visibility: full tooth at 0, exactly zero at TOOTH_BURIAL_THICKNESS).
float toothGate(float above){
  return 1.0 - smoothstep(0.0, 1.0, above);
}
float toothVisibility(float thickness){
  return toothGate(clamp(thickness / TOOTH_BURIAL_THICKNESS, 0.0, 1.0));
}
// 261222-fhh: relief grain leveling helpers (Law 1 display + Law 2 evalBase).
// visRelief: paper-tooth visibility at the texel's own thickness T for a
// burial thickness b (full tooth at T <= 0.05*b, zero at T >= b).
float visRelief(float T, float b){
  return 1.0 - smoothstep(0.0, 1.0, clamp((T - 0.05*b) / max(0.95*b, 1e-5), 0.0, 1.0));
}
// visColorFn: colour paper-grain visibility, closing at 1.45*b (errata M4).
float visColorFn(float T, float b){
  return 1.0 - smoothstep(0.0, 1.0, clamp((T - 0.25*b) / max(1.20 * b, 1e-5), 0.0, 1.0));
}
${TOOTH_LEVEL_GLSL}`;
// 261222-vo7: the Medium edge-thickness ridge — the raised lip on the
// deposit's own silhouette. `across` is the dab-frame lateral coordinate
// (q.x: 0 on the stroke axis, +-1 at the footprint rim), `a` the gather's
// masked coverage (tip mask included — the lip follows the mask
// silhouette), `tiltAcross` the per-dab tilt projection on uAxis. The
// band runs inward from |across| 1 - RIDGE_WIDTH to 1; the side factor
// favors the side the pen leans toward and is exactly 1 with no tilt.
// Revision (artist UAT 2026-12-23): ridgePress(p) = pow(clamp(p,0,1),
// RIDGE_PRESS_POW) is the edge term's pressure curve (steeper than linear,
// so pressure drives the edge thickness more strongly than the base). It is
// fed uEdgePress — the AUTHORED stroke pressure — never the gather's
// uPressure: that is the CONTACT pressure, and Medium's pressureLink 0
// pins it at 1, which would leave the curve inert.
export const RIDGE_GLSL = `
const float RIDGE_GAIN = ${glslFloat(RIDGE_GAIN)};
const float RIDGE_WIDTH = ${glslFloat(RIDGE_WIDTH)};
const float TILT_ASYMMETRY = ${glslFloat(TILT_ASYMMETRY)};
const float RIDGE_PRESS_POW = ${glslFloat(RIDGE_PRESS_POW)};
float ridgePress(float p){
  return pow(clamp(p, 0.0, 1.0), RIDGE_PRESS_POW);
}
float ridgeEdge(float across, float a, float tiltAcross){
  float band = smoothstep(1.0 - RIDGE_WIDTH, 1.0, abs(across));
  float side = clamp(1.0 + TILT_ASYMMETRY * tiltAcross * sign(across), 0.0, 2.0);
  return band * a * side;
}`;
// 261220-gs6: the paper-tooth modulation is a function of the paint's OWN
// thickness. reliefTooth scales the thickness by the visible tooth relative to
// the paper height mid — relative to the thickness, so a bare-paper tap (0)
// reads exactly 0 and the neutral identities hold. Interpolated ONLY in
// displaySource (before surfaceHelpers), never in the deposits.
const toothHelpers = `${TOOTH_GATE_GLSL}
// 261220-gs6: the paper-tooth modulation is a function of the paint's own
// thickness (relative to the thickness: a bare-paper tap reads exactly 0).
float reliefTooth(vec2 uv, float thickness){
  return thickness * (1.0 + DECAL_RELIEF_TOOTH_WEIGHT * toothVisibility(thickness) * (texture(uPaper, uv).g - DECAL_RELIEF_PAPER_HEIGHT_MID));
}`;
/** 261222-fhh Law 2: the 9-tap painted-weighted old-relief mean, shared by
 *  strokeLayerReliefFS (layer merge / live refresh) and bristleReliefUnifiedFS
 *  (direct gather path). Offsets are rPx / sizeUniform around uv; a tap only
 *  counts when painted, falling back to the texel's own tS when none is. */
function sampleOldMeanGLSL(sampler: string, sizeUniform: string): string {
  return `float sampleOldMean(vec2 uv, float rPx){
  vec2 d = vec2(rPx) / ${sizeUniform};
  vec2 offs[9] = vec2[](vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0), vec2(0.707, 0.707), vec2(-0.707, 0.707), vec2(0.707, -0.707), vec2(-0.707, -0.707));
  float wt[9] = float[](0.24, 0.11, 0.11, 0.11, 0.11, 0.08, 0.08, 0.08, 0.08);
  float sumT = 0.0, sumW = 0.0;
  for (int i = 0; i < 9; i++){
    vec2 uvi = clamp(uv + offs[i] * d, 0.0, 1.0);
    float ti = texture(${sampler}, uvi).x;
    vec4 mi = texture(uMarker, uvi);
    float bi = (mi.r > 1e-5) ? clamp(mi.b / mi.r, 0.004, 0.025) : uBurialThick;
    float w = paintedWeight(ti, bi) * wt[i];
    sumT += ti * w;
    sumW += w;
  }
  float tS = texture(${sampler}, uv).x;
  return (sumW > 1e-5) ? (sumT / sumW) : tS;
}`;
}
export const reliefFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uTip, uPaper;
uniform float uAspect, uRadius, uTipAspect, uRound, uGrain, uGrainThr;
uniform float uRough, uJitter;
uniform float uTipRotation;
uniform vec2 uPoint, uAxis;
uniform float uAmount;
void main(){
  vec2 p = vUv - uPoint; p.x *= uAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  q.y /= uTipAspect;
  // Rotate the TIP-SPACE sampling coordinates only: the discard and the
  // footprint value keep the unrotated q, exactly as stampFS does.
  float a = uTipRotation;
  vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  if (abs(q.x) > 1.0 || abs(q.y) > 1.0) discard;
  // Dry media reads a different slice of the tip per dab (same law as stampFS).
  float e0 = fract(sin(dot(uPoint, vec2(12.9898, 78.233))) * 43758.5453);
  float e1 = fract(e0 * 63.7264 + 0.37);
  vec2 uv = clamp(tq * 0.5 + 0.5 + (vec2(e0, e1) - 0.5) * uJitter, 0.0, 1.0);
  float t = texture(uTip, uv).r;
  // Re-threshold the tip into the same hard, crumbly mask stampFS builds.
  float th = uRough * 0.45;
  float dry = smoothstep(th, th + 0.02, t);
  float sharp = mix(t, dry, step(0.0001, uRough));
  float d = dot(q, q);
  float round = 1.0 - smoothstep(0.15, 1.0, d);
  float f = mix(sharp, round, uRound);
  float h = texture(uPaper, vUv).g;
  f *= mix(1.0, smoothstep(uGrainThr - 0.08, uGrainThr + 0.08, h), uGrain);
  o0 = vec4(uAmount * f);
}`;

// Phase 67 (PROJ-13, D-04, D-05, D-07, D-09, PROJ-15): the decal relief
// deposit — the GPU mirror of decalReliefDeposit in decalRelief.ts. The
// document-uv placement raster is RGBA8 canvas-order: R = the Height byte
// (linear, no sRGB), A = the opacity mask; the deposit is the pure product
// depth · mask · Height and clamps at 0. 261220-gs6: no tooth term here — the
// paper tooth is display-time and thickness-gated in displaySource.
export const decalReliefFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uHeight;
uniform float uDepth, uOpacity;
void main(){
  vec4 t = texture(uHeight, vUv);
  float mask = t.a * uOpacity;
  float c = max(0.0, uDepth * mask * t.r);
  o0 = vec4(c);
}`;

// Phase 67 UAT (normal-detail mix): the decal normal-detail deposit. `uNormal`
// is the placement's normal-map raster re-oriented into the document frame
// (RGBA8 canvas order: RG = encoded tangent-space normal xy, A = the opacity
// mask byte). The fragment outputs the signed xy with the weighted mask as
// alpha; the draw blends SRC_ALPHA/ONE_MINUS_SRC_ALPHA into the RG16F detail
// target so  out = xy·w + dst·(1 − w),  w = mask · opacity · depth.
// The detail inherits the relief depth switch (depth 0 = neutral, D-26) and
// the same effective-alpha mask as the Height deposit (D-05).
export const decalNormalFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uNormal;
uniform float uDepth, uOpacity;
void main(){
  vec4 t = texture(uNormal, vUv);
  float w = clamp(t.a * uOpacity * uDepth, 0.0, 1.0);
  o0 = vec4(t.rg * 2.0 - 1.0, 0.0, w);
}`;

// Water flow: self-advect, damp, and confine to wet paper.
export const advectVelocityFS = `${HEADER}
out vec4 o;
uniform sampler2D uVelocity, uWet;
uniform vec2 uTexel;
uniform float uDt, uDissipation;
void main(){
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uTexel;
  vec2 vel = texture(uVelocity, coord).xy * uDissipation;
  float w = texture(uWet, vUv).x;
  o = vec4(vel * smoothstep(0.005, 0.2, w), 0.0, 1.0);
}`;

export const divergenceFS = `${HEADER}
out vec4 o;
uniform sampler2D uVelocity; uniform vec2 uTexel;
void main(){
  float L = texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uVelocity, vUv - vec2(0.0, uTexel.y)).y;
  float T = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`;

export const pressureFS = `${HEADER}
out vec4 o;
uniform sampler2D uPressure, uDivergence; uniform vec2 uTexel;
void main(){
  float L = texture(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture(uPressure, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4((L + R + B + T - texture(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0);
}`;

export const gradientSubtractFS = `${HEADER}
out vec4 o;
uniform sampler2D uPressure, uVelocity; uniform vec2 uTexel;
void main(){
  float L = texture(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture(uPressure, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4(texture(uVelocity, vUv).xy - 0.5 * vec2(R - L, T - B), 0.0, 1.0);
}`;

export const curlFS = `${HEADER}
out vec4 o;
uniform sampler2D uVelocity; uniform vec2 uTexel;
void main(){
  float L = texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).y;
  float R = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).y;
  float B = texture(uVelocity, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4(0.5 * ((R - L) - (T - B)), 0.0, 0.0, 1.0);
}`;

export const vorticityFS = `${HEADER}
out vec4 o;
uniform sampler2D uVelocity, uCurl;
uniform vec2 uTexel; uniform float uCurlAmount, uDt;
void main(){
  float L = texture(uCurl, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture(uCurl, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uCurl, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture(uCurl, vUv + vec2(0.0, uTexel.y)).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 1e-4;
  force *= uCurlAmount * C * vec2(1.0, -1.0);
  o = vec4(clamp(texture(uVelocity, vUv).xy + force * uDt, -1000.0, 1000.0), 0.0, 1.0);
}`;

export const scaleFS = `${HEADER}
out vec4 o;
uniform sampler2D uTex; uniform float uValue;
void main(){ o = texture(uTex, vUv) * uValue; }`;

// Where is there water at all? One output texel per block of the sheet: 1 where any of
// 8×8 taps across the block is wetter than uThreshold. Read back to bound the simulated region.
export const wetMaskFS = `${HEADER}
out vec4 o;
uniform sampler2D uWet;
uniform vec2 uBlock;        // one output texel, in wet-texture uv
uniform float uThreshold;
void main(){
  vec2 base = vUv - uBlock * 0.5;
  float m = 0.0;
  for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) {
    vec2 p = base + uBlock * (vec2(float(x), float(y)) + 0.5) / 8.0;
    m = max(m, texture(uWet, p).r);
  }
  o = vec4(m > uThreshold ? 1.0 : 0.0, 0.0, 0.0, 1.0);
}`;

// Water: carried a little by the flow, creeps outward, evaporates.
export const advectWetFS = `${HEADER}
out vec4 o;
uniform sampler2D uVelocity, uWet;
uniform vec2 uSimTexel, uTexel;
uniform float uDt, uDecay, uSpread;
void main(){
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uSimTexel * 0.6;
  float w = texture(uWet, coord).x;
  vec2 b = uTexel * 1.6;
  float n = (texture(uWet, coord + vec2(b.x, 0.0)).x + texture(uWet, coord - vec2(b.x, 0.0)).x
           + texture(uWet, coord + vec2(0.0, b.y)).x + texture(uWet, coord - vec2(0.0, b.y)).x) * 0.25;
  o = vec4(mix(w, n, uSpread) * uDecay, 0.0, 0.0, 1.0);
}`;

// Pigment transport. Three effects, all confined to wet paper:
//  1. advection by the water's flow (semi-Lagrangian),
//  2. diffusion between neighbouring wet texels (bleeding),
//  3. capillary flow down the wetness gradient toward the drying edge, where it is
//     stranded -> the dark "tide line" of a dried wash.
// 2 and 3 are written as fluxes across texel faces, gated by the mobility of both
// sides, so pigment is conserved and never seeps onto dry paper: wet-on-dry strokes
// keep hard edges, wet-in-wet strokes bloom as far as the water reaches.
export const advectInkFS = `${HEADER}
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;
uniform sampler2D uVelocity, uInkA, uInkB, uWet;
uniform vec2 uSimTexel, uTexel;
uniform float uDt, uBleed, uEdge, uAspect, uKeep;
uniform vec3 uBrush;  // x, y, radius (radius <= 0: no brush down)

float mobility(float w){ return smoothstep(0.02, 0.45, w); }

void face(vec2 off, float w, float m, vec4 A, vec4 B, float diffusion, float edge,
          inout vec4 dA, inout vec4 dB){
  vec2 uv = vUv + off;
  float wn = texture(uWet, uv).x;
  float g = m * mobility(wn);
  if (g <= 0.0) return;
  vec4 An = texture(uInkA, uv), Bn = texture(uInkB, uv);
  float d = diffusion * g;
  // positive: water (and pigment) drifts from this texel toward the drier neighbour
  float e = clamp(edge * (w - wn), -0.08, 0.08) * g;
  dA += d * (An - A) - (e > 0.0 ? e * A : e * An);
  dB += d * (Bn - B) - (e > 0.0 ? e * B : e * Bn);
}

void main(){
  float w = texture(uWet, vUv).x;
  float m = mobility(w);
  vec4 A = texture(uInkA, vUv), B = texture(uInkB, vUv);
  if (m < 0.002){ oA = A * uKeep; oB = B * uKeep; return; }

  vec2 vel = texture(uVelocity, vUv).xy;
  vec2 coord = vUv - uDt * vel * uSimTexel * m;
  vec4 a = mix(A, texture(uInkA, coord), m);
  vec4 b = mix(B, texture(uInkB, coord), m);

  float brush = 0.0;
  if (uBrush.z > 0.0){
    vec2 d = vUv - uBrush.xy; d.x *= uAspect;
    brush = exp(-dot(d, d) / (uBrush.z * uBrush.z));
  }
  float diffusion = clamp(uBleed * (0.25 + 1.3 * brush) * 0.3, 0.0, 0.15);
  vec4 dA = vec4(0.0), dB = vec4(0.0);
  face(vec2( uTexel.x, 0.0), w, m, A, B, diffusion, uEdge, dA, dB);
  face(vec2(-uTexel.x, 0.0), w, m, A, B, diffusion, uEdge, dA, dB);
  face(vec2(0.0,  uTexel.y), w, m, A, B, diffusion, uEdge, dA, dB);
  face(vec2(0.0, -uTexel.y), w, m, A, B, diffusion, uEdge, dA, dB);

  // no clamping: basis coefficients are signed (only the spectrum they encode is positive)
  oA = (a + dA) * uKeep;
  oB = vec4((b + dB).rgb, max(b.a + dB.a, 0.0)) * uKeep;
}`;

const TO_SRGB = `
vec3 toSRGB(vec3 c){
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
vec3 fromSRGB(vec3 c){
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}`;

// 64-20 — the ONE film-presence reconstruction, shared by the coverage
// transport (`advectCoverFS`) and the capture-time clearance
// (`coverClearFS`); a second, divergent criterion is exactly what this
// constant exists to prevent.
// It rebuilds the display's own reading of the combined paint film: the mobile
// (ink) and fixed layers summed the way displayFS sums them, granulated by the
// display's own literal, run through the display's own basis block
// (`displayBasisGLSL`) — with the display's edge-darkening factor deliberately
// omitted. The display's `k` is `gran * (1 + uEdgeDarken * edge)` with
// `edge >= 0`, hence at least `gran`, so the display is never BRIGHTER than
// this reconstruction (every committed gate is emboss-free, `shade` 1): a
// texel the gate lets transport reads below the scan's line in the render too.
// The luma is then measured on the paper-white scan's OWN grid: the display
// writes RGBA8 before `coveredPaperWhiteBox` compares the mean of the three
// bytes against 250, so the gate quantizes the same way and its line is the
// scan's line, not a continuous approximation that leaves a trickle in the
// [249.5, 250) band the scan already calls paper-white. Where the scan would
// count a texel covered paper-white the presence is exactly 0; where the film
// reads at or below the scan's 5-level ramp it is exactly 1.
//
// The snippet declares the film channels and the granulation it reads and
// nothing else: each including program declares its own uPaper (advectCoverFS
// directly, coverClearFS through its own sampler line), so neither redeclares
// a sampler the other already bound.
const FILM_PRESENCE = `
uniform sampler2D uInkA, uInkB, uFixedA, uFixedB;
uniform float uGranulation;

// The paper-white scan's own line and its margin, derived once: luma 250 of
// 255 is the covered-paper-white scan's threshold, and the 5-level ramp is
// the margin the scan leaves above it (a texel at or above the line can never
// be counted covered paper-white after 8-bit quantization).
const float PAPER_WHITE = 250.0 / 255.0;
const float PAPER_WHITE_RAMP = 5.0 / 255.0;

${TO_SRGB}

// How much of the sheet this texel's combined paint film still hides: 1 where
// the film reads at or below the scan's ramp, 0 where it reads paper-white on
// the scan's own 8-bit grid. Exactly the display's film (the mobile and fixed
// layers summed as displayFS sums them), exactly its granulation, exactly its
// basis.
float filmPresence(vec2 uv){
  vec4 paper = texture(uPaper, uv);
  vec4 iB = texture(uInkB, uv);
  vec4 fB = texture(uFixedB, uv);
  vec4 a = texture(uInkA, uv) + texture(uFixedA, uv);
  vec3 b = iB.rgb + fB.rgb;
  float scatter = iB.a + fB.a;
  float gran = 1.0 + uGranulation * (0.5 - paper.g) * 2.2;
  a *= gran; b *= gran; scatter *= gran;
  vec3 rgb = vec3(0.0);
  float tr;
${displayBasisGLSL()}
  // The scan reads the transparent export's bytes: quantize to RGBA8 the same
  // way (round to nearest) before the mean, so both comparisons agree.
  vec3 s = toSRGB(rgb);
  vec3 q = floor(s * 255.0 + 0.5) / 255.0;
  float luma = (q.r + q.g + q.b) / 3.0;
  return 1.0 - smoothstep(PAPER_WHITE - PAPER_WHITE_RAMP, PAPER_WHITE, luma);
}`;

// Coverage transport (64-14). The coverage channel rides the SAME wet
// simulation the pigment does — the same mobility gate, back-trace and four
// face fluxes, computed on its single channel — so a covering stroke painted
// into wet paper stays registered to its pigment instead of decal-ing a
// static shape. There is deliberately NO keep factor here: the settlement
// that reduces mobile pigment (advectInkFS's uKeep = 1 - settle) must not
// reduce coverage, or a dried near-white film would lose its opacity and the
// cached base would reappear under it. Coverage leaves a texel only through
// the wet flow itself.
//
// 64-20 — the transport is GATED by the display's own reconstruction of the
// combined mobile + fixed film, the shared FILM_PRESENCE snippet. A texel
// whose film still reconstructs paper-white — on the paper-white scan's own
// 8-bit grid — transports no coverage, so the channel can no longer claim a
// texel its own film leaves bare. This is NOT a keep factor: a frozen texel
// keeps its coverage exactly; nothing decays, the wet flow simply cannot
// carry coverage through bare paper.
export const advectCoverFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uVelocity, uCover, uWet, uPaper;
uniform vec2 uSimTexel, uTexel;
uniform float uDt, uBleed, uEdge, uAspect;
uniform vec3 uBrush;  // x, y, radius (radius <= 0: no brush down)

${FILM_PRESENCE}

float mobility(float w){ return smoothstep(0.02, 0.45, w); }

void face(vec2 off, float w, float m, float C, float diffusion, float edge,
          inout float dC){
  vec2 uv = vUv + off;
  float wn = texture(uWet, uv).x;
  float g = m * mobility(wn);
  if (g <= 0.0) return;
  float Cn = texture(uCover, uv).x;
  float d = diffusion * g;
  // positive: water (and coverage) drifts from this texel toward the drier neighbour
  float e = clamp(edge * (w - wn), -0.08, 0.08) * g;
  dC += d * (Cn - C) - (e > 0.0 ? e * C : e * Cn);
}

void main(){
  float w = texture(uWet, vUv).x;
  float m = mobility(w);
  float C = texture(uCover, vUv).x;
  if (m < 0.002){ o0 = vec4(C); return; }

  float p = filmPresence(vUv);
  vec2 vel = texture(uVelocity, vUv).xy;
  vec2 coord = vUv - uDt * vel * uSimTexel * m;
  float c = mix(C, texture(uCover, coord).x, m * p);

  float brush = 0.0;
  if (uBrush.z > 0.0){
    vec2 d = vUv - uBrush.xy; d.x *= uAspect;
    brush = exp(-dot(d, d) / (uBrush.z * uBrush.z));
  }
  float diffusion = clamp(uBleed * (0.25 + 1.3 * brush) * 0.3, 0.0, 0.15);
  float dC = 0.0;
  face(vec2( uTexel.x, 0.0), w, m, C, diffusion, uEdge, dC);
  face(vec2(-uTexel.x, 0.0), w, m, C, diffusion, uEdge, dC);
  face(vec2(0.0,  uTexel.y), w, m, C, diffusion, uEdge, dC);
  face(vec2(0.0, -uTexel.y), w, m, C, diffusion, uEdge, dC);

  // Coverage is a committed alpha in [0, 1]: clamp the transported sum, scaled
  // per texel by the film's presence — a paper-white texel keeps its value.
  o0 = vec4(clamp(c + dC * p, 0.0, 1.0));
}`;

// "Fix": mobile pigment, and the scattering it carries, settles into the paper.
// Drawn with additive blending into the fixed layer.
export const settleFS = `${HEADER}
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;
uniform sampler2D uInkA, uInkB;
uniform float uSettle;
void main(){
  vec4 A = texture(uInkA, vUv), B = texture(uInkB, vUv);
  oA = A * uSettle;
  oB = vec4(B.rgb * uSettle, B.a * uSettle);
}`;

// Multiplicative stamp (blend ZERO, ONE_MINUS_SRC_COLOR): blotting with a tissue.
// 261028-k03c: the pre-k03c radial envelope exp(-(q·q)²) stays the erase law;
// the brush tip then shaves the silhouette to its contour (the same square
// (-1..1) tip-space mapping stampFS uses). The square crop is UNCONDITIONAL:
// uRound only blends the tip MASK towards the full envelope (1 = no tip
// texture, still clipped to the tip square) — it does not restore a
// radial-only footprint. The engine always binds uRound = 0.
export const liftFS = `${HEADER}
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
uniform sampler2D uTip;
uniform float uAspect, uRadius, uAmount, uTipAspect, uRound;
uniform float uTipRotation;
uniform vec2 uPoint, uAxis;
void main(){
  vec2 p = vUv - uPoint; p.x *= uAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  q.y /= uTipAspect;
  // quick 261116-inu: rotate the sampled UV only; the discard and the radial
  // envelope keep the unrotated q.
  float a = uTipRotation;
  vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  if (abs(q.x) > 1.0 || abs(q.y) > 1.0) discard;
  float t = texture(uTip, clamp(tq * 0.5 + 0.5, 0.0, 1.0)).r;
  float f = uAmount * exp(-pow(dot(q, q), 2.0)) * mix(t, 1.0, uRound);
  o0 = vec4(f);
  o1 = vec4(f);
}`;

// quick 261117-tq7 (spec 09 law 3): the deposit's own footprint mask, shared by
// the two Body-cover shaders. It is stampFS's mask law VERBATIM — the tip
// texture sampled in rotated tip space, the dry re-threshold, the per-dab
// jitter slice and the paper-tooth gate — so the erase can never cover more or
// less than the paint the same dab lands. Outside the tip square it returns 0
// (no discard: the ink cover's full-document ping-pong relies on the identity
// value there).
const FOOTPRINT_MASK = `
uniform sampler2D uTip, uPaper;
uniform float uAspect, uRadius, uTipAspect, uRound, uGrain, uGrainThr;
uniform float uRough, uJitter, uTipRotation;
uniform vec2 uPoint, uAxis;
float footprintMask(){
  vec2 p = vUv - uPoint; p.x *= uAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  q.y /= uTipAspect;
  float a = uTipRotation;
  vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  if (abs(q.x) > 1.0 || abs(q.y) > 1.0) return 0.0;
  float e0 = fract(sin(dot(uPoint, vec2(12.9898, 78.233))) * 43758.5453);
  float e1 = fract(e0 * 63.7264 + 0.37);
  vec2 uv = clamp(tq * 0.5 + 0.5 + (vec2(e0, e1) - 0.5) * uJitter, 0.0, 1.0);
  float t = texture(uTip, uv).r;
  // The deposit's LOW cut without its hard edge: a dry brush thresholds the tip
  // at roughness * 0.45 with a 0.02 ramp, and a cover must start erasing at
  // the same alpha (never below it: that is where the paint is absent, and an
  // erase there compounds to paper-white over a stroke's overlapping dabs).
  // The ramp is WIDE on purpose: the underlayer survives partway up the tip's
  // alpha, which is the transition the rim needs, instead of a hard cut at the
  // dab's contour. A 1-in-1-out threshold here is what carved the scalloped
  // dab edges and the white specks through textured tips.
  float th = uRough * 0.45;
  float ramp = smoothstep(th, th + 0.5, t);
  float round = 1.0 - smoothstep(0.15, 1.0, dot(q, q));
  float f = mix(ramp, round, uRound);
  // Soften the tip square's cull: the deposit may stop at |q| = 1, but an erase
  // that stops on the same hard line draws the dab's contour. Fading the cover
  // out before the cull leaves the underlayer mixing at the outermost rim.
  f *= 1.0 - smoothstep(0.82, 1.0, max(abs(q.x), abs(q.y)));
  float h = texture(uPaper, vUv).g;
  return f * mix(1.0, smoothstep(uGrainThr - 0.08, uGrainThr + 0.08, h), uGrain);
}`;

// The Body cover's multiplicative factor. Drawn with ZERO / ONE_MINUS_SRC_COLOR
// into `fixed`, into `relief` (uShape = 0, the delivered coverAmount x
// RELIEF_ERODE law) and into the pre-stroke snapshot (uShape = 1), so settled,
// mobile and cached paint all lose exactly the fraction the dab's paint hides.
//
// quick 261117-tq7 (rev 4): with uShape = 1 the erase is ALPHA-shaped —
// `1 - exp(-uDensity * m)`, where uDensity is the optical density of this
// dab's own deposit at full mask (`-ln(1 - layer opacity)`, pigment-scaled).
// Across overlapping dabs the product of (1 - f) is exp(-uDensity * SUM m),
// i.e. the underlayer is attenuated by exactly the accumulated absorbance the
// deposit adds — additive in density, never a union of masks. A textured tip
// reads a different tip slice per dab (the same jitter stampFS uses), so the
// old linear law's union erased every pixel SOME dab covered while the
// deposit's sum left the other dabs' texture gaps bare: paper-white streaks
// through dry-brush paint. The alpha law cannot outrun the sum of the paint,
// and on the tip's semi-transparent rim the underlayer survives in proportion
// — the old/new mix the edge needs.
export const bodyCoverFS = `${HEADER}${FOOTPRINT_MASK}
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
uniform float uAmount, uDensity, uShape;
void main(){
  float m = footprintMask();
  float f = uAmount * mix(m, 1.0 - exp(-uDensity * m), uShape);
  o0 = vec4(f);
  o1 = vec4(f);
}`;

// SPIKE 001 — the coverage composite's SOURCE term. The rev-4 order was
// "erase the underlayer by f, then add the per-dab deposit d"; this model
// composites the paint film over the underlayer instead:
//
//   ink <- ink * (1 - a) + C * a        (the caller attenuates first)
//   a   = coverAmount * (1 - exp(-uDensity * footprintMask))
//
// C is the pigment's MASSTONE coefficient vector (concentration 1), so the
// colour saturates at the chosen pigment instead of accumulating: overlapping
// dabs are idempotent, red over blue converges to red, and nothing drifts
// toward the sum of both absorptions (black). Coverage uDensity is PIGMENT-
// INDEPENDENT (the medium's paint volume), so a near-white pigment covers as
// fully as a black one.
//
// Blended with ONE / ONE: after the caller's attenuation draw the destination
// is ink*(1-a), and this adds C*a. o1's alpha is the dab's scattering S, which
// is deposited additively (never multiplied by the coverage a) to keep the
// delivered veil — but it MUST ride the footprint mask like stampFS's own
// o1 = uColor1 * f. The additive blend writes every pixel of the scissor rect,
// so an unmasked S deposits the dab's whole veil as a square over the paint
// around the dab (the display reads B.a as Kubelka-Munk scatter, so the square
// reads as brightness on neighbouring strokes).
export const coverDepositFS = `${HEADER}${FOOTPRINT_MASK}
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
uniform vec4 uColor0, uColor1;
uniform float uAmount, uDensity;
void main(){
  float m = footprintMask();
  float a = uAmount * (1.0 - exp(-uDensity * m));
  o0 = uColor0 * a;
  o1 = vec4(uColor1.rgb * a, uColor1.a * m);
}`;

// quick 261228-moi: the Watercolor reveal's coverage deposit (Body > 0) —
// derived from coverDepositFS. The dab's own alpha a = uAmount * (1.0 -
// exp(-uDensity * m)) stays the image's alpha; the photo pair is sampled at
// vUv behind the presence gate; o1's 4th lane is 0.0 (no scatter); NO
// printPress factor; the shipped footprintMask / a computation is
// byte-identical and so is the shipped coverDepositFS.
const COVER_DEPOSIT_PHOTO_UNIFORMS = 'uniform float uAmount, uDensity;\nvoid main(){';
const COVER_DEPOSIT_PHOTO_UNIFORMS_PHOTO =
  'uniform float uAmount, uDensity;\nuniform sampler2D uPrintA;\nuniform sampler2D uPrintB;\nvoid main(){';
const COVER_DEPOSIT_PHOTO_OUTPUT = '  o0 = uColor0 * a;\n  o1 = vec4(uColor1.rgb * a, uColor1.a * m);';
const COVER_DEPOSIT_PHOTO_OUTPUT_PHOTO =
  '  float photoPresence = step(1.0 / 255.0, texture(uPrintB, vUv).a);\n' +
  '  o0 = texture(uPrintA, vUv) * (a * photoPresence);\n' +
  '  o1 = vec4(texture(uPrintB, vUv).rgb * (a * photoPresence), 0.0);';
export const coverDepositPhotoFS = coverDepositFS
  .replace(COVER_DEPOSIT_PHOTO_UNIFORMS, () => COVER_DEPOSIT_PHOTO_UNIFORMS_PHOTO)
  .replace(COVER_DEPOSIT_PHOTO_OUTPUT, () => COVER_DEPOSIT_PHOTO_OUTPUT_PHOTO);

// SPIKE 001 — the coverage channel. Composited with ONE / ONE_MINUS_SRC_ALPHA:
//   cover <- a + cover * (1 - a)
// the union of every dab's coverage. 2026-11-21: the display no longer reads
// it (mode 4's alpha is darkness-only, matching the committed sheet), so the
// channel now feeds deposition, erode and the wet gate — never opacity.
//
// 64-20 — the deposit is deliberately UNGATED. The plan's film-coherence law
// is the TRANSPORT gate in `advectCoverFS` ("the deposit is already clean"),
// and the census is closed at the capture boundary by `coverClearFS`, where
// the FINAL film is known. A deposit gate would have read the dab's own
// TRANSIENT film — the ink it is still laying down, with the fixed layer
// already eroded — and measured a partially-covered sheet as paper-white
// mid-stroke: on white-over-blue the Body-60 partial cover (a legitimate
// 0.08 gain over the pigment's own darkness) collapsed to zero. So the union
// keeps its committed write, and the clearance is the one place the exported
// coverage is cleared where the finished film reads paper-white.
export const coverMaskFS = `${HEADER}${FOOTPRINT_MASK}
layout(location=0) out vec4 o0;
uniform float uAmount, uDensity;
void main(){
  float m = footprintMask();
  o0 = vec4(uAmount * (1.0 - exp(-uDensity * m)));
}`;

// 64-20 decision A — the capture-time clearance. The two gates above stop
// coverage from being CLAIMED or TRANSPORTED onto paper-white film; this third
// inclusion of the SAME FILM_PRESENCE snippet closes the census by
// construction. At the capture/export boundary only — Engine.readback's
// pigment path, never displayFS's interactive output — a texel whose FINAL
// film still reads paper-white on the scan's own 8-bit grid exports ZERO
// coverage alpha. The clear is BINARY: where the presence is exactly 0 the
// alpha is zeroed, and everywhere else the display's own bytes pass through
// unchanged — not a scale, so no surviving texel's alpha or pigment moves,
// and the export's un-premultiply can never re-derive a colour. RGB is never
// rebuilt: `src.rgb` is carried verbatim (at alpha 0 the F1 premultiplied
// contract already makes it invisible).
//
// The clear is scoped to texels that actually carry COVERAGE (`cov > 0`), the
// only texels that ever claimed a coverage-raised alpha (SPIKE 001's mode-4
// term, retired 2026-11-21 — display alpha is darkness-only now). With
// cov == 0 the exported alpha is the pigment's own faint darkness, not a
// coverage claim: a paper-white film bounds `1 - min(rgb)` at 15/255 — far
// below the census's 0.5 alpha line — so such a texel can never be a census
// texel, and clearing it would only move Body-0 pigment bytes the MED-20
// identity law keeps exact. Every counted texel is coverage-bearing, so the
// census still closes by construction.
export const coverClearFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uSrc, uPaper, uCover;
${FILM_PRESENCE}
void main(){
  vec4 src = texture(uSrc, vUv);
  float p = filmPresence(vUv);
  float cov = texture(uCover, vUv).x;
  float cleared = (p < 0.0001 && cov > 0.0) ? 1.0 : 0.0;
  o0 = vec4(src.rgb, src.a * (1.0 - cleared));
}`;

// ============================================================
//  64-21 (SPIKE 002) — the per-bristle carrier, shader F (§3.1):
//  pickup/refill equilibrium, load depletion, thirst, travel, wet gate.
//
//  Reservoir layout (all three attachments are 1 × 256 RGBA16F, row =
//  bristle index; the engine keeps them in a NEAREST ping-pong pair so the
//  read-modify-write pass can sample the old value):
//    attachment 0  carried absorbance coefficients 0..3
//    attachment 1  carried absorbance coefficients 4..6 + carried alpha (.a)
//    attachment 2  (load, across, seed, valueJitter)
//  The shape texture is a static 1 × 256 RGBA16F uploaded at every stroke
//  start:
//    (radiusScale, touchReach, loadRate, spare)
//
//  NOT in this fragment, by scope: `uWetMode` and the last-touch sampler
//  (`uTimes`/`uNow`/`uWetSeconds`) belong to 64-24 — the proxy mode
//  `wetness = wet * coverage` is the only mode this plan ships. The gather
//  deposit (§3.2–§4.5) is 64-22's, below.
//
//  NOTE: the spike declared `uSheetAspect` but never read it; it is not
//  declared here (an unread uniform is optimized out and could not be bound).
//  The GATHER does read it — its across coordinate is aspect-corrected.
// ============================================================
const BRISTLE_NOISE = `
uint pcg(uint v){
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float hash21(vec2 c){
  uint x = uint(int(c.x));
  uint y = uint(int(c.y));
  return float(pcg(x + pcg(y))) / 4294967295.0;
}
float hash11(float c){ return float(pcg(uint(int(c)) + 1013904223u)) / 4294967295.0; }
// 64-23: the 2D member of the same family — §4.4's grainHeight samples it in
// two coordinate systems (brush-local streaks and screen-space tooth/cloud).
float valueNoise(vec2 p){
  vec2 cell = floor(p);
  vec2 f = p - cell;
  vec2 blend = f * f * (3.0 - 2.0 * f);
  float bottom = mix(hash21(cell), hash21(cell + vec2(1.0, 0.0)), blend.x);
  float top = mix(hash21(cell + vec2(0.0, 1.0)), hash21(cell + vec2(1.0, 1.0)), blend.x);
  return mix(bottom, top, blend.y);
}
float noise1(float v){
  float cell = floor(v);
  float f = v - cell;
  float blend = f * f * (3.0 - 2.0 * f);
  return mix(hash11(cell), hash11(cell + 1.0), blend);
}
// touchOf (app.js): pressure vs a bristle's contact threshold.
float touchOf(float reach, float pressure){ return smoothstep(reach, reach + 0.08, pressure); }
// §5.3 — the contact law is SHARED by the carrier (§3.1) and the gather: the
// rim share of the wobble (a quarter at the centre, the full amount at the
// edge) and the per-bristle wobble itself, along the stroke. One declaration,
// so the two fragments cannot drift.
float bristleRimShare(float across){ return 0.25 + 0.75 * smoothstep(0.45, 1.0, abs(across)); }
float bristleContact(float alongPx, float seed, float streakLen){
  return noise1(alongPx / max(streakLen * 0.7, 1.0) + seed * 2048.0 + 0.5) - 0.5;
}
`;
// 64-22: the shared texture helper — exported because the carrier and the
// gather both sample the same four 1 × 256 textures; one `bristleTex`, with
// the same `1 × 256` clamp, in both.
export const BRISTLE_TEXTURES = `
uniform sampler2D uPaintA;   // carried absorbance coefficients 0..3
uniform sampler2D uPaintB;   // carried absorbance coefficients 4..6 + carried alpha
uniform sampler2D uState;    // (load, across, seed, valueJitter)
uniform sampler2D uShape;    // (radiusScale, touchReach, loadRate, spare)
uniform float uCount;
vec4 bristleTex(sampler2D t, int idx){ return texelFetch(t, ivec2(0, clamp(idx, 0, 255)), 0); }
`;

// ============================================================
//  261119-pod (D-28 revised) — THE PRE-DAB SNAPSHOT (§3.3).
//
//  The reference's §3.3 smear reads the canvas it is about to write
//  (`carried = mix(carried, canvas, clamp(smear, 0, 0.8))`) — a compute
//  read-modify-write. WebGL2 cannot sample the attachment it draws into, so
//  the engine copies the canvas ONCE per dab into this scratch pair and the
//  gather consumers read the snapshot instead of the live targets. The copy
//  runs after `touch(rect)` and before the first deposit draw, gated on
//  Pickup > 0.
//
//  TWO attachments, exactly the coefficient layout the consumers need:
//    attachment 0 = inkA + fixedA            (absorbance coefficients 0..3)
//    attachment 1 = (inkB + fixedB).rgb      (coefficients 4..6)
//                  with texture(uCover, uv).x in .a — the COVER alpha, the
//                  reference's `canvas.a`; the scatter channel is never a
//                  wetness gate (§3.4's correction).
//  Five sources on units 0-4, no gather, no clock: one cheap copy.
// ============================================================
export const bristleCanvasFS = `${HEADER}
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;
uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uCover;
void main(){
  oA = texture(uInkA, vUv) + texture(uFixedA, vUv);
  vec3 b = (texture(uInkB, vUv) + texture(uFixedB, vUv)).rgb;
  oB = vec4(b, texture(uCover, vUv).x);
}`;

// One invocation per bristle (gl_FragCoord.y = bristle index). Runs before the
// dab's deposit and writes only the reservoir pair — no document target.
//   §3.1 thirst = 0.15 + 2.4 * smoothstep(0.35, 0.9, fract(seed * 7.31))
//   §3.1 pickup = clamp(pickupRate * thirst * travel * wet * touch, 0, 0.75)
//   §3.1 refill = clamp(refillRate * travel * load, 0, 1)
//   §3.1 carried = mix(carried, canvas, pickup); carried = mix(carried, pigment, refill)
//   §3.1 load -= depletion * loadRate * travelledPx * touch * (0.35 + 0.65 * pressure)
//   §3.1 load += pickup * 0.25
// §3.4 wetness: mode 1 (the shipped law, 64-24 / D-24) reads the last-touch
// field's age on the VIRTUAL clock; mode 0 keeps 64-21's existing-channel
// PROXY (`wet * coverage`) as the recorded A/B control only. `uTimes` is the
// exact-float last-touch pair's read half — the reservation 64-21 made.
export const bristleCarrierFS = `${HEADER}${BRISTLE_NOISE}${BRISTLE_TEXTURES}
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;
layout(location=2) out vec4 oC;
uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uWet, uCover;
uniform vec2 uPoint;
uniform vec2 uAxis;          // across axis (unit, doc frame)
uniform float uRadius;       // half-width in doc heights
uniform float uTravel;       // distance moved since the last dab, in brush widths
uniform float uTravelPx;     // the same distance in document texels
uniform vec2 uSheet;         // document size in px — sizes the §3.1 tap step
uniform float uPressure;
uniform float uPickupRate;
uniform float uRefillRate;
uniform float uDepletion;    // load lost per document texel travelled
uniform vec4 uPigmentA;      // palette absorbance 0..3
uniform vec3 uPigmentB;      // palette absorbance 4..6
uniform float uPigmentStep;  // 1 on a pigment step pass (261227-ikj UAT): carried <- pigment
uniform vec4 uLevelA;        // basis level coefficients 0..3 — a flat band offset
uniform vec3 uLevelB;        // basis level coefficients 4..6
uniform float uAlongPx;
uniform float uStreakLen;
uniform float uRimContact;
uniform sampler2D uTimes;    // the last-touch field's read half (R32F, D-24)
uniform float uNow;          // SECONDS on the virtual clock — never a wall clock
uniform float uWetSeconds;   // the paint's tack time (params.wetSeconds, >= 1)
uniform int uWetMode;        // 1 = the shipped timestamp law; 0 = the A/B proxy
uniform float uBodyFloor;    // the Body-0 cover ceiling (BRISTLE_BODY_ALPHA_FLOOR 0.5)
uniform float uBlend;        // 1 on a Blend dab (261226-qeu): pigment-free Medium stroke

// The canonical seven coefficients: attachment A carries c0..c3 (its .a is a
// real coefficient, not spare) and attachment B.rgb carries c4..c6. The old
// pack dropped c3 and duplicated c4 into its slot; it made the same-paint
// cosine score ~0.97, so a little of the brush's own paint leaked through the
// gate (visible as density at Pickup 100).
vec4 canvasAt(vec2 uv){
  return texture(uInkA, uv) + texture(uFixedA, uv);
}
vec3 canvasAtB(vec2 uv){
  vec4 ib = texture(uInkB, uv) + texture(uFixedB, uv);
  return ib.rgb;
}
// §3.4: mode 1 is the shipped law (D-24) — the texel's age from the
// last-touch field, on the virtual clock, gated by the PAINT's own coverage,
// exactly the reference's exp(-age/wetSeconds) * canvas.a. uCover IS that
// paint alpha: bristleCoverFS writes it on every bristle dab, and
// BRISTLE_BODY_ALPHA_FLOOR (0.5) keeps it live at Body 0 — measured on the
// 1080 sheet at Body 0 as cover max 0.500 / mean 0.184. The scatter channel
// (inkB.a + fixedB.a) is not paint alpha: measured max 0.000 at Body 0 and
// max 0.042 at Body 100. 4e6b974e1 gated on that dead channel, so wet was
// always 0 at the canonical Body 0 and Pickup had no effect at any value;
// this restores the cover channel (261119-pod).
// 261119-pod FIX 1: the raw cover tops at the FLOOR at Body 0, so a bristle
// could load at most half the reference's canvas.a and smear parity produced
// no drag (11.35 deg against the reference's 173.48). The READ is normalised
// by the gate's own ceiling; the display law (cover <- cover·(1-a) + floor·g·a)
// is unchanged, so Body still owns opacity. Same normalisation as the
// gather's Lever-1 wetAt, so carrier and deposit cannot disagree.
// Mode 0 is 64-21's proxy retained ONLY as the recorded A/B control.
float wetAt(vec2 uv){
  if (uWetMode == 1) {
    float age = max(uNow - texture(uTimes, uv).r, 0.0);
    return exp(-age / max(uWetSeconds, 1.0)) * clamp(texture(uCover, uv).x / uBodyFloor, 0.0, 1.0);
  }
  return texture(uWet, uv).x * texture(uCover, uv).x;
}

void main(){
  int idx = int(gl_FragCoord.y);
  vec4 state = bristleTex(uState, idx);
  vec4 paintA = bristleTex(uPaintA, idx);
  vec4 paintB = bristleTex(uPaintB, idx);
  vec4 shape = bristleTex(uShape, idx);
  float across = state.y;

  // The bristle's own position and the §3.1 three-tap sample.
  // The reference samples ±1.5 device px along the stroke and AVERAGES colour
  // and wetness across the taps (sampleCanvas). Taking the colour from the
  // centre tap alone meant a bristle only ever saw the paint it had just laid
  // down, so Pickup could never drag the colour beside or ahead of the stroke.
  vec2 pos = uPoint + uAxis * (across * uRadius);
  vec2 dir = vec2(-uAxis.y, uAxis.x);
  vec2 tapUv = dir * (1.5 / max(uSheet, vec2(1.0)));
  // 2026-11-20 (the artist's colour-blend regression): lift is decided by
  // COLOUR, never by AGE. The touch pass stamps uNow over the whole dab, so a
  // continuous stroke always sits on its own fresh stamps — a "paint older
  // than this stroke" gate can never be true live and Pickup died at every
  // value ("no more color blend"). Taps are weighted by their cover alpha,
  // so bare paper lifts nothing, and the same-colour gate below owns the
  // own-paint case (the yellow-goes-green report). A different colour always
  // lifts: the wet-on-wet drag.
  float a0 = texture(uCover, pos - tapUv).x;
  float a1 = texture(uCover, pos).x;
  float a2 = texture(uCover, pos + tapUv).x;
  float w0 = a0;
  float w1 = a1;
  float w2 = a2;
  float wSum = w0 + w1 + w2;
  // With no covered tap the target stays the carried colour (a no-op mix)
  // and canvasAlpha stays 0, closing liftGate.
  vec4 canvasA = paintA;
  vec3 canvasB = paintB.rgb;
  float canvasAlpha = 0.0;
  if (wSum > 1e-4){
    canvasA = (canvasAt(pos - tapUv) * w0 + canvasAt(pos) * w1 + canvasAt(pos + tapUv) * w2) / wSum;
    canvasB = (canvasAtB(pos - tapUv) * w0 + canvasAtB(pos) * w1 + canvasAtB(pos + tapUv) * w2) / wSum;
    canvasAlpha = wSum * (1.0 / 3.0);
  }
  float liftGate = smoothstep(0.55, 0.85, clamp(canvasAlpha / uBodyFloor, 0.0, 1.0));
  // 2026-11-20 (the artist's live repeat): an OLDER stroke of the SAME paint
  // is still a lift, and in this engine's spectral space lifting your own
  // colour is not neutral — it re-deposits the film's attenuated spectrum and
  // the Body KM display reads it as green. The gate compares the canvas to
  // the BRUSH'S PALETTE PIGMENT, not to the carried colour: the carried mix
  // drifts toward the canvas as it drags, so a carried-side gate shut itself
  // off partway (the artist's "not totally"). Same paint (cosine >= 0.99 at
  // every coverage, attenuation is a scalar) is never lifted; any different
  // paint lifts at full strength for the whole overlap.
  float own2 = dot(uPigmentA, uPigmentA) + dot(uPigmentB, uPigmentB);
  float can2 = dot(canvasA, canvasA) + dot(canvasB, canvasB);
  float cross7 = dot(uPigmentA, canvasA) + dot(uPigmentB, canvasB);
  float samePaint = cross7 / sqrt(max(own2 * can2, 1e-8));
  // The ramp's top is ~1.0 by construction: own paint's canvas is the same
  // spectral DIRECTION at every coverage, so the cosine sits at fp16's 1.0.
  // 0.975..0.995 blocks that outright while letting a contact-band texel that
  // is at least ~20 % the other paint lift at full strength (a 10 % dash still
  // reads ~0.997 and stays blocked — the cosine cannot separate those, and
  // the strict side is the artist's yellow-goes-green report).
  liftGate *= 1.0 - smoothstep(0.975, 0.995, samePaint);
  float wet = (wetAt(pos - tapUv) + wetAt(pos) + wetAt(pos + tapUv)) * (1.0 / 3.0);
  // 261226-qeu: the Blend stroke carries the canvas colour everywhere — the
  // wetness gate is forced open so the carrier always picks up.
  wet = mix(wet, 1.0, uBlend);

  // §3.1 contact threshold with rim noise — §5.3's shared contact law
  // (bristleRimShare + bristleContact from BRISTLE_NOISE); the gather's
  // per-bristle touch reads the SAME pair, so the carrier and the deposit
  // can never disagree about which bristles are in contact.
  float touch = touchOf(
    shape.y + bristleContact(uAlongPx, state.z, uStreakLen) * bristleRimShare(across) * uRimContact,
    uPressure);

  float thirst = 0.15 + 2.4 * smoothstep(0.35, 0.9, fract(state.z * 7.31));
  float pickup = clamp(uPickupRate * thirst * uTravel * wet * touch * liftGate, 0.0, 0.75);
  // 261226-qeu: first-dab canvas seed — the Blend stroke starts from the
  // canvas colour (uTravel is 0 on the first dab).
  if (uBlend > 0.5 && uTravel <= 0.0) pickup = 1.0;
  float refill = clamp(uRefillRate * uTravel * state.x, 0.0, 1.0);

  vec4 carriedA = mix(paintA, canvasA, pickup);
  vec3 carriedB = mix(paintB.rgb, canvasB, pickup);
  float carriedAlpha = mix(paintB.a, canvasAlpha, pickup);
  // The refill target is the palette pigment at this bristle's value jitter
  // (state.w) — §3.1's brush.rgb * bristle.state.w. The reference multiplies
  // LINEAR LIGHT, so in the absorbance basis the jitter is the flat band
  // offset -ln(state.w) through the level coefficients (the same law the
  // stroke-start upload applies): a raw multiply by state.w scales the
  // spectral shape and, sign inverted, lays a pale lane along the film.
  float level = -log(state.w);
  carriedA = mix(carriedA, uPigmentA + uLevelA * level, refill);
  carriedB = mix(carriedB, uPigmentB + uLevelB * level, refill);
  carriedAlpha = mix(carriedAlpha, 1.0, refill);
  // 261227-ikj UAT round 1: a pigment STEP (an auto-color re-sample / a
  // colorStops boundary) recharges the carried paint outright. The refill
  // rate is the tank law — the Medium record's Refill 0 never refills, so
  // the step must not ride it — and a step is not a tank refill: the load
  // keeps its own evolution below. The per-bristle value jitter (state.w)
  // rides the same flat-band offset the stroke-start seed uploads.
  if (uPigmentStep > 0.5) {
    carriedA = uPigmentA + uLevelA * level;
    carriedB = uPigmentB + uLevelB * level;
    carriedAlpha = 1.0;
  }

  float load = state.x - uDepletion * shape.z * uTravelPx * touch * (0.35 + 0.65 * uPressure);
  load = clamp(load + pickup * 0.25, 0.0, 1.0);

  oA = carriedA;
  oB = vec4(carriedB, carriedAlpha);
  oC = vec4(load, across, state.z, state.w);
}`;

// ============================================================
//  64-22 (SPIKE 002) — THE GATHER (§3.2, §4.1, §4.4, §4.5, §5.1).
//
//  One law, included by every consumer, so they can never diverge:
//  `bristleDepositFS` (the ink deposit) and `bristleCoverFS` (the one
//  coverage write). A consumer is a `${HEADER}${BRISTLE_GATHER}`
//  composition; a third consumer is a delivery-law amendment, not an
//  implementation choice (D-29).
//
//  `gatherBristle(uv)` returns the five NEAREST bristles' ink-weighted
//  values, averaged IN COEFFICIENT SPACE — the engine's seven absorbance
//  coefficients plus alpha, never RGB. The reference's §3.3 RGB smear IS
//  ported (261119-pod, D-28 revised) as the same operation in the engine's
//  units: each consumer carries its gathered coefficients toward the pre-dab
//  snapshot (`bristleCanvasFS`) by `clamp(pickup·wet·hash, 0, 0.8)` — ONE
//  `smearWeight` helper, inside `if (uSmear > 0.0)` so Pickup 0 never
//  samples the snapshot. The gather's own `wetAt` reads the snapshot's COVER
//  alpha with the carrier's exact arithmetic shape (`uTimes` age on the
//  virtual clock), so the two gates cannot drift:
//    §4.1 radius   = max(radiusScale · spacing · uRadius · uSheet.y, 0.8 px)
//    §5.1 profile  = (1 − offset²)²
//    §5.3 touch    = touchOf(touchReach + contact · rim · uRimContact, pressure)
//    §4.3 broken   = mix(1, smoothstep(0.3, 0.7, streak), dryness · uHairs)
//    §5.4 landed   = smoothstep(landing, landing + 0.12, strokeDist/halfWidth)
//    §3.2 ink      = profile · min(load·1.5, 1) · touch · broken · landed
//    carried       = Σ ink·value / Σ ink, none when Σ ink ≤ 1e-4
//    §4.5 body     = mix(wide/5 · presence, local, uHairs)
//    §4.5 presence = min(profileSum/0.5, 1), local = inkSum/max(profileSum, 0.5)
//    §4.4 height   = grainHeight(uv·uSheet, uAxis) — streaks + tooth + cloud
//    §4.4 threshold = uGrain · (1 − height) − 0.25
//    §5.5 coverage = body · (0.3 + 0.7·pressure) · dryEdge
//    §6   softness = uSoftness (the reference's 0.09, never Feather-driven)
//         and the Studio-only radial fade that thins the carried film (§5.6)
//
//  64-23 extends this ONE snippet — never a second copy — with §4.3's
//  dryness streak, §5.3's rim contact noise, §5.4's landing ramp, §5.5's
//  dry edge and §6's 1.2 paper-tooth grain-height trio. `uGrain` here is
//  §6's `BRISTLE_GRAIN` (1.2), NOT the stroke's Brush.grain: the brush's
//  grain stays in the footprint mask and the dab's own dryness. Every
//  number with a §6 name arrives as a uniform from `bristles.ts`.
// ============================================================

const FEATHER_CLOUD = `
// Spec 11 (2026-11-26f, the artist's cloud ruling): a natural FRACTAL cloud —
// four octaves of the same value noise, each rotated and offset so the lattice
// never lines up and no axis-aligned squares survive, normalised to 0..1. The
// feather noise's body break-up rides THIS, not a thresholded paper tooth: a
// tooth cut hard reads pixelised, a cloud changes over a brush-relative
// distance and reads organic. The caller samples it in document space.
float cloudNoise(vec2 p){
  float v = 0.0;
  float a = 0.5;
  vec2 q = p;
  for (int i = 0; i < 4; i++) {
    v += a * valueNoise(q);
    q = vec2(q.x * 2.03 - q.y * 0.71, q.x * 0.71 + q.y * 2.03) + 37.13;
    a *= 0.5;
  }
  return v / 0.9375;
}
// 2026-11-26h (the artist's three-scale ruling): THREE FIXED document scales
// mixed into ONE field — 20 px, 60 px and 200 px across (each a four-octave
// fractal). The scales are in DOCUMENT pixels, not brush-relative: a big brush
// resolves all three (so it reads as one broad wash with medium and fine
// structure inside it) while a small brush only resolves the fine one. Same
// field at every size, different amount of it visible — which is why a
// brush-relative scale made 40 and 200 look identical.
float cloudMix(vec2 css){
  float fine   = cloudNoise(css / 20.0 + 19.0) * 2.0 - 1.0;
  float medium = cloudNoise(css / 60.0 + 71.0) * 2.0 - 1.0;
  float broad  = cloudNoise(css / 200.0 + 133.0) * 2.0 - 1.0;
  return fine * 0.40 + medium * 0.33 + broad * 0.27;
}
`;
// ============================================================
//  THE GATHER GENERATOR (Spec 11, the identity gate — 2026-11-27).
//
//  Adding code to a program shifts the driver's codegen by ~1 LSB even when
//  the new block never runs. The law therefore ships as a PERMUTATION from
//  this ONE generator:
//    * `extended = false` — the NEUTRAL gather, literally the pre-change
//      source: no cloud, no law uniforms, no reshuffled statement. The
//      engine runs it at rest and for every slider value at or below 20.
//    * `extended = true`  — the law-bearing gather (cloud + falloff + front).
//  The rest of the program is the same text in both variants, so they can
//  never drift.
// ============================================================
export function bristleGatherSource(
  extended: boolean,
  surface = false,
  corner = false,
  offset = false,
  base = false,
): string {
  // The law fragments live INSIDE the generator — one source, two variants.
// Spec 11 — the law's uniforms, declared ONLY by the extended variant.
  const FEATHER_LAW_UNIFORMS = `// Spec 11 (feather noise): the artist's two knobs. The falloff reuses the
// shipped 2^(2b-1) shape (the tested twin edgeFalloffExponent is its only
// source — no second table); the noise is a THRESHOLD break-up whose front
// rides the silhouette and whose body carve rides the three-scale cloud.
uniform float uFeatherFalloff;       // the opening shape bias (0..1, 0.5 shipped)
uniform float uFeatherNoise;         // the DRIVEN break-up amount (0..1, 0 below slider 20)
uniform float uFeatherNoiseAnchor;   // 1 at the VISUAL edge (BRISTLE_LAYER_EDGE — the Edge-transparency span)
uniform float uFeatherNoiseLift;     // the front's threshold rise at slider 100 (LIFT)
uniform float uFeatherEdgeClean;     // the shipped edge raggedness scale (0 at slider 0, 1 from 20 up)
`;
// Spec 11 — the law's statements, kept out of the neutral variant. The
// featherShift below the falloff branch is PRE's statement VERBATIM in BOTH
// variants (a hoisted temporary moved the driver's codegen by ~1 LSB); the
// falloff branch, the edge-clean scale, the rim calm and the noise block are
// the new expressions.
  const FEATHER_LAW_BODY = `  // Spec 11 — Feather falloff: ONE shape language. The shipped 2^(2b-1) bias
  // (the tested twin edgeFalloffExponent is its single source) shapes the rim
  // opening. Falloff 50 is the shipped opening: pow(x, 1.0) is not guaranteed
  // exact, so the neutral branch skips it outright.
  // Amendment A2 (2026-11-26): the line above the branch is PRE's statement
  // VERBATIM — no hoisted temporary; a temporary moved the driver's codegen by
  // 1 LSB and broke byte identity at sizes 12 / 40 / 200.
  if (uFeatherFalloff != 0.5) {
    featherShift = uFeather * uFeatherShift
                 * pow(smoothstep(featherStart, uFeatherEdge, lateral), exp2(2.0 * uFeatherFalloff - 1.0));
  }
  // The artist's re-index (2026-11-27k): slider 0 is a CLEAN edge. The
  // shipped Feather raggedness above is scaled to zero there and restored
  // by slider 20 — where the engine also selects the NEUTRAL program, so
  // the default render stays byte-identical to the delivered base. Above
  // 20 the weight is exactly 1 and the break-up owns every change.
  featherShift *= uFeatherEdgeClean;
  // Spec 11 — Feather noise is a THRESHOLD break-up (artist rulings
  // 2026-11-27e/f/g, re-indexed 2026-11-27k, re-shaped 2026-11-28): the mark
  // keeps the brush's ORIGINAL footprint at every slider value. The lateral
  // front rides the silhouette at full drive, and the strong erosion is a
  // threshold AMPLITUDE rise applied across the WHOLE interior — ragged
  // full-depth holes and specks distributed out to the original footprint.
  // It is still threshold-only: every texel is inked at full carried paint or
  // open paper, never a depth fade (a depth fade wrote the measured pale
  // lane). The cloud is the natural three-scale field (20/60/200 px) at the
  // document scale. The lateral coordinate is the SAME one Edge transparency
  // uses (0 on the centre line, 1 at the VISUAL edge, uFeatherNoiseAnchor =
  // BRISTLE_LAYER_EDGE).
  // The re-index's clean state (2026-11-27k): slider 0 calms the rim's paper
  // tooth to the F0 profile (the same smoothstep rimCalm rides), so the clean
  // edge follows the smooth bristle silhouette instead of the grain speckle.
  // From slider 20 up the scale is 1, max() keeps rimCalm, and the shipped rim
  // — micro texture included — is untouched.
  float rimClean = max(rimCalm, (1.0 - uFeatherEdgeClean) * smoothstep(0.45, 0.75, lateral));
  float height = mix(grainHeight(css, uAxis), 0.5, rimClean);
  // Gated by uFeather, so Feather 0 is inert; drive 0 makes the block dead.
  if (uFeatherNoise * uFeather > 0.0) {
    float uN = clamp(lateral / uFeatherNoiseAnchor, 0.0, 1.0);
    // The shipped shift IS the base look's raggedness. The noisy front may
    // only REMOVE paint from it, never add (the max() below).
    float shippedShift = featherShift;
    // The drive runs 0 at slider 20 to 1 at slider 100. The front's BASE
    // target (0.88) keeps the shipped rim geometry the artist approved; its
    // FULL target is the silhouette, so raising the slider never pulls the
    // front inward — the three-scale wobble only turns the rim ragged there
    // (2026-11-28: the old inward collapse shrank the mark to a fraction of
    // the brush width, which the artist rejected). uN is clamped to 1, so a
    // front at or above 1.04 removes nothing in that column.
    float pen = mix(0.88, 1.00, uFeatherNoise);
    float wobble = cloudMix(css);
    float front = pen + wobble * 0.30;
    // The front is SOFTENED across ±0.04 uN (~4 px at Size 120): a hard cut
    // read pixelised, while a graded threshold lets the paper tooth break
    // the band (artist ruling 2026-11-27k) with the three-scale character
    // intact.
    float envelope = smoothstep(front - 0.04, front + 0.04, uN);
    // A CONTAINED scatter (artist ruling 2026-11-27f): just outside the front
    // the removal weakens, so isolated specks survive there instead of a clean
    // cut - the loose fray of fn-pen4, but held to a thin band so it never
    // sprays far from the mark.
    featherShift += uFeather * uFeatherNoiseLift * envelope;
    // LOST SPECKS around the front (artist ruling 2026-11-27f): a narrow band
    // straddling the front, perforated by the fine cloud, so a little paint
    // detaches there like fn-pen4 — contained to the rim band, never sprayed
    // far from the mark (the body perforation is the carve term below).
    float band = exp(-pow((uN - (front - 0.07)) / 0.11, 2.0));
    float spray = clamp(max(cloudMix(css * 3.1 + 23.0), 0.0) * 14.0, 0.0, 1.3);
    featherShift += uFeather * uFeatherNoiseLift * band * spray;
    // BODY CARVE (artist rulings 2026-11-28, re-tuned the same day): the
    // break-up at full drive is DENSE, FINE perforation across the whole
    // body — a network of small holes, never a narrower mark, never a
    // smooth straight core, never a few big bites. A fourth sampling of the
    // SAME three-scale cloud at 2.5x the document scale (finer features,
    // offset so its holes stay independent of the front's wobble), gated by
    // the DRIVE (0 at slider 20), so the body is solid at the base and
    // perforates as the slider rises. Threshold only: a carved texel is open
    // paper, never a paler deposit. The rim taper (0 from uN 0.90) keeps the
    // carve off the last sliver of the silhouette the footprint law protects
    // — the rim is frayed by the front terms above instead. The 0.72 keeps
    // the holes SMALL and dense (the body stays a connected network); a
    // higher amplitude breaks the mark into islands.
    float carve = clamp(cloudMix(css * 2.5 + 89.0) * 4.0 + 0.5, 0.0, 1.0)
               * (1.0 - smoothstep(0.70, 0.90, uN));
    featherShift += uFeather * uFeatherNoiseLift * uFeatherNoise * carve * 0.72;
    // SPIKES (artist ruling 2026-11-27g): sparse peaks of a SLOW field. The
    // peaks cancel the front erosion, so the base shape is not cut there; it
    // is bulged and frayed into chunks instead. Sparse because only the top
    // of the slow field fires.
    float spikeField = cloudMix(css * 0.8 + 41.0);
    float spike = smoothstep(0.10, 0.34, spikeField);
    float reach = mix(0.12, 0.40, uFeatherNoise);
    featherShift -= uFeather * uFeatherNoiseLift * envelope * 0.90 * spike;
    featherShift -= uFeather * spike * reach;
    // The re-index's footprint law (2026-11-27k): the chip terms may cancel
    // the erosion and the shipped raggedness all the way to the base
    // silhouette, but the noisy mark may never paint BEYOND it. The floor is
    // the shipped shift, so every chip stays inside the base mark — no
    // outward fibers or spikes — while the footprint keeps its full width.
    featherShift = max(featherShift, shippedShift);
  }
`;
  // Solid Bristle Q2 (261206-dui): the GATHER arm of the one calibration-
  // delivery rule — the gather constants are RUNTIME uniforms (the display
  // constants stay interpolated into the generated display text). The tooth
  // operand reads the sheet's REAL paper.g through uPaper and maps it into
  // the procedural tooth band with the two uniforms; the rimClean mix is
  // PRESERVED, so the feather-edge clean gesture stays live for bristle-solid.
  // ONLY the tooth operand changes — the streak/cloud bands, the rimClean
  // definition and the threshold consumer are the extended bytes verbatim.
  const SOLID_HEIGHT = `  float paperH = clamp((texture(uPaper, css / uSheet).g - uSolidToothLo)
                     / max(uSolidToothHi - uSolidToothLo, 1e-4), 0.0, 1.0);
  float bury = 0.0;
  if (uBurialOn > 0.5) {
    float tPrev         = (uHasReliefRead > 0.5) ? texture(uReliefRead, uv).r : 0.0;
    float buryFromFilm  = smoothstep(0.05 * uSolidBurialThick, uSolidBurialThick, tPrev);
    float edgeMask      = 1.0 - smoothstep(0.40, 0.78, lateral);
    float interiorMask  = smoothstep(0.35, 0.75, body) * edgeMask;
    float buryPress     = smoothstep(0.25, 0.60, uPressure);
    float buryGain      = clamp(uReliefPressure, 0.0, 1.0);
    float buryFromPress = (buryGain <= 0.5 ? 2.0 * buryGain * buryPress : buryPress + (2.0 * buryGain - 1.0) * (1.0 - buryPress)) * interiorMask;
    bury = max(buryFromFilm, buryFromPress);
  }
  float height = mix(paperH, 0.5, max(rimClean, bury));`;
  // The surface-only declarations (emitted as the empty string otherwise).
  const SOLID_GATHER_UNIFORMS = surface
    ? `
uniform sampler2D uPaper;    // the sheet's tooth (paper.g, document channel)
uniform float uSolidToothLo; // Solid Bristle Q2: paper.g -> tooth band low
uniform float uSolidToothHi; // Solid Bristle Q2: paper.g -> tooth band high
// 261222-fhh Law 1: deposit burial — the texel's previous relief thickness
// (direct path: pre-dab reliefRead snapshot; layer path: liveReliefEq), on
// texture unit 13 (the free unit). uBurialOn switches the WHOLE burial block
// off (surface response && Emboss > 0 && Replace > 0) so Emboss 0 / Replace 0
// gathers stay byte-identical.
uniform sampler2D uReliefRead; // unit 13: previous relief thickness (R)
uniform float uHasReliefRead;  // 1 when uReliefRead holds a valid sheet
uniform float uBurialOn;       // 1 = surface response && Emboss > 0 && Replace > 0
uniform float uSolidBurialThick; // the current Medium response's T_bury
uniform float uReliefPressure; // 261225-gdd: the burial ramp's pressure→thickness gain (engine-clamped 0..1)
// Solid Bristle corrective (261206-gjh): the study stamp's contact threshold.
// The bundled and imported masks are full 512² squares, so the sampler reads
// the whole U/V square; alpha is culled <= 0.004 and deposited through
// smoothstep(uTipAlphaLo, uTipAlphaHi).
uniform float uTipAlphaLo;
uniform float uTipAlphaHi;
// 2026-12-07: 1 only for the Solid Bristle family's own study-derived crops
// (isStudyTipTexture) — they keep the stroke-anchored sampling. Every other
// bound tip samples in the SAME local stroke frame on the cumulative arc
// (2026-12-08, the curve fix): a dab-frame sampler juts across the width on
// curves instead of continuing the tip's streaks. Blur PRE-FILTERS the mask
// (a mip-LOD bias on the uploaded chain — not a smear of the applied paint);
// Sampling multiplies the along-stroke REPETITION of the chip (the artist's
// definition, UAT 2026-12-08); Motion blur is the engine's directional layer
// blur (deposit-time, not a gather arm). All three default 0 and their panel
// sliders are 0..100 exponential.
uniform float uTipStudyRibbon;
uniform float uTipBlur;       // Blur row, 0..1000 internal: tip pre-blur mip bias (1000 caps at LOD 7.2, where the stamp stays visible)
uniform float uTipSample;     // Sampling row, panel 0..10000: along-repeat multiplier, clamped to 5000 here (one chip cycle; 0 = one chip per diameter)
uniform float uTipMotionBlur; // Motion blur row, 0..1000: scales the stroke layer's directional blur reach (bound for the panel; no gather arm)`
    : '';
  // The extended body with the tooth operand swapped on the surface arm only.
  const featherBody = surface
    ? FEATHER_LAW_BODY.replace('  float height = mix(grainHeight(css, uAxis), 0.5, rimClean);', SOLID_HEIGHT)
    : FEATHER_LAW_BODY;
  // The neutral gather's height statement, at its PRE position (before the
// Feather comment block) — the extended variant moves it below featherShift.
  const NEUTRAL_HEIGHT = `  float height = mix(grainHeight(css, uAxis), 0.5, rimCalm);
`;
  // Solid Bristle corrective (261206-gjh): the spike-012 study's stamp law
  // replaces tipMask on the SURFACE gather alone (the bristle-solid response),
  // so every other brush keeps the anchored / dab-space laws byte-identically.
  // 2026-12-07 (the artist's rulings, final): the study sampler is scoped to
  // the Solid Bristle family's own crops (uTipStudyRibbon, bound from
  // isStudyTipTexture) — they keep the SHIPPED 261203-h8x stroke-anchored
  // frame (stroke axis, the along-stretch that follows the brush size, the
  // analytic curvature correction), LOD 0, the upright texel mapping (V
  // drives the mask's X, the along arc its Y) and the study contact
  // threshold. Every OTHER bound tip — a Wootha footprint, a machine-library
  // import — samples the SAME stroke-anchored cumulative arc in the chip's
  // strip orientation (2026-12-08, the curve fix; this comment's older
  // dab-space claim was stale), and since the 2026-12-11 v6 recurrence it
  // carries the SAME turn-angle span as the study arm — one formula, both
  // arms; the artist's failing strokes were an imported chip on this arm.
  // It keeps its own rows (Blur / Sampling, the recorded rotation) and its
  // roughness re-threshold.
  const STUDY_TIP_MASK_PATTERN = /float tipMask\(vec2 uv\)\{[\s\S]*?\n\}/;
  const STUDY_TIP_MASK = `// 2026-12-08 (UAT): one upright texel read for every non-study tip — the
// chip keeps its strip orientation (x = across the stroke, y = the arc) and
// the recorded uTipRotation rotates the read in that same tip space, so a
// rotated library entry keeps the orientation it shows in the strip. Blur
// biases the mask's mip LOD, so it filters the chip BEFORE it stamps; 0 is
// the raw LOD-0 read.
float tipTap(float across01, float along01, vec2 jitter){
  vec2 tq = vec2(across01 - 0.5, 0.5 - along01);
  float a = uTipRotation;
  tq = vec2(tq.x * cos(a) - tq.y * sin(a), tq.x * sin(a) + tq.y * cos(a));
  float lod = clamp(uTipBlur, 0.0, 1000.0) * 0.0072;
  return textureLod(uTip, clamp(tq + 0.5 + jitter, 0.0, 1.0), lod).r;
}
float tipMask(vec2 uv){
  vec2 p = uv - uPoint;
  p.x *= uSheetAspect;
  if (uTipStudyRibbon > 0.5) {
  // The Solid Bristle family crops sample in the STROKE's own frame
  // (uTipStrokeAxis), never the brush-rotated dab frame: a follow/fixed
  // angle, pen tilt or angle jitter must not fan the lanes into a per-dab
  // stencil.
  vec2 qs = vec2(dot(p, uTipStrokeAxis), dot(p, vec2(-uTipStrokeAxis.y, uTipStrokeAxis.x))) / uRadius;
  // Curvature correction: the dab-normal across over-reads the pixel's true
  // across at its own arc by kappa*(along)^2/2; the term is proportional to
  // the radius, so big brushes keep the same lanes.
  float acrossX = qs.x - 0.5 * uTipCurvature * qs.y * qs.y * uRadius;
  // Stroke-anchored along axis: qs.y*hw = dab - arc, so the dab-invariant arc
  // length is uAlongPx - qs.y*hw. One tip height spans 2*uTipAlongStretch
  // half-widths (the 261203 thread regime; it follows the brush size through
  // hw), so a square swatch repeats along the stroke instead of shrinking into
  // a per-dab stencil.
  float hw = max(uHalfWidthPx, 1.0);
  float alongPx = uAlongPx - qs.y * hw;
  float along = (alongPx / hw) / max(uTipAlongStretch, 1e-3);
  // Upright axis mapping (2026-12-07): across drives the mask's X, the arc
  // drives its Y — the chip keeps the orientation it has in the chip strip.
  // No phase offset is drawn (261206-q3u): one path / size / direction paints
  // one motif at any hand pace or pressure, and the stroke frame above
  // already anchors the sampler spatially.
  float u = along * 0.5 + 0.5;
  float v = acrossX * 0.5 + 0.5;
  if (v < 0.0 || v > 1.0) return 0.0;
  // Foreshortening (2026-12-11): every dab stamps the comb at full width in
  // its own stroke frame, so through a high-rotation apex the union of the
  // rotated combs leaves the outer lanes uncovered — a radial fan of hairs
  // outside the stroke band. The across span narrows toward the centerline by
  // the turn angle over one brush radius (|uTipCurvature| * uRadius), which
  // the stroke frame already carries: identity at zero turn (0.5 is the
  // shipped v ∈ [0, 1] domain), never widens, and the tip foreshortens toward
  // the extreme angle instead of fanning.
  float span = 0.5 / (1.0 + abs(uTipCurvature) * uRadius);
  if (abs(v - 0.5) > span) return 0.0;
  // The corrected across alone cannot bound the tip's WORLD width through an
  // apex (2026-12-11 recurrence): the curvature correction shifts the admitted
  // band by up to (|κ|·r)/2 at the chip's along ends, so at a sharp reversal
  // the outer lanes still reach the dab's rim and the union of the rotated
  // dabs leaves a fan of straight hairs outside the stroke band. The same
  // turn-angle span bounds the raw across too — the tip's own width
  // foreshortens toward the extreme angle; identity at zero turn (span 0.5
  // covers the shipped radius-normalized across qs.x ∈ [-1, 1]).
  float vw = qs.x * 0.5 + 0.5;
  if (abs(vw - 0.5) > span) return 0.0;
  // LOD 0: the porous alpha must survive (no mip pre-averaging). The mask is
  // stored image-order top-down and uploaded row-flipped, so the image's TOP
  // sits at t = 1: the along arc walks the image top-to-bottom and V walks
  // its left-to-right.
  float t = textureLod(uTip, vec2(v, 1.0 - fract(u)), 0.0).r;
  return smoothstep(uTipAlphaLo, uTipAlphaHi, t);
  }
  // Every other tip samples in the LOCAL STROKE frame on the cumulative ARC
  // (2026-12-08, the curve fix — the Solid Bristle crops' construction). The
  // dab's own along axis rotates per dab, so a dab-frame smear juts across
  // the width on curves instead of continuing the tip's streaks (UAT); the
  // arc coordinate uAlongPx - qs.y*hw is dab-invariant and follows any curve,
  // and the curvature term corrects the across. All three rows default 0 =
  // the shipped one-chip-per-diameter raw look:
  //   Blur PRE-FILTERS the chip itself (tipTap's mip bias on the uploaded
  //   chain) — a soft stamp, never a smear of the applied paint.
  //   Sampling unions shifted FULL-SIZE reads along the ARC (S1, the
  //   artist's pick 2026-12-08 — the motion row's MAX mechanism at a phase
  //   dose): 0 keeps the shipped one-chip cadence, and the range runs to
  //   5000 where the taps span one full chip cycle and merge into continuous
  //   paint (the panel band is 0..10000; values above 5000 saturate here). The chip is never
  //   stretched (the stretch smeared the motif into streaks) nor
  //   phase-shifted per dab.
  //   Motion blur left the mask entirely (2026-12-08, round 3): the engine's
  //   stroke layer convolves the PAINT along each dab's travel direction
  //   (STROKE_LAYER_MOTION); no gather arm reads uTipMotionBlur.
  // Orientation (2026-12-08, UAT with the artist's text tip): the chip keeps
  // its STRIP orientation — texcoord x = the across (the mask's X spans the
  // brush width), texcoord y = the arc (the chip's rows repeat along the
  // stroke). The dab frame is dropped (no fan on curves) but the recorded
  // uTipRotation still applies through tipTap, so a rotated entry keeps its
  // orientation. Every tap reads through tipTap; the motion taps shift the
  // ARC coordinate only.
  vec2 qs = vec2(dot(p, uTipStrokeAxis), dot(p, vec2(-uTipStrokeAxis.y, uTipStrokeAxis.x))) / uRadius;
  float acrossX = qs.x - 0.5 * uTipCurvature * qs.y * qs.y * uRadius;
  float hw = max(uHalfWidthPx, 1.0);
  float alongPx = uAlongPx - qs.y * hw;
  float u = (alongPx / hw) * 0.5 + 0.5;
  float v = acrossX * 0.5 + 0.5;
  if (v < 0.0 || v > 1.0) return 0.0;
  // Foreshortening (2026-12-11, the v6 recurrence): the SAME span the study
  // arm carries — every surface-response tip stamps the full comb in its own
  // stroke frame, so through a high-rotation apex the outer lanes survive as
  // a radial fan outside the stroke band (the artist's failing strokes were
  // an imported chip HERE, on the non-study arm). One formula, both arms;
  // identity at zero turn (0.5 is the shipped v ∈ [0, 1] domain), never
  // widens, no new uniform. The raw across is bounded too: the curvature
  // correction alone shifts the admitted band by up to (|κ|·r)/2 at the
  // chip's along ends, which reaches the dab's rim on a reversal.
  float span = 0.5 / (1.0 + abs(uTipCurvature) * uRadius);
  if (abs(v - 0.5) > span) return 0.0;
  float vw = qs.x * 0.5 + 0.5;
  if (abs(vw - 0.5) > span) return 0.0;
  float e0 = fract(sin(dot(uPoint, vec2(12.9898, 78.233))) * 43758.5453);
  float e1 = fract(e0 * 63.7264 + 0.37);
  vec2 sj = (vec2(e0, e1) - 0.5) * uJitter;
  // Motion blur moved to the ENGINE's stroke layer (2026-12-08, round 3 — the
  // real directional blur): the layer film is convolved along the per-dab
  // travel direction (STROKE_LAYER_MOTION), so the tip mask carries NO motion
  // arm. The retired chain only re-read the mask at shifted arc coordinates —
  // density, never a smear of the paint.
  float t = tipTap(v, fract(u), sj);
  float t2 = t;
  // Sampling (S1): densify along the ARC with shifted full-size taps — the
  // motion row's MAX mechanism at a phase dose; the chip is never stretched.
  // 0 = the shipped one-chip cadence; 5000 unions a full chip cycle.
  float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;
  float sMax = max(tipTap(v, fract(u + sDose * 0.1667), sj),
    max(tipTap(v, fract(u + sDose * 0.3333), sj),
      max(tipTap(v, fract(u + sDose * 0.5), sj),
        max(tipTap(v, fract(u + sDose * 0.6667), sj),
          max(tipTap(v, fract(u + sDose * 0.8333), sj),
            tipTap(v, fract(u + sDose), sj))))));
  t2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));
  float th = uRough * 0.45;
  return smoothstep(th, th + 0.5, t2);
}`;
  // v6.4 (2026-12-11, the artist's direction after the v6.3 UAT): the corner
  // tip fade. The residual wedge at an abrupt corner is the chip's HARD
  // along-end — the mask rows flush to the texture's top/bottom edge (the
  // artist's imported chip included: row-mean ~35 with content at y = 0/511,
  // while the across edges fade over ~180 px) — exposed where the mitered
  // corner union pokes past the elbow. Only dabs the corner seal ADOPTED
  // stamp with uTipCornerFade = 1; on those, the non-study arm dissolves the
  // chip's along-ends with the feather law's own three-scale document cloud,
  // so the exposed geometry reads as a natural dry-brush taper. The text
  // exists ONLY in this corner permutation: the shipped surface gather keeps
  // its exact bytes (adding an inert block shifts the driver's codegen by
  // ~1 LSB), and the scripted feed never carries a nonzero dose — quiet
  // paths, replay, bake and export are byte-identical by construction.
  const TIP_CORNER_FADE_UNIFORMS = `uniform float uTipCornerFade; // the corner-sealed dab's end-dissolve dose (1 on adopted dabs, else 0)
uniform float uTipCornerBand; // the dissolve's reach from each along end, fraction of one chip cycle (bristles.ts)
`;
  const TIP_CORNER_FADE_BODY = `  // v6.4 corner tip fade — anchored at the DOCUMENT pixel (uv * uSheet,
  // the same field the feather law rides), deterministic, threshold-only,
  // and it can only REMOVE coverage (a multiply on the mask value).
  if (uTipCornerFade > 0.0) {
    float endD = min(fract(u), 1.0 - fract(u));
    float wob = cloudMix(uv * uSheet + 53.0);
    float fray = smoothstep(0.0, uTipCornerBand, endD + wob * uTipCornerBand * 2.0);
    t2 *= mix(1.0, fray, uTipCornerFade);
  }
`;
  const STUDY_TIP_MASK_CORNER = `${TIP_CORNER_FADE_UNIFORMS}${STUDY_TIP_MASK}`.replace(
    '  float th = uRough * 0.45;',
    () => `${TIP_CORNER_FADE_BODY}  float th = uRough * 0.45;`,
  );
  // quick 261213-tpo (UAT follow-up rev 2): the TIP OFFSET sampler. The
  // ENGINE schedules the offset dabs (L1: one first-contact impression at
  // offset 0; one dab per tipOffset x 2 x hw of travel above 1 — the dry
  // remainder of a period is simply no dab), so this permutation has exactly
  // ONE job: the IMPRESSION. Every surviving dab stamps the WHOLE tip in the
  // DAB frame (the reference dab-space law: aspect squash, uAxis frame, the
  // roughness re-threshold) through tipTap, so Tip blur still pre-filters the
  // chip. A footprint-sized impression — never a stretched chip, never a
  // stroke-arc slice. The UAT report that shaped this rev: the arc window
  // painted the chip's "SUG"/"EMPTY" halves split along a stroke instead of
  // whole footprint stamps with paper between, which is what "impressions
  // spaced N x the diameter" means to the artist. The mask is identical for
  // offset 0 and offset 2..N; the engine never compiles these bytes at the
  // shipped offset 1.
  const STUDY_TIP_MASK_OFFSET = STUDY_TIP_MASK.replace(
    STUDY_TIP_MASK_PATTERN,
    `float tipMask(vec2 uv){
  vec2 p = uv - uPoint;
  p.x *= uSheetAspect;
  // The WHOLE tip, dab frame: one footprint-sized impression per offset dab.
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  q.y /= max(uTipAspect, 1e-3);
  // The footprint's own along coordinate, for the corner fade's end-dissolve.
  float u = 0.5 - q.y * 0.5;
  float t = tipTap(0.5 + q.x * 0.5, u, vec2(0.0));
  float t2 = t;
  float th = uRough * 0.45;
  return smoothstep(th, th + 0.5, t2);
}`,
  );
  const STUDY_TIP_MASK_OFFSET_CORNER = `${TIP_CORNER_FADE_UNIFORMS}${STUDY_TIP_MASK_OFFSET}`.replace(
    '  float th = uRough * 0.45;',
    () => `${TIP_CORNER_FADE_BODY}  float th = uRough * 0.45;`,
  );
  const source = `${BRISTLE_NOISE}${extended ? FEATHER_CLOUD : ''}${BRISTLE_TEXTURES}
uniform vec2 uPoint;
uniform vec2 uAxis;          // across axis (unit, doc frame)
uniform float uRadius;       // half-width in doc heights
uniform float uSheetAspect;  // document width / height
uniform vec2 uSheet;         // document size in texels${SOLID_GATHER_UNIFORMS}
uniform float uPressure;
uniform float uGrain;        // §4.4 §6 paint.grain (BRISTLE_GRAIN 1.2), not Brush.grain
uniform float uSoftness;     // the reference's band (0.09), never Feather-driven
uniform float uFeather;      // studio Feather 0..1: the mark's edge law
uniform float uFeatherReach; // fraction of the silhouette the threshold opens over
uniform float uFeatherEdge;  // silhouette radius, in nominal footprint units
uniform float uFeatherCap;   // leading end cap, fraction of the radius (all Feathers)
uniform float uFeatherMin;   // the threshold shift's start anchor, fraction of the silhouette
uniform float uFeatherShift; // the rim threshold rise at F100 (BRISTLE_FEATHER_SHIFT)
${extended ? FEATHER_LAW_UNIFORMS : ''}uniform float uTakeoffShift; // the leading frontier's threshold rise (BRISTLE_TAKEOFF_SHIFT)
uniform float uCapGain;      // the along-cap fade's gain (BRISTLE_CAP_GAIN)
uniform float uDrySpeed;     // the Dry slider, 0..1
uniform float uDryCapFloor;  // the end cap's share at Dry 0
uniform float uDryCapFull;   // the Dry value where the cap reaches full width
uniform float uAlongPx;      // cumulative distance along the stroke, doc texels
uniform float uStrokeDistPx; // the same cumulative distance for the landing ramp
uniform float uHalfWidthPx;  // the dab's half-width in doc texels
uniform float uStreak;       // §6 paint.streak (BRISTLE_STREAK 0.9)
uniform float uStreakLen;    // §6 paint.streakLength (BRISTLE_STREAK_LENGTH 18)
uniform float uStreakShare;  // §6 streakShare (BRISTLE_STREAK_SHARE 0.15)
uniform float uRimContact;   // §6 rimContact (BRISTLE_RIM_CONTACT 0.45)
uniform float uHairs;        // §6 hairs (BRISTLE_HAIRS 0.45)
uniform float uDryEdge;      // §6 dryEdge (BRISTLE_DRY_EDGE 0.35)
uniform float uLanding;      // §6 paint.landing (BRISTLE_LANDING 1.6)
// 261119-pod — the §3.3 smear. The snapshot pair (attachment 0 =
// coefficients, attachment 1 = coefficients + COVER alpha) and the
// last-touch field are the smear's inputs; uSmear IS the Pickup global
// (1:1), and the two ceilings travel as uniforms from bristles.ts.
uniform sampler2D uSnapA;
uniform sampler2D uSnapB;
// 261126 (edge-leg, Law 2): the STROKE LAYER's own previous film (its two ink
// attachments), the smear's reference on the layer arm. The sheet path never
// samples them (uSmearSmooth 0); bindGather still binds a complete sampler set.
uniform sampler2D uPrevA;
uniform sampler2D uPrevB;
// 261126 (edge-leg, Law 2): the layer's accumulated FILM OPACITY (layerFilm's
// cover attachment). The layer arm attenuates the under by its own
// transmittance 1 - cover, the exact analogue of the sheet path's per-dab
// fixed <- fixed * (1 - a) — and the same weight the stroke-end merge uses
// to attenuate the sheet under the stroke. The sheet path never samples it.
uniform sampler2D uPrevCover;
uniform sampler2D uTimes;    // the last-touch field's read half (R32F, D-24)
uniform float uNow;          // SECONDS on the virtual clock — never a wall clock
uniform float uWetSeconds;   // the paint's tack time (params.wetSeconds, >= 1)
uniform float uSmear;        // the Pickup global, 0..1 (D-A: one knob, two laws)
uniform float uSmearPeriodPx;// §3.3 hash cell (BRISTLE_SMEAR_PERIOD_PX 6)
uniform float uSmearCap;     // §3.3 clamp (BRISTLE_SMEAR_CAP 0.8)
// 261126 (edge-leg): 1 on the STROKE LAYER's programs only — it selects the
// hash's mean (see smearWeight) AND the layer's own smear reference: its
// previous film PLUS the under at its own transmittance, amplified to
// 1 - cover_L^1.5 so the partial-cover fringe's smoothed film keeps the
// under's pigment (the sheet path's per-dab under decay, Law 2,
// bristleDepositFS). 0 keeps the sheet law's hash verbatim.
uniform float uSmearSmooth;
// 2026-11-26 (the artist's big-brush smoothing): 0..1 — the canonical-Size
// blend onto the smooth smear arm above Size 200 px. The hash's 6-px cells
// read as pixelation on big brushes; the mean keeps the tuned pickup drag.
uniform float uSmearSmoothBig;
// 2026-11-26 (the same smoothing on the stroke's cap): 0..1 — above Size
// 200 px the cap alpha blends to a smooth ramp; the per-hair stagger and the
// hard ramp edge read as a pale cap line on big brushes.
uniform float uCapBlurBig;
// 261126-rov: the seeded interior displacement (quick 261126-rov). BODY — a
// three-octave Perlin fBm extending the gather's run lookup (the dark
// bristle-run bands). Per-stroke seeded and stroke-anchored; the Pickup gate
// keeps Pickup 0 byte-identical. The pickup/blend colour lines carry NO
// field of their own (the artist's live ruling): their lookup is the body
// lattice's g.nearest, so they follow the runs without micro displacement.
uniform float uDisplaceAmp;
uniform vec2 uDisplaceCells;
uniform vec2 uDisplaceSeed;
uniform vec2 uDisplaceRim;
// 2026-11-28 (the Fibers section): the DRAWN bristle trellis. Three
// proportions, 0..1; 0 on every arm leaves the shipped mark untouched.
// uLevelA/uLevelB are the flat-band basis level — the same direction the
// carrier's per-bristle value jitter uses — so the value arm shifts a lane's
// lightness without inventing a second colour law.
uniform float uFiberLine;    // continuous per-bristle absorbance lanes
uniform float uFiberCell;    // per-bristle × 6-px along-cell absorbance lanes
uniform float uFiberValue;   // per-bristle pigment-value lanes
uniform vec4 uLevelA;
uniform vec3 uLevelB;
uniform float uBodyFloor;    // the Body-0 cover ceiling (BRISTLE_BODY_ALPHA_FLOOR 0.5)
uniform vec4 uPigmentA;      // the brush's palette absorbance 0..3 (same-paint gate)
uniform vec3 uPigmentB;      // the brush's palette absorbance 4..6
// Post-UAT 2026-11-19 (GAP-4) — the texture tip composes with the gather
// instead of disabling the engine. uTipMix is 0 for a bristle brush with no
// textureId, so every recorded untextured bristle stroke keeps its exact
// law; with a texture tip bound it is 1 and tipMask multiplies the gather's
// coverage.
uniform sampler2D uTip;
uniform float uTipAspect;
uniform float uTipRotation;
uniform float uRough;
uniform float uJitter;
uniform float uTipMix;
// quick 261203-h8x: the textured-tip law's arm. 0 = the shipped dab-space tip
// (the expressions below run verbatim); 1 = the stroke-anchored along axis.
uniform float uTipStrokeAnchored;
// Spike 008's thread regime: one tip height spans 2·uTipAlongStretch half-widths.
// L=1 is the "short flat dashes" handoff regime; the workbench's smooth threads
// were measured at L≈100–300 (default 150). Fixed constant — no new UI.
uniform float uTipAlongStretch;
// The stroke's own normal (unit, doc frame), bound independently of the dab
// angle: the anchored tip samples in this frame so a brush rotation, pen tilt
// or angle jitter never fans its lanes. Only tipMask reads it; the footprint,
// emboss and bristle laws keep uAxis.
uniform vec2 uTipStrokeAxis;
// The stroke's turning rate (1/doc heights). On a curve the dab normal at the
// dab's arc differs from the pixel's; the across offset is over-read by
// κ·(along offset)²/2, a per-dab step that grows with the brush radius. The
// tip-only correction below cancels it (κ·r ∝ the brush size).
uniform float uTipCurvature;
// 2026-11-20 (the artist's pen end block): 1 when this dab is a catch-up
// impression — the pointer stopped, so no next dab follows to cover its
// trailing half. Its cap must fade BOTH halves; a running dab (0) keeps the
// leading-only cap so overlapping dabs never thin the stroke's core.
uniform float uEndCap;

// The tip mask, sampled in the SAME rotated tip space footprintMask
// (FOOTPRINT_MASK) uses: the aspect squash, the recorded rotation, the
// per-dab jitter slice keyed on uPoint, and the long roughness ramp (a dry
// brush re-thresholds the tip). It is a MULTIPLIER on the gather's coverage
// — the tip says WHERE the dab lands, the gather says HOW MUCH — so the
// engine and a texture tip compose instead of one replacing the other.
float tipMask(vec2 uv){
  vec2 p = uv - uPoint;
  p.x *= uSheetAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  if (uTipStrokeAnchored < 0.5) {
    // The shipped dab-space law, byte-identical: the aspect squash, the
    // recorded rotation, the per-dab jitter slice keyed on uPoint.
    q.y /= max(uTipAspect, 1e-3);
    float a = uTipRotation;
    vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
    float e0 = fract(sin(dot(uPoint, vec2(12.9898, 78.233))) * 43758.5453);
    float e1 = fract(e0 * 63.7264 + 0.37);
    vec2 suv = clamp(tq * 0.5 + 0.5 + (vec2(e0, e1) - 0.5) * uJitter, 0.0, 1.0);
    float t = texture(uTip, suv).r;
    float th = uRough * 0.45;
    return smoothstep(th, th + 0.5, t);
  }
  // The tip samples in the STROKE's own frame (uTipStrokeAxis), not the
  // brush-rotated dab frame: a follow/fixed angle, pen tilt or angle jitter
  // rotates q per dab and shears the lanes into a fan on curves.
  vec2 qs = vec2(dot(p, uTipStrokeAxis), dot(p, vec2(-uTipStrokeAxis.y, uTipStrokeAxis.x))) / uRadius;
  // Curvature correction (tip only): the dab-normal across over-reads the
  // pixel's true across at its own arc by κ·(along)²/2. Cancel it here; the
  // term is proportional to the radius, so big brushes keep the same lanes.
  float acrossX = qs.x - 0.5 * uTipCurvature * qs.y * qs.y * uRadius;
  // Stroke-anchored along axis: qs.y·hw = dab − arc, so the dab-invariant arc
  // length is uAlongPx − qs.y·hw. (The shipped fiber laws use '+': 2·dab − arc.)
  float hw = max(uHalfWidthPx, 1.0);
  float alongPx = uAlongPx - qs.y * hw;
  // The thread regime: one tip height spans 2·L·hw px, pushing the tip's own
  // along repeat out of the stroke. L=1 repeats every 2·hw — the dash/projector
  // regime the artist rejected; the workbench's smooth lanes are L≈100–300.
  float along = (alongPx / hw) / max(uTipAlongStretch, 1e-3);
  // Per-stroke phase, not the per-dab hash. Across is bounded (inscribed disc);
  // along is free.
  vec2 suv = vec2(
    acrossX * 0.5 + 0.5 + (fract(uDisplaceSeed.x * 0.1131) - 0.5) * 0.10,
    along * 0.5 + 0.5 + fract(uDisplaceSeed.y * 0.0773));
  float t = texture(uTip, fract(suv)).r;
  float th = uRough * 0.45;
  return smoothstep(th, th + 0.5, t);
}

// §3.4 / §3.3 — the gather's OWN wetness law: the carrier's pinned arithmetic
// shape, read off the pre-dab snapshot's COVER alpha (attachment 1's .a,
// the reference's canvas.a). Unconditional: the gather has ONE law, so no
// A/B mode rides it.
float wetAt(vec2 uv){
  float age = max(uNow - texture(uTimes, uv).r, 0.0);
  // 261119-pod (Lever 1): the snapshot's cover alpha IS the reference's
  // canvas.a, but a Body-0 stroke tops out at BRISTLE_BODY_ALPHA_FLOOR
  // (cover <- cover·(1−a) + 0.5·g.alpha·a), so the raw term gates the drag at
  // half the reference's weight — measured: smear mean 0.22 / p90 0.39 / never
  // at the 0.8 cap, against the reference's 0.44 / 0.80 / 10 % capped.
  // Normalising by the floor restores the reference's ~1.0 interior wetness
  // WITHOUT changing the layer alpha the smear reads: Body still owns opacity.
  return exp(-age / max(uWetSeconds, 1.0)) * min(texture(uSnapB, uv).a / uBodyFloor, 1.0);
}

// §3.3 — the reference's per-pixel drag weight (pickup · wet · hash21 of the
// nearest bristle and the along-stroke 6 px cell), clamped to the shipped
// cap. alongPx is the PIXEL's along coordinate (uAlongPx + q.y · the dab
// half-width), exactly like the reference's distanceAlong, so there is no
// dab-constant divergence. ONE declaration: the deposit and the coverage
// write both call it, and only ever inside the uSmear > 0 guard.
//
// 261126 (edge-leg): uSmearSmooth = 1 on the STROKE LAYER's programs only,
// and it also selects the layer's reference: its own previous film plus the
// under at the layer's transmittance 1 - cover_L (bristleDepositFS). The
// sheet law re-reads the pre-dab canvas every dab, so
// its hash field diffuses over the stroke; a layer whose reference was the
// untouched sheet made the hash a canvas-stationary per-bristle/per-6-px FIELD
// in its accumulated film — the artist's pickup mosaic (measured: layer chroma
// std 22.4 / 3x3 high-pass 13.4 against the same scene at Pickup 0: 4.5 /
// 1.0). The smooth arm returns the hash's own mean under the same clamp,
// E[min(k·h, cap)] for h uniform: k/2 below the cap and
// cap − cap²/(2k) above it, so the tuned mean drag (Pickup 100 at the
// crossing) is PRESERVED while the per-texel variance collapses to the smooth
// fields (wet, k) that legitimately vary. The sheet path keeps the hash
// verbatim (uniform 0), byte-identical.
float smoothSmearMean(float k, float cap){
  if (k <= 0.0 || cap <= 0.0) return 0.0;
  if (k <= cap) return k * 0.5;
  return cap - (cap * cap) / (2.0 * k);
}
float smearWeight(int nearest, float alongPx, float wet){
  float k = uSmear * wet;
  float raw = clamp(k * hash21(vec2(float(nearest), floor(alongPx / uSmearPeriodPx))), 0.0, uSmearCap);
  // max(): the layer arm's full-smooth law plus the sheet's big-brush blend
  // (uSmearSmoothBig, 0 at <=200 px) — one mix, no second law.
  return mix(raw, smoothSmearMean(k, uSmearCap), max(uSmearSmooth, uSmearSmoothBig));
}

// §4.4 — the paper tooth as a threshold, in TWO coordinate systems:
//  - streaks: brush-local, rotated to the stroke normal — grooves that follow
//    the stroke (11 px / 3 px across, 0.75 / 1.9 along);
//  - tooth: screen/CSS space, isotropic — the physical tooth of the paper;
//  - cloud: screen/CSS space, low frequency — absorbency variation.
// The mix weights are streakShare vs (0.65 − streakShare), with the tooth
// fixed at 0.35, so the three bands sum to exactly one weight.
float grainHeight(vec2 css, vec2 normal){
  vec2 tangent = vec2(-normal.y, normal.x);
  vec2 local = vec2(dot(css, tangent), dot(css, normal));
  float streaks = valueNoise(vec2(local.x / 11.0, local.y * 0.75)) * 0.65
                + valueNoise(vec2(local.x / 3.0, local.y * 1.9)) * 0.35;
  float tooth = valueNoise(css * 1.3) * 0.55 + valueNoise(css * 0.45 + 17.0) * 0.45;
  float cloud = valueNoise(css * 0.12 + 41.0) * 0.45
              + valueNoise(css * 0.05 + 83.0) * 0.33
              + valueNoise(css * 0.02 + 7.0) * 0.22;
  return streaks * uStreakShare + tooth * 0.35 + cloud * (0.65 - uStreakShare);
}

// 261126-rov: classic 2D Perlin gradient noise on the shared hash family —
// a random gradient per lattice corner (the two hashes give the gradient's
// components, offsets the classic 37/17 and 71/53 pairs), quintic fade and a
// bilinear mix. The raw output peaks near ±0.55; the x1.8 normalises it to
// ~±1 so the displacement amplitude reads as a fraction of the half-width.
// No loops, no pow (the bristle fragments ban it), deterministic per seed.
vec2 perlinGrad(vec2 cell){
  return vec2(hash21(cell + vec2(37.0, 17.0)), hash21(cell + vec2(71.0, 53.0))) * 2.0 - 1.0;
}
float perlinNoise2(vec2 p){
  vec2 cell = floor(p);
  vec2 f = p - cell;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n00 = dot(perlinGrad(cell), f);
  float n10 = dot(perlinGrad(cell + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float n01 = dot(perlinGrad(cell + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float n11 = dot(perlinGrad(cell + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return 1.8 * mix(mix(n00, n10, u.x), mix(n01, n11, u.x), u.y);
}
// The body field's octave mix (the artist's large/medium/fine): weights sum
// to 1, the offsets keep the octaves from ever aligning.
float perlinFbm(vec2 p){
  return 0.5714 * perlinNoise2(p)
       + 0.2857 * perlinNoise2(p * 2.0 + vec2(17.3, 11.1))
       + 0.1429 * perlinNoise2(p * 4.0 + vec2(31.7, 23.9));
}

// 2026-11-28 (Fibers): the drawn trellis's lane factor — ONE declaration,
// consumed by the gather's film scaling AND by the deposit's scattering
// write, so the two can never drift. The lane must scale the WHOLE film:
// absorbance alone drops K against the Body scattering S, and the KM display
// reads K/S — a K-only lane desaturates toward a gray veil (artist's live
// report). Scaling S by the same factor keeps K/S (the hue) and thins the
// film: the lane reads as less paint of the same colour. 1.0 = no lane.
float fiberLane(int nearest, float alongPx){
  if (uFiberLine <= 0.0 && uFiberCell <= 0.0) return 1.0;
  float hLine = hash21(vec2(float(nearest), 91.0));
  float hCell = hash21(vec2(float(nearest), floor(alongPx / uSmearPeriodPx)));
  return (1.0 - uFiberLine * (1.0 - hLine)) * (1.0 - uFiberCell * (1.0 - hCell));
}

struct Gathered {
  vec4 cA;                   // carried absorbance 0..3
  vec3 cB;                   // carried absorbance 4..6
  float alpha;               // carried layer alpha
  float coverage;            // §4.4-thresholded body, 0..1
${extended ? '  float shape;               // the un-thresholded tip shape, 0..1 (photo print)\n' : ''}  int nearest;               // the gathered centre bristle
};

Gathered gatherBristle(vec2 uv){
  Gathered g;
  g.cA = vec4(0.0);
  g.cB = vec3(0.0);
  g.alpha = 0.0;
  g.coverage = 0.0;
${extended ? '  g.shape = 0.0;\n' : ''}  g.nearest = 0;
  vec2 p = uv - uPoint;
  p.x *= uSheetAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  float across = q.x;
  // 261126-rov BODY: the seeded interior displacement breaks the straight
  // bristle-run bands by moving the lattice LOOKUP, never the coverage/film
  // laws. The along coordinate is anchored to the paint location (uAlongPx +
  // q.y), not the dab: every covering dab evaluates one stroke-wide wave, so
  // the displacement survives the dab overlap instead of averaging out. The
  // run index and the per-bristle offset read the displaced coordinate;
  // lateral/tooth/streak laws keep the true across. Every brush size is
  // displaced; the Pickup gate (uSmear 0..0.15) keeps Pickup 0 identical.
  float acrossLookup = across;
  float displaceGate = smoothstep(0.0, 0.15, uSmear);
  if (uDisplaceAmp > 0.0 && displaceGate > 0.0) {
    float interior = 1.0 - smoothstep(uDisplaceRim.x, uDisplaceRim.y, abs(across));
    float alongWarp = (uAlongPx + q.y * uHalfWidthPx) / max(uHalfWidthPx, 1.0);
    acrossLookup = clamp(
      across + uDisplaceAmp * displaceGate * interior *
        perlinFbm(vec2(across * uDisplaceCells.x, alongWarp * uDisplaceCells.y) + uDisplaceSeed),
      -1.0, 1.0);
  }
  int count = int(uCount + 0.5);
  float spacing = 2.0 / float(count);
  int nearest = int(floor((acrossLookup + 1.0) / spacing));
  if (nearest < 0 || nearest >= count) return g;
  g.nearest = nearest;

  float inkSum = 0.0;
  float profileSum = 0.0;
  for (int o = -2; o <= 2; o++){
    int idx = nearest + o;
    if (idx < 0 || idx >= count) continue;
    vec4 state = bristleTex(uState, idx);
    vec4 shape = bristleTex(uShape, idx);
    // §4.1: radius = max(radiusScale * spacing * halfWidth, 0.8 px).
    float spacingPx = spacing * uRadius * uSheet.y;
    float radius = max(shape.x * spacingPx, 0.8);
    float offset = (acrossLookup - state.y) * uRadius * uSheet.y / radius;
    if (abs(offset) >= 1.0) continue;
    float profile = 1.0 - offset * offset;
    profile *= profile;                                    // §5.1
    // §5.3: the SHARED contact law (BRISTLE_NOISE) — rim-scaled noise along
    // the stroke, so edge bristles keep dropping out and back in.
    float touch = touchOf(
      shape.y + bristleContact(uAlongPx, state.z, uStreakLen) * bristleRimShare(state.y) * uRimContact,
      uPressure);
    float load = state.x;
    // §4.3: the stroke eating itself — a loaded bristle prints solid, a
    // drying one prints per-bristle dashes whose wavelength is uStreakLen.
    float dryness = clamp((1.0 - load) * uStreak * 1.6, 0.0, 1.0);
    float streak = noise1(uAlongPx / max(uStreakLen, 1.0) + state.z * 4096.0);
    float broken = mix(1.0, smoothstep(0.3, 0.7, streak), dryness * uHairs);
    // §5.4: a staggered per-bristle landing ramp over the first brush widths.
    float landing = (0.04 + 0.7 * fract(state.z * 13.7) * fract(state.z * 13.7)) * uLanding;
    float landed = smoothstep(landing, landing + 0.12, uStrokeDistPx / max(uHalfWidthPx, 1.0));
    float ink = profile * min(load * 1.5, 1.0) * touch * broken * landed;  // §3.2
    inkSum += ink;
    profileSum += profile;
    vec4 pa = bristleTex(uPaintA, idx);
    vec4 pb = bristleTex(uPaintB, idx);
    g.cA += ink * pa;
    g.cB += ink * pb.rgb;
    g.alpha += ink * pb.a;
  }
  if (inkSum <= 1e-4) return g;
  g.cA /= inkSum;
  g.cB /= inkSum;
  g.alpha /= inkSum;

  // §4.5 wide vs local body: the wide samples the bundle 7 bristles apart, so
  // it reads the brush's body; local is the fine per-bristle ink of this
  // pixel. The same uHairs that cuts a drying stroke mixes the two.
  float wide = 0.0;
  for (int o = -2; o <= 2; o++){
    int idx = clamp(nearest + o * 7, 0, count - 1);
    vec4 wState = bristleTex(uState, idx);
    vec4 wShape = bristleTex(uShape, idx);
    wide += min(wState.x * 1.25, 1.0) * touchOf(wShape.y, uPressure);
  }
  float presence = min(profileSum / 0.5, 1.0);
  float local = inkSum / max(profileSum, 0.5);
  float body = mix(wide / 5.0 * presence, local, uHairs);

  // §4.4 / §5.5: the paper threshold, biased at the rim. uGrain is §6's
  // BRISTLE_GRAIN (1.2) — the paper-tooth scale, never Brush.grain.
  float lateral = abs(across);
  // The paper tooth is CALMED at the lateral rim as Feather falls, so F0's
  // edge follows the smooth bristle-coverage profile instead of the grain's
  // speckle. The earlier "skin" filled the rim pores with max() instead and
  // fabricated a 1 px paint line along the silhouette wherever the brush was
  // dry (measured on the Dry-55 tail); calming the threshold never adds paint.
  vec2 css = uv * uSheet;
  float rimCalm = (1.0 - uFeather) * smoothstep(0.45, 0.75, lateral);
${extended ? '' : NEUTRAL_HEIGHT}  // 2026-11-22 (UAT row 3): the feather opens the edge through the PAPER
  // THRESHOLD, never through a depth multiplier. A depth fade gives a pale
  // texel a small deposit weight a, and the deposit is
  // ink <- ink*(1-a) + carried*a: small a means a LONG memory (a = 0.15
  // holds the old film for ~100 px of travel), so any pale cell freezes into
  // a lane that runs the stroke's length (measured ENCLOSED 7.54 % /
  // 231 px), and any along variation of the depth repeats as a band motif
  // (the rejected 18-px selector). Raising the threshold instead removes the
  // paint where the tooth is low: the fringe breaks into full-depth specks
  // over paper, the way a drying brush does — no partial-depth window, no
  // lane, and the rag comes from the paper itself, which has no along
  // period. F0 is untouched (uFeather scales the shift to zero).
  float featherStart = uFeatherEdge * (1.0 - mix(uFeatherMin, uFeatherReach, uFeather));
  float featherShift = uFeather * uFeatherShift * smoothstep(featherStart, uFeatherEdge, lateral);
${extended ? featherBody : ''}  float threshold = uGrain * (1.0 - height) - 0.25 + featherShift;
  // 2026-11-23 (the acrylic end-block debug): the stroke's TAKEOFF. A stroke
  // ends on its last RUNNING dab's leading half — every earlier dab's leading
  // rect is repainted by the dabs ahead, so the frontier that survives is
  // exactly the band no later dab covers. The along cap below fades DEPTH,
  // and a depth fade cannot remove film the running dabs already committed:
  // the deposit lerp holds the old film wherever the weight a is small
  // (a = 0.15 keeps it for ~100 px). The measured stopped end was a wall —
  // 1015 px on every row, flat over 83 % of the width, 40 px darker than the
  // body — while the lift's pressure-weakened dabs broke into full-depth
  // specks. The takeoff opens the SAME paper threshold the Feather law uses
  // over the outer leading band: an inked cell keeps the full carried paint
  // and an open cell discards, so the frontier dissolves into bristle-scale
  // specks — no partial-depth window, no along-periodic motif, no lane.
  // Every dab carries it: while the hand moves, the dabs ahead repaint the
  // fringe and the body is untouched; when it stops, that fringe IS the end.
  // Leading-only — the trailing half is the next dab's solid interior. The
  // shift scales with the SAME pressure factor the coverage above carries,
  // so the test P·(body·dryEdge) > threshold + P·K·takeoff is pressure-free
  // in its leading term: a mouse's stop (simPressure → 1) and a pen's lift
  // (→ 0) open the frontier in the same proportion. K (uTakeoffShift) clears
  // a full-pressure body (1.0·0.97) against the paper's -0.25 floor, so the
  // last half width is specks and paper on every path, never a wall.
  float takeoff = smoothstep(0.45, 1.05, -q.y);
  threshold += takeoff * (0.3 + 0.7 * uPressure) * uTakeoffShift;
  float dryEdge = mix(1.0, uDryEdge, smoothstep(0.3, 1.05, lateral));
  // Studio Feather (artist's rulings 2026-11-19, revised 2026-11-20, then the
  // 2026-11-20 white-seam ruling and the 2026-11-22 pale-line rows): Feather
  // owns the mark's edge through the THRESHOLD above (featherShift), never
  // through a depth multiplier. Every depth selector measured on the damaged
  // pixels wrote a pale lane or a band motif: an across noise (ENCLOSED
  // 7.54 % / 231 px), a 2-D cell (11.66 % / 205 px), an along-only noise
  // (0.60 % but a periodic motif at 18 doc px — artist-rejected), a per-dab
  // seed (2.20 % residual, the control nearly dead), a monotone tip ramp
  // (line and tiling pass, fringe at full depth — the control dead). The
  // cause is structural: a depth fade gives the texel a small deposit weight
  // a, and ink <- ink*(1-a) + carried*a then holds the old film for ~100 px
  // of travel, freezing every pale cell into a lane. The film therefore
  // carries NO depth fade of its own: a texel is either inked (full carried
  // paint — the dry-brush speck) or open paper.
  float featherFade = 1.0;
  // The end cap's per-hair stagger (hairEnd below) keeps the stroke's streak
  // noise: fine across the band, slow along it.
  float hairFreq = clamp(uHalfWidthPx / 5.0, 6.0, 40.0);
  float fadeStreak = noise1(across * hairFreq + uAlongPx / max(uStreakLen * 5.0, 1.0) + 11.3);
  // The stroke's CAPS. The gather's along coordinate is
  // q.y = -(p · travel)/radius (uAxis is bound as the stroke normal), so the
  // leading half is q.y < 0. ONLY the leading side fades on a normal dab: an
  // interior texel's last covering dab sits at its trailing rim (q.y = +1), so
  // a blanket symmetric fade re-writes the core weak (measured: interior alpha
  // 0.84 -> 0.61). The exception is the stroke's OWN START: the first dab's
  // trailing half is the only trailing edge that is ever exposed. It fades
  // too, while the stroke has not yet travelled half a width — without it an
  // isolated dab (a short click, a fast stroke, the release dab) is a
  // hard-edged RECTANGLE, the artist's "box brush" at every size.
  //
  // 2026-11-20 (the artist's live end report): Feather used to mix the cap
  // from BRISTLE_FEATHER_CAP down to BRISTLE_FEATHER_REACH. REACH was later
  // lowered to 0.30 for the SIDES, which inverted this control: F100 got the
  // SHORTEST end taper. The cap is now Feather-independent and always carries
  // the full gain — F0 is unchanged, F100 stops shortening.
  //
  // 2026-11-20 (the artist's Dry re-range): DRY owns the transition's WIDTH.
  // A wet brush (Dry 0) was ending on a long wet fade; it now ends on a short
  // crisp taper, while the full cap is reached at BRISTLE_DRY_CAP_FULL (the
  // acrylic default) and kept there. The floor keeps the width non-zero at
  // Dry 0 so smoothstep's edges never collapse into a hard cut.
  float dryCap = mix(uDryCapFloor, 1.0, smoothstep(0.0, uDryCapFull, uDrySpeed));
  float capW = clamp(uFeatherCap * uCapGain * dryCap, 0.0, 0.85);
  float exposedTrail = max(
    1.0 - smoothstep(0.0, 1.0, uStrokeDistPx / max(uHalfWidthPx, 1.0)),
    uEndCap);
  // 2026-11-22 (acrylic pale-line debug): the cap shapes the mark's ENDS — the
  // start while the stroke has not yet travelled half a width
  // (exposedTrail > 0), the end on the trailing-half catch-up dab
  // (uEndCap = 1 → exposedTrail = 1). A pure running dab (exposedTrail = 0)
  // never needs it: its leading half is repainted by the dabs ahead. It was
  // not harmless there, though — hairEnd's stagger uses fadeStreak, which
  // carries the LATERAL fringe's across-frequency noise (across · hairFreq),
  // so the running cap wrote a canvas-stationary across texture into the
  // deposit's saturation level: the artist's residual pale lane, strongest at
  // Dry 0.7 where capW is maxed. Interior dabs now carry no cap.
  float along = exposedTrail > 0.0
    ? mix(max(-q.y, 0.0), abs(q.y), exposedTrail)
    : 0.0;
  // 2026-11-20 (the same report: the start reads natural, the end reads "like
  // cutted by a knife"): the start thins per BRISTLE (the staggered landing
  // above), while this along ramp is ONE smooth profile across the width — a
  // clean line with a soft halo, which the eye reads as a cut. The hairs
  // instead LIFT OFF at different points inside the cap band, mirroring the
  // landing's stagger. A plain per-hair mask over the smooth ramp was tried
  // and rejected: it restored whole hairs PAST the radius, so they ran to the
  // deposit rect and ended on a straight wall with a notch (the artist's
  // 2026-11-20 end-block crop). Every hair now ends at or before the radius.
  // The trailing half is untouched (along = 0 there): interiors never thin.
  // 2026-11-26 (the artist's big-brush smoothing): above Size 200 px the cap
  // alpha blends toward a SMOOTH ramp — the per-hair stagger and the narrow
  // ramp edge read as a pale cap line on big brushes. At uCapBlurBig = 0 the
  // two lines below reduce exactly to the shipped stagger (capStreak =
  // fadeStreak, capEdge = capW * 0.4), so small brushes are untouched.
  float capStreak = mix(fadeStreak, 0.5, uCapBlurBig);
  float capEdge = capW * mix(0.4, 1.0, uCapBlurBig);
  float hairEnd = 1.0 - (1.0 - capStreak) * capW * 0.6;
  float alongFade = 1.0 - smoothstep(hairEnd - capEdge, hairEnd, along);
  // 2026-11-20 (the artist's pen end block): the trailing half carries no
  // fade because the NEXT dab normally covers it — but the dab's trailing
  // RECTANGLE (outside the footprint, q.y > 1) was painted at full weight,
  // so a stroke that stopped there re-inked a solid block behind its last
  // dab (the hard edge = the deposit rect). A dab's support ends at its own
  // tip: trim the trailing side at the footprint. Interior texels sit at
  // q.y <= one spacing (far below the trim), so a running stroke keeps its
  // exact deposit and only the exposed trailing rect opens into pores.
  float trailSupport = 1.0 - smoothstep(0.95, 1.2, q.y);
  // 2026-11-20 (the artist's dry-end reference): the fade also runs through
  // the paper THRESHOLD, not just the film. As it lowers the coverage, the
  // tooth opens pores FIRST, so the end breaks into specks like a drying
  // brush instead of thinning as one solid veil.
  // 2026-11-26 (the artist's dark end block): the trailing trim stays a
  // COVERAGE/threshold law - the exposed trailing rect opens into pores -
  // and no longer multiplies the carried FILM. Suppressing the film made a
  // running body read LIGHTER than its terminal band (the dark end block,
  // "the body gets lighter as the brush grows"), so the film keeps its full
  // weight and only the coverage gate breaks the end.
  float coverage = body * (0.3 + 0.7 * uPressure) * dryEdge * alongFade * trailSupport;
${extended ? '  g.shape = clamp(body * dryEdge * alongFade * trailSupport, 0.0, 1.0);\n' : ''}  featherFade *= alongFade;
  // The band itself is the reference's constant; its width never moves.
  float inked = uSoftness > 0.0
    ? smoothstep(threshold - uSoftness, threshold + uSoftness, coverage)
    : step(threshold, coverage);
  // 2026-11-26 (the artist's pale cap band — "the cap that was never
  // fixed"): on the END impression the film keeps its FULL weight and the end
  // breaks up through the coverage THRESHOLD only (full-depth specks, the
  // takeoff's own principle). The post-threshold fade is the pale alpha band
  // left where a pressure release ended a sweep — no later dab ever repaints
  // it, so it survives as a lighter stripe under the next stroke. The START
  // cap keeps the shipped film fade (its zone IS repainted by the dabs ahead).
  float filmFade = mix(featherFade, 1.0, uEndCap);
  g.coverage = inked * featherFade;
  g.cA *= filmFade;
  g.cB *= filmFade;
  g.alpha *= filmFade;
  // 2026-11-28 (the Fibers section): THE DRAWN TRELLIS. nearest
  // is the run lattice index AFTER the seeded displacement, so every lane
  // follows the same wavy lattice the dark run bands use — the brush's own
  // fibers, visible on blank paper with no under and no pickup. The line arm
  // is the continuous per-bristle lane; the cell arm is the pickup field's own
  // 6-px along cell. fiberLane (ONE declaration above) scales the gathered
  // FILM — absorbance here, and the SAME factor on the deposit's Body
  // scattering in bristleDepositFS, so a lane is a thinner film of the same
  // colour, never a K/S desaturation. The COVER (g.alpha) is deliberately
  // NOT scaled: the cover is the base-replacement weight (the cover lerp
  // uses g.alpha, and the capture replaces the base by t_base^(1 - cover)),
  // so scaling it let the under show through the fiber gaps and turned Fiber
  // line into a transparency control — a yellow glaze over a blue under went
  // darker instead of paler (2026-11-28 live report). The lane is a
  // pigment-density texture of the SAME paint, not an opacity.
  // The value arm shifts the pigment's flat-band level instead. Every arm is
  // inert at 0 (fiberLane returns exactly 1.0).
  if (uFiberLine > 0.0 || uFiberCell > 0.0) {
    float fiber = fiberLane(nearest, uAlongPx + q.y * uHalfWidthPx);
    g.cA *= fiber;
    g.cB *= fiber;
  }
  if (uFiberValue > 0.0) {
    float hValue = hash21(vec2(float(nearest), 149.0));
    float valueLevel = uFiberValue * (1.0 - hValue) * 0.35;
    // NO component-wise clamp: the basis legitimately carries NEGATIVE
    // coefficients (a saturated yellow sits at c1 ~ -7.4 and its large
    // positive c0 cancels it at reconstruction). Clamping c_k to >= 0 zeroed
    // those terms at the smallest non-zero value and desaturated the mark to
    // gray (the artist's live report at Fiber value 1). The per-bristle value
    // jitter in the carrier never clamped either — a flat level offset is a
    // linear band shift, not a non-negative quantity.
    g.cA -= uLevelA * valueLevel;
    g.cB -= uLevelB * valueLevel;
  }
  // GAP-4: a texture tip bounds WHERE the dab lands (uTipMix = 0 keeps the
  // untextured law byte-identical: the multiply is never executed).
  if (uTipMix > 0.0) g.coverage *= tipMask(uv);
${extended ? '  if (uTipMix > 0.0) g.shape *= tipMask(uv);\n' : ''}  return g;
}
`;
  const out = base ? applyGatherBase(source) : source;
  return surface
    ? out.replace(
        STUDY_TIP_MASK_PATTERN,
        offset
          ? corner
            ? STUDY_TIP_MASK_OFFSET_CORNER
            : STUDY_TIP_MASK_OFFSET
          : corner
            ? STUDY_TIP_MASK_CORNER
            : STUDY_TIP_MASK,
      )
    : out;
}

/** The law-bearing gather — the extended variant. */
export const BRISTLE_GATHER = bristleGatherSource(true);
/** The NEUTRAL gather — literally the pre-change source, byte-for-byte. */
export const BRISTLE_GATHER_NEUTRAL = bristleGatherSource(false);
/**
 * Solid Bristle Q2 (261206-dui): the extended gather with ONLY its tooth
 * operand swapped for the sheet's paper.g (mapped into the procedural tooth
 * band by the two runtime uniforms). Bound while the active brush is
 * bristle-solid; every other brush keeps BRISTLE_GATHER / _NEUTRAL.
 */
export const BRISTLE_GATHER_SURFACE = bristleGatherSource(true, true);
/**
 * v6.4 (2026-12-11, tip-fan-apex-returns): the SURFACE gather's corner
 * permutation — identical to BRISTLE_GATHER_SURFACE except the non-study tip
 * arm dissolves the chip's hard along-ends under a per-dab dose
 * (uTipCornerFade), the corner seal's adopted set. The engine selects it only
 * on a corner-adopted stamp (`tipCornerFade` > 0 in gatherProgram); every
 * other stamp runs the shipped surface programs, so quiet paths and the
 * scripted feed never see these bytes.
 */
export const BRISTLE_GATHER_SURFACE_CORNER = bristleGatherSource(true, true, true);
/**
 * quick 261213-tpo: the TIP OFFSET permutations of the surface gather — the
 * stamp branch (offset 0) and the period mapping (offset 2..16) ride one
 * source; the study arm and alongStretch stay byte-identical. The engine
 * selects these ONLY when `brush.tipOffset` is not the shipped 1, so every
 * offset-1 path keeps the exact shipped bytes. The corner variant adds the
 * v6.4 corner fade exactly like BRISTLE_GATHER_SURFACE_CORNER.
 */
export const BRISTLE_GATHER_SURFACE_OFFSET = bristleGatherSource(true, true, false, true);
export const BRISTLE_GATHER_SURFACE_OFFSET_CORNER = bristleGatherSource(true, true, true, true);
/**
 * quick 261228-fmr: the photo-print gather permutation — the surface gathers
 * with the uPrintA / uPrintB samplers declared. The print consumers read
 * g.shape (the un-thresholded tip shape) and weight it by the print alpha.
 * quick 261228-jgk: the print alpha reads the AUTHORED stroke pressure through
 * uEdgePress and the printPress curve (clamp01(p) ** PRINT_PRESS_POW — the
 * ridgePress precedent in toothGate.ts), never the gather's contact uPressure
 * (Medium's pressureLink 0 pins it at 1). The printed exponent is glslFloat of
 * the TS constant so the twin can never drift. quick 261228-moi: printPress
 * gains the full-reach divisor PRINT_PRESS_FULL (also glslFloat-emitted from
 * the TS constant) so a firm pen press reaches full print before the hardware
 * ceiling; the shipped surface gathers stay byte-identical.
 */
export const BRISTLE_PRINT_UNIFORMS = `uniform sampler2D uPrintA;
uniform sampler2D uPrintB;
uniform float uEdgePress;
uniform float uPrintOpacity;
const float PRINT_PRESS_POW = ${glslFloat(PRINT_PRESS_POW)};
const float PRINT_PRESS_FULL = ${glslFloat(PRINT_PRESS_FULL)};
float printPress(float p){
  return pow(clamp(p / PRINT_PRESS_FULL, 0.0, 1.0), PRINT_PRESS_POW);
}
`;
export const BRISTLE_PRINT_GATHER = `${BRISTLE_GATHER_SURFACE}${BRISTLE_PRINT_UNIFORMS}`;
export const BRISTLE_PRINT_GATHER_CORNER = `${BRISTLE_GATHER_SURFACE_CORNER}${BRISTLE_PRINT_UNIFORMS}`;
export const BRISTLE_PRINT_GATHER_OFFSET = `${BRISTLE_GATHER_SURFACE_OFFSET}${BRISTLE_PRINT_UNIFORMS}`;
export const BRISTLE_PRINT_GATHER_OFFSET_CORNER = `${BRISTLE_GATHER_SURFACE_OFFSET_CORNER}${BRISTLE_PRINT_UNIFORMS}`;
/**
 * quick 261230-suy: the neutral (extended, non-surface) print gather for Pen
 * 1B photo reveal. Built from the EXTENDED `BRISTLE_GATHER` — the print alpha
 * reads `g.shape`, which the non-extended `BRISTLE_GATHER_NEUTRAL` does not
 * compute. The surface print gathers above stay byte-identical.
 */
export const BRISTLE_PRINT_GATHER_NEUTRAL = `${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}`;

// 64-22 — the ink deposit. The gathered coefficients are the carried
// values ALREADY in the engine's coefficient space, and the gather's
// coverage is the reference's `deposit` — the ONE weight of the ONE
// compositing operation (§1/§3.5: `mix(canvas, carried, deposit)`).
//
// Post-UAT 2026-11-19 (GAP-1) — the deposit is a LERP, never a sum. The
// shipped law ADDED `carried · uAmount · deposit` into the mobile layer on
// every dab (blend ONE, ONE) while the coverage channel took a UNION of the
// same dabs. Over the ~100–230 overlapping dabs of a stroke the absorbance
// coefficients drifted away from the carried colour and the additive
// scattering S ran away, saturating the Kubelka-Munk reflectance to white
// — the flat white bars — and the union alpha outran the ink it belonged
// to — the pale halo. This fragment is one half of the lerp; `uMode` picks
// which half, and the caller blends each half with the pair named here:
//
//   ink <- ink · (1 − a) + carried · a     (mode 1: ZERO, ONE_MINUS_SRC_COLOR)
//   S   <- S   · (1 − a) + uScatter · a    (mode 0: ONE, ONE)
//
// `a = gatherBristle(vUv).coverage` is the same weight in both halves, so
// the film converges on the paint the bristles actually carry and S is
// BOUNDED by the ONE curve's `scatteringDeposit` (`uScatter`, computed by
// the engine — no fragment re-derives the exponent).
export const bristleDepositFS = `${HEADER}${BRISTLE_GATHER}
layout(location=0) out vec4 oA;   // absorbance 0..3
layout(location=1) out vec4 oB;   // absorbance 4..6, scattering S
uniform int uMode;                // 1 = the attenuation half, 0 = the carried half
uniform float uScatter;           // scatteringDeposit(body, amount), the ONE curve
uniform float uBlend;             // 261226-qeu: the Blend stroke's blank-paper gate
uniform float uBlendIgnoreMask;   // 261227-ctf: 1 = ignore the Blend paint mask (skip the blank-paper gate)
void main(){
  // The same square cull the stamp uses (an early-out only: coverage can
  // be zero inside it, and is then written as a zero deposit).
  vec2 p = vUv - uPoint;
  p.x *= uSheetAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  if (abs(q.x) > 1.15 || abs(q.y) > 1.15) discard;
  Gathered g = gatherBristle(vUv);
  float a = clamp(g.coverage, 0.0, 1.0);
  if (a <= 1e-3) discard;
  // 261226-qeu / 261227-ctf: under the Blend stroke, carried colour never lands
  // on blank paper — the solid-paint ramp gates the deposit weight unless the
  // ignore-mask option is on (uBlendIgnoreMask >= 0.5).
  if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));
  if (a <= 1e-3) discard;
  // §3.3 (261119-pod): carry the deposit toward the PRE-DAB canvas in
  // COEFFICIENT space — absorbance toward the snapshot, the reference's
  // RGB-toward-paper mix re-expressed in the engine's units. ONE helper, and
  // the block is unreachable at Pickup 0 (uSmear = 0 skips the sample too).
  vec4 cA = g.cA;
  vec3 cB = g.cB;
  if (uSmear > 0.0) {
    // 261126-rov (artist's live ruling): the pickup/blend colour lines carry
    // NO displacement of their own — no micro displacement on the colour
    // blend. The lookup stays g.nearest, so the lines follow the runs the
    // body field waves and nothing finer.
    float smear = smearWeight(g.nearest, uAlongPx + q.y * uHalfWidthPx, mix(wetAt(vUv), 1.0, uBlend));
    // 2026-11-20 (the artist's yellow-on-white report): the SAME solid-paint
    // gate as the carrier's liftGate. A partial or blank snapshot is a thin
    // film whose coverage-attenuated absorbance, lifted raw, reads as diluted
    // pigment and rotates the hue. Solid paint only.
    vec4 snapB = texture(uSnapB, vUv);
    smear *= smoothstep(0.55, 0.85, clamp(snapB.a / uBodyFloor, 0.0, 1.0));
    // Same law as the carrier: the smear is decided by COLOUR, and the
    // reference is the brush's palette pigment — not the carried mix, which
    // drifts toward the canvas and would strangle the drag partway. Own paint
    // re-deposited is what turned the artist's yellow green and darker; a
    // different paint's spectrum is the wet-on-wet drag, at full strength.
    vec4 snapA = texture(uSnapA, vUv);
    if (uSmearSmooth > 0.5) {
      // 261126 (edge-leg, Law 2): the sheet path's smear reference is its
      // PRE-DAB CANVAS — the under's film PLUS the film the stroke has already
      // laid on it, i.e. the composition the dab paints over. Crucially the
      // sheet path DECAYS its under there: every dab attenuates the settled
      // pool (fixed <- fixed * (1 - a)), so the under's share of the
      // reference falls with the stroke's own opacity instead of surviving at
      // full strength. The layer arm re-reads the same untouched sheet every
      // dab, so its exact analogue is
      //
      //   reference = uSnap * (1 - cover_L * sqrt(cover_L)) + prev
      //             (the layer's own film; the weight is the 1.5 exponent —
      //             written as a sqrt because the deposit fragment bans pow:
      //             no bristle fragment may re-derive the one curve)
      //
      // where cover_L is the layer's accumulated film opacity (layerFilm's
      // cover attachment) — the very weight the stroke-end merge uses to
      // attenuate the sheet under the stroke. A constant additive under (the
      // first cut of this law) saturated the body: the sum's fixed point is
      // the carried colour PLUS the whole under, so the body read the under's
      // spectrum at share 1.0 and went near-black (measured 2048).
      //
      // The 1.5 exponent AMPLIFIES the under share in the partial-cover
      // band (2026-11-26, the artist's residual tip veil): with the linear
      // weight the layer's fringe film still averaged ~half the under into a
      // thin, nearly neutral film, and the stroke-end merge replaced that
      // much of the sheet's absorbance with it — a milky apron at the tip,
      // worst on a dark saturated under. The artist's read: "amplify the
      // correction a bit". Measured at 2048 on edge-rim (yellow over blue,
      // layer vs the "--edge 0" sheet control, tip window): the veil texels
      // (lighter than the control by >2/255 with lower chroma) fall 3.6 %
      // and texels darker than the control by >4/255 rise 5.4 %; gamma 2
      // reads -6.0 % / +8.8 %, so 1.5 halves gamma 2's effect on both sides
      // — the "a bit" the artist asked for, UAT-approved live. The body is
      // untouched (cover_L ~ 1 there: under-share 0.429 -> 0.430, the sheet
      // control 0.267); the law is colour-agnostic — green over red reads the
      // same rim scores as yellow over blue. No presence threshold, no
      // division, no normalization, and never more than the full under: the
      // SUM saturated the body. At the feathered tip the layer's own film is
      // cap-faded, so the under dominates the reference, the samePaint gate
      // opens and the under's pigment drags in as it does on the sheet path;
      // over the body the layer's opacity attenuates the under the way the
      // sheet path's dabs do, so the drag decays instead of freezing (the
      // pale, pure-yellow tip halo). snapB.a stays the SHEET's: the
      // solid/wet gate asks whether the paint the dab CROSSES is wet, not
      // whether the layer has landed.
      // A LOCAL OPTICAL AVERAGE of the layer's own film: the bristle carrier's
      // five-nearest average still leaves a per-bristle colour step (~1.1 px
      // at 1080p), and the layer's film holds it verbatim, so the artist reads
      // dots rather than a blend. Four bilinear taps at ±1.5 px (a ~3 px
      // kernel, three bristle spacings) average the layer's side of the
      // reference; the under is the artist's paint and is left untouched.
      vec2 po = vec2(1.5) / uSheet;
      vec4 prevA = 0.2 * (texture(uPrevA, vUv)
        + texture(uPrevA, vUv + vec2(po.x, po.y))
        + texture(uPrevA, vUv + vec2(-po.x, po.y))
        + texture(uPrevA, vUv + vec2(po.x, -po.y))
        + texture(uPrevA, vUv + vec2(-po.x, -po.y)));
      vec4 prevB = 0.2 * (texture(uPrevB, vUv)
        + texture(uPrevB, vUv + vec2(po.x, po.y))
        + texture(uPrevB, vUv + vec2(-po.x, po.y))
        + texture(uPrevB, vUv + vec2(po.x, -po.y))
        + texture(uPrevB, vUv + vec2(-po.x, -po.y)));
      float covL = clamp(texture(uPrevCover, vUv).r, 0.0, 1.0);
      float underW = 1.0 - covL * sqrt(covL);
      snapA = snapA * underW + prevA;
      snapB = vec4(snapB.xyz * underW + prevB.xyz, snapB.a);
    }
    float own2 = dot(uPigmentA, uPigmentA) + dot(uPigmentB, uPigmentB);
    float can2 = dot(snapA, snapA) + dot(snapB.xyz, snapB.xyz);
    float cross7 = dot(uPigmentA, snapA) + dot(uPigmentB, snapB.xyz);
    float samePaint = cross7 / sqrt(max(own2 * can2, 1e-8));
    smear *= 1.0 - smoothstep(0.975, 0.995, samePaint);
    cA = mix(cA, snapA, smear);
    cB = mix(cB, snapB.xyz, smear);
  }
  if (uMode == 1) {
    // The attenuation half: the destination becomes dst · (1 − a) through
    // ZERO, ONE_MINUS_SRC_COLOR. The fragment's own value IS the (1 − a)
    // factor, so every channel writes a and the blend subtracts it.
    oA = vec4(a);
    oB = vec4(a);
  } else {
    // The carried half: + carried · a. oB's alpha is the scattering S — the
    // SAME weight, so the veil lands exactly where the paint does and can
    // never accumulate past uScatter.
    // 2026-11-28 (Fibers): the SAME fiberLane that scaled the gathered
    // absorbance above scales S here — one film factor, so the drawn lane
    // thins the whole film instead of dropping K against a full S (the KM
    // display reads K/S; a K-only lane desaturated to gray, the artist's live
    // report). Both arms 0 return exactly 1.0 and change no shipped byte.
    oA = cA * a;
    oB = vec4(cB * a, uScatter * a * fiberLane(g.nearest, uAlongPx + q.y * uHalfWidthPx));
  }
}`;

// 64-22 — the coverage write: the SAME gather's coverage, once per dab.
// The caller blends it ONE, ONE_MINUS_SRC_ALPHA into the coverage channel
// with the gather's own coverage as the weight (`src.a`), so the channel
// follows `cover <- cover · (1 − a) + T · a` — the SAME lerp the ink and S
// make, never a union that can outrun the paint beside it.
//
// Post-UAT 2026-11-19 (GAP-1) — `T` is the film's target opacity,
// `uCoverTarget · g.alpha`: Body's opacity (Engine's `bristleBodyAlpha`)
// times the carried layer alpha. The shipped law wrote the bare coverage,
// a union that saturated to 1 while the ink stayed faint, and the compositor
// promoted that alpha past the paint and re-solved a near-white pigment — the
// pale halo and Body-as-transparency. The erode pass (D-21's Body-mask
// program) is gone: Body no longer masks paint that already landed, it sets
// how opaque THIS film is. (The display itself stopped reading the channel on
// 2026-11-21 — alpha is darkness-only there — so Body now reaches the eye
// only through the film's deposited pigment.)
export const bristleCoverFS = `${HEADER}${BRISTLE_GATHER}
layout(location=0) out vec4 o0;
uniform float uCoverTarget;       // bristleBodyAlpha · carried alpha
uniform float uBlend;             // 261226-qeu: the Blend stroke's blank-paper gate
uniform float uBlendIgnoreMask;   // 261227-ctf: 1 = ignore the Blend paint mask (skip the blank-paper gate)
void main(){
  vec2 p = vUv - uPoint;
  p.x *= uSheetAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  if (abs(q.x) > 1.15 || abs(q.y) > 1.15) discard;
  Gathered g = gatherBristle(vUv);
  float a = clamp(g.coverage, 0.0, 1.0);
  if (a <= 1e-3) discard;
  // 261226-qeu / 261227-ctf: the Blend stroke's blank-paper gate — same ramp as
  // the deposit; runs unless the ignore-mask option is on.
  if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));
  if (a <= 1e-3) discard;
  // §3.3 (261119-pod): the coverage target carries toward the snapshot's
  // COVER alpha through the SAME helper and the same guard, so the ink, the
  // scattering and the coverage all move by one weight.
  float target = a * uCoverTarget * g.alpha;
  if (uSmear > 0.0) {
    float smear = smearWeight(g.nearest, uAlongPx + q.y * uHalfWidthPx, mix(wetAt(vUv), 1.0, uBlend));
    // Same law as the ink smear: the cover drags toward the PRE-DAB sheet
    // only when it is a DIFFERENT paint. Own paint's cover re-deposited is
    // the artist's "darker" half of the yellow-on-white report.
    vec4 snapA = texture(uSnapA, vUv);
    vec4 snapB = texture(uSnapB, vUv);
    float own2 = dot(uPigmentA, uPigmentA) + dot(uPigmentB, uPigmentB);
    float can2 = dot(snapA, snapA) + dot(snapB.xyz, snapB.xyz);
    float cross7 = dot(uPigmentA, snapA) + dot(uPigmentB, snapB.xyz);
    float samePaint = cross7 / sqrt(max(own2 * can2, 1e-8));
    smear *= 1.0 - smoothstep(0.975, 0.995, samePaint);
    target = mix(target, a * uCoverTarget * snapB.a, smear);
  }
  o0 = vec4(target, 0.0, 0.0, a);
}`;

// ============================================================
//  Solid Bristle Q2b (261206-gjh) + quick 261220-ibm + 261222-fhh — THE
//  PER-TEXEL SURFACE-LAW STAMP (RGBA16F).
//
//  One draw per dab over the same frame as bristleCoverFS, writing the RAW
//  gather alpha — before Body (`uCoverTarget`), before Opacity, before any
//  lateral/edge film scale — as a per-dab union: dst = a + dst·(1 − a) with
//  blend (ONE, ONE_MINUS_SRC_ALPHA). R = the union law weight; G = the
//  gain-weighted numerator (the stroke's own Emboss gain times the same
//  alpha), written at paint time so every committed texel keeps its own
//  response; B = the burial-thickness numerator (the stroke's own T_bury
//  times the same alpha, 261222-fhh Law 1); A = the same alpha. The marker
//  marks the stroke's LAW FOOTPRINT, never its opacity: the smear's mix
//  toward snapB and the cover's o0.a payload never enter this program. The
//  display reads the lanes per texel (solidK = marker.xyz), so a mixed sheet
//  keeps each stroke's law, its amplitude and its burial thickness.
// ============================================================
export const bristleMarkerFS = `${HEADER}${BRISTLE_GATHER}
layout(location=0) out vec4 o0;
uniform float uMarkerGain;             // the stroke's own Emboss gain (paint time)
uniform float uMarkerBurial;           // 261222-fhh: the stroke's own burial thickness T_bury
void main(){
  vec2 p = vUv - uPoint;
  p.x *= uSheetAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  if (abs(q.x) > 1.15 || abs(q.y) > 1.15) discard;
  Gathered g = gatherBristle(vUv);
  float a = clamp(g.coverage, 0.0, 1.0);
  if (a <= 1e-3) discard;
  o0 = vec4(g.alpha, uMarkerGain * g.alpha, uMarkerBurial * g.alpha, g.alpha);
}`;

// Post-UAT (2026-11-21, the artist's emboss-vs-real-border report) — the
// thickness deposit for a BRISTLE response. The gather's coverage is the ONLY
// mask the emboss may light: reliefFS deposits the solid base footprint, whose
// boundary sits INSIDE a feathered, hairy mark — at big sizes it lit as a
// dark/white seam that ignored the real silhouette. Here thickness is written
// with the very weight the ink deposit moved by, so the lit ramp ends exactly
// on the edge the artist sees. A third gather consumer (D-29's delivery law).
export const bristleReliefFS = `${HEADER}${BRISTLE_GATHER}${RIDGE_GLSL}
layout(location=0) out vec4 o0;
uniform float uAmount;       // the delivered per-dab thickness
uniform float uReliefEdge;   // 261222-vo7: the edge-thickness ridge 0..1 (0 = no rim)
uniform float uEdgePress;    // 261222-vo7 revision: authored stroke pressure 0..1 (ridgePress input)
uniform float uTiltAcross;   // 261222-vo7: per-dab tilt projection on uAxis
uniform float uRidgeAmount;  // 261225-gdd: the pre-gain deposit the ridge rides (exempt from the pressure gain)
void main(){
  // The deposit's own square cull — an early-out only: coverage can be 0
  // inside it and is then written as a zero addition.
  vec2 p = vUv - uPoint;
  p.x *= uSheetAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  if (abs(q.x) > 1.15 || abs(q.y) > 1.15) discard;
  float a = clamp(gatherBristle(vUv).coverage, 0.0, 1.0);
  if (a <= 1e-3) discard;
  // 261222-vo7: the raised lip rides ON TOP of the coverage a (additive);
  // uReliefEdge 0 zeroes the whole term (identity). The revision's ridge
  // pressure curve (ridgePress, steeper than the base's) takes the authored
  // stroke pressure uEdgePress (never uPressure — the contact pressure that
  // Medium's pressureLink 0 pins at 1).
  float e = ridgeEdge(q.x, a, uTiltAcross);
  float edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e;
  o0 = vec4(uAmount * a + edgeTerm);
}`;

// ============================================================
//  261222-fhh Law 2 — THE DIRECT PATH'S UNIFIED TELESCOPED SHADER.
//
//  One no-blend MRT draw per dab into unifiedFBO ([relief, strokeFilm]):
//  attachment 0 is the sheet's thickness, attachment 1 the stroke's own
//  coverage/replace film. The accumulators are the REAL bristleCoverLayerFS
//  law (uSmearSmooth = 1 makes the smear arm dead): target = a·uCoverTarget·
//  g.alpha, never a union (errata B1). dBase evaluates the shared evalBase
//  merge law twice — after and before this dab's film update — so the
//  telescoping identity Σ dBase = evalBase(final) − evalBase(initial) is
//  exact: the stroke's own relief is never self-smoothed (dBase reads neither
//  tCur nor uReliefRead) and the direct stroke's end state equals the layer
//  merge's algebraically. The four surface gathers already declare
//  `uReliefRead` through SOLID_GATHER_UNIFORMS — a second declaration is a
//  GLSL redefinition that fails compile/link — so the header emits it only
//  for gathers that lack it.
// ============================================================
function bristleReliefUnifiedSource(gather: string): string {
  return `${HEADER}${gather}${TOOTH_GATE_GLSL}${RIDGE_GLSL}
layout(location = 0) out vec4 oRelief;
layout(location = 1) out vec4 oStrokeFilm;
${gather.includes('uniform sampler2D uReliefRead;') ? '' : 'uniform sampler2D uReliefRead;\n'}uniform sampler2D uStrokeFilmRead;
uniform sampler2D uReliefStart;
uniform sampler2D uMarker;
uniform vec2 uDocSize;
uniform float uAmount;
uniform float uRidgeAmount; // 261225-gdd: the pre-gain deposit the ridge rides (exempt from the pressure gain)
uniform float uReliefEdge;
uniform float uEdgePress;
uniform float uTiltAcross;
uniform float uReplace;
uniform float uCoverTarget;
uniform float uLevelBase;
uniform float uKeepBase;
uniform float uLevelRadiusPx;
uniform float uBurialThick;
${sampleOldMeanGLSL('uReliefStart', 'uDocSize')}
void main(){
  Gathered g = gatherBristle(vUv);
  float a = clamp(g.coverage, 0.0, 1.0);
  if (a <= 1e-3) discard;
  // 261222-vo7: the edge-thickness ridge — the dab across coordinate from
  // the gather's own frame (p = vUv - uPoint, p.x scaled, q.x = dot(p, uAxis)/r).
  vec2 rp = vUv - uPoint;
  rp.x *= uSheetAspect;
  float across = dot(rp, uAxis) / uRadius;
  float e = ridgeEdge(across, a, uTiltAcross);
  float edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e;
  vec2 docUv = gl_FragCoord.xy / uDocSize;
  float tCur = texture(uReliefRead, docUv).r;
  vec2 prevFilm = texture(uStrokeFilmRead, docUv).rg;
  float prevCov = prevFilm.x;
  float prevRepW = prevFilm.y;
  float target = a * uCoverTarget * g.alpha;
  float newCov = prevCov * (1.0 - a) + target;
  float newRepW = prevRepW * (1.0 - a) + uReplace * target;
  float tS = texture(uReliefStart, docUv).r;
  float tAvgS = (tS > 1e-4) ? sampleOldMean(docUv, uLevelRadiusPx) : tS;
  float dBase = evalBase(tS, tAvgS, newCov, newRepW, uLevelBase, uKeepBase)
              - evalBase(tS, tAvgS, prevCov, prevRepW, uLevelBase, uKeepBase);
  oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm), 0.0, 0.0, 1.0);
  oStrokeFilm = vec4(newCov, newRepW, 0.0, 1.0);
}`;
}

// ============================================================
//  64-24 (D-24) — THE TOUCH STAMP.
//
//  One cheap document-sized draw over the dab's rect, after the deposit and
//  its one coverage write: `weight = clamp(cover, 0, 1)` — the coverage
//  channel IS the weight, and the last-touch field mixes toward `uNow`; a
//  texel this dab painted is now `uNow` old, a texel it missed keeps its age.
//  No gather, so the touch refresh stays one draw (D-29's third pass).
//  `uTimes` is the exact-float field's read half — exact f32 because the
//  cleared sentinel (−604800 s) is outside half-float's range.
//
//  261119-pod (Rule 1, measured): the weight used to be multiplied by the
//  dab's ink `uAmount` (~0.01..0.03 per dab). Against the one-week sentinel
//  that needs ~250 overlapping dabs at one texel to freshen, so the field
//  stayed ~-48000 s after a full stroke and §3.4's `exp(-age/7)` was always 0
//  — pickup inert at EVERY Body (both acceptance scenes byte-identical). The
//  reference writes `times[i] = mix(times[i], now, deposit)` with the dab's
//  DEPOSIT weight, order 1 at the stroke core. The coverage write this pass
//  samples is that weight's accumulated analogue (0.5 floor at Body 0), so
//  the bare channel converges in a few dabs, exactly as the shipped law's own
//  prose ("the coverage channel IS the weight") always claimed.
//
//  IN-04 (64-26): `uAmount` was still declared and uploaded here after the
//  measurement above made the bare channel the weight — removed as dead,
//  together with its upload and `bristleTouch`'s amount parameter. The bare
//  coverage channel IS the weight; a declared-but-unread uniform is only a
//  trap for the next reader.
// ============================================================
export const bristleTouchFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uTimes, uCover;
uniform float uNow;
void main(){
  float weight = clamp(texture(uCover, vUv).x, 0.0, 1.0);
  o0 = vec4(mix(texture(uTimes, vUv).r, uNow, weight));
}`;

// ============================================================
//  261125-kvl (SPIKE 006) — THE PER-STROKE STROKE LAYER.
//
//  A Gouache/Pen stroke whose Edge transparency is above 0 deposits into a
//  TRANSIENT layer instead of the sheet and commits ONCE at stroke end through
//  the frozen composite (DESIGN-stroke-layer-transparency §3.3):
//
//    A     = 1 - amount                        (ONE global transparency)
//    aEff  = A · cover_L
//    film_out = mix(film_S, film_L, aEff)      film = (absorbs, absorbs, S)
//    cover_out  = 1 - (1 - cover_S) · (1 - aEff)
//    relief_out = relief_S + aEff · relief_L
//
//  2026-11-27 (artist's live ruling): the LATERAL fade is RETIRED — its
//  partial-alpha rim read as a zebra band wherever a stroke's feathered edge
//  crossed a contrasting under (measured: the band is the brush's own cap/rim
//  texture, untouched by pickup, the under or the feather noise). The layer's
//  alpha is ONE global transparency, uniform over the whole stroke. The
//  lateral field is still WRITTEN by the cover pass (uLayerEdge, the MIN
//  coordinate) as the layer's structure, but no longer shapes the alpha.
//
//  The film composite is a coefficient-space lerp — the engine's one
//  subtractive pigment mix — never a mix of display reflectances (261125: the
//  retired band encoder averaged nonlinear Kubelka-Munk bands and produced the
//  pale fringe, no pickup, smoothed feather noise and rectangular patches).
//
//  The layer owns three targets: its ink pair (the same two RGBA16F
//  attachments a sheet's ink has), its film pair (cover at attachment 0, the
//  MIN lateral coordinate at attachment 1) and its thickness. Nothing here
//  edits displayFS / bristleCoverFS / bristleDepositFS: the shipped compositor
//  is byte-identical at amount 0 by construction, and the amount-0 bypass is a
//  branch in the Engine, never a value in these shaders.
// ============================================================

/**
 * Spec 10, retired 2026-11-27 by the artist's live ruling: the layer's alpha
 * is ONE GLOBAL TRANSPARENCY — the same weight over the whole stroke. The
 * lateral falloff (1 − amount · u^e) produced a partial-alpha rim whose
 * exposed per-run texture read as a zebra band wherever the stroke's edge
 * crossed a contrasting under; the artist's tested replacement is uniform.
 * One shared function, so the merge, the two union passes and the live
 * display cannot disagree: `amount` is the amount (0 opaque, 1 fully
 * transparent); the falloff and the lateral coordinate no longer participate.
 * Amount 0 never reaches here — the Engine's amount-0 branch allocates no
 * layer — and evaluates to 1 everywhere if it did.
 */
export const LATERAL_WEIGHT = `
float lateralWeight(float amount){
  return 1.0 - clamp(amount, 0.0, 1.0);
}`;

/**
 * quick 261128-r9p — THE STROKE LAYER'S EDGE BLUR (Edge blur / Edge blur
 * falloff), law D-05. A READ FILTER at the silhouette, never a deposit change
 * and never a separate pass. The kernel is the 261128-pfd pair-symmetric
 * masked gather applied to the layer's raw fields: for a field x at uv,
 *
 *     blur(x)(uv) = x(uv) + Σ over the 16 ring taps j of pair_j · (1/16) · (x(tap_j) − x(uv))
 *
 * with taps at radii r/2 and r in eight directions, and
 * pair_j = min(m(uv), m(tap_j)) — the mask-CONFINED symmetric pair (D-06,
 * quick 261129-fxe). A zero-mask interior tap therefore exchanges NOTHING
 * with the masked band: the blur is confined to the masked band and its
 * outward spill, so it can never drag the core. (The retired mean pair
 * ½·(mC + mT) exchanged at half weight even where one side of the pair was
 * exactly zero — the second cause of the whole-brush blur, live 2026-11-29.)
 * min is symmetric in (i, j) with symmetric weights, so the operator is
 * still exactly mass-conserving at any mask — a blur redistributes, never
 * erodes — and every output is a convex mix of the centre and the local
 * hull, so no peak rises.
 *
 * D-05 (the artist's law; the per-factor gather measured −9.9 % stroke
 * absorbance): what is committed is the blurred PRODUCT of the RAW weight and
 * the RAW channel — blur(a0·channel0), NEVER the product of two separately
 * blurred fields blur(a0)·blur(channel0), which loses the covariance and
 * erodes mass. `slbProduct` is that ONE gather for every committed channel:
 * it multiplies the raw cover by the raw channel BEFORE the pair weight and
 * returns the blurred product (vec4, so the RGBA ink pair and the scalar
 * relief share it — the relief reads .x). `slbCover` is the blurred cover
 * alone, the ONE weight the sheet attenuation and the cover union use. No
 * helper returns a separately blurred channel.
 *
 * The rim mask (D-03): m(p) = clamp(2·(1 − coverMean9(p, reach)), 0, 1),
 * where coverMean9 is the raw cover at the centre plus the 8 directions at
 * the reach radius. Reach is the D-06 4..16 texel ramp (Engine.ts
 * EDGE_BLUR_REACH_MIN/MAX), never 0 and never 40, so falloff 0 still softens
 * the contour and falloff 100 is a band, not a whole-brush blur. An out-of-sheet tap
 * reads cover 0 for the mask and is DROPPED from every sum (its term
 * contributes 0) — never clamp-to-edge, which would duplicate the border
 * paint.
 *
 * NEUTRAL BY BRANCH: uBlurOn is 0 whenever the Edge-blur amount is 0, every
 * helper returns its raw product verbatim at that branch, and the merge's
 * neutral branch is the shipped mix itself, so Edge blur 0 dispatches no
 * gather and reproduces the pre-change bytes.
 */
export const STROKE_LAYER_BLUR = `
uniform float uBlurOn;      // 1 while Edge blur > 0; 0 is the neutral branch
uniform float uBlurRadius;  // the outer ring radius, document texels
uniform float uBlurReach;   // the rim mask's reach, document texels
uniform vec2 uBlurSheet;    // the sheet size, document texels

float slbMask(sampler2D coverTex, vec2 uv){
  if (uBlurOn <= 0.0) return 0.0;
  float m = clamp(texture(coverTex, uv).x, 0.0, 1.0);
  vec2 step0 = uBlurReach / max(uBlurSheet, vec2(1.0));
  for (int i = 0; i < 8; i++){
    float a = float(i) * 0.7853981633974483;               // π/4
    vec2 tap = uv + vec2(cos(a), sin(a)) * step0;
    if (tap.x >= 0.0 && tap.y >= 0.0 && tap.x <= 1.0 && tap.y <= 1.0){
      m += clamp(texture(coverTex, tap).x, 0.0, 1.0);
    }
  }
  return clamp(2.0 * (1.0 - m / 9.0), 0.0, 1.0);
}

// D-06 (quick 261129-fxe): the mask-CONFINED pair — min, never the mean. A
// zero-mask interior tap exchanges exactly nothing with the masked band (the
// mean let a masked tap drag the core at half weight). min is symmetric, so
// mass conservation, the convex-mix property and "the peak never rises" hold.
float slbPair(float mC, float mT){
  return min(mC, mT);
}

// The blurred cover alone: the ONE weight (aEff = lateralWeight·slbCover).
float slbCover(sampler2D coverTex, vec2 uv){
  float v = texture(coverTex, uv).x;
  if (uBlurOn <= 0.0) return v;
  float mC = slbMask(coverTex, uv);
  vec2 ring = uBlurRadius / max(uBlurSheet, vec2(1.0));
  float sum = 0.0;
  for (int i = 0; i < 16; i++){
    float a = float(i % 8) * 0.7853981633974483;           // π/4
    vec2 tap = uv + vec2(cos(a), sin(a)) * ring * (i < 8 ? 0.5 : 1.0);
    if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;
    sum += slbPair(mC, slbMask(coverTex, tap)) * (texture(coverTex, tap).x - v);
  }
  return v + sum * (1.0 / 16.0);
}

// The blurred replace-weight numerator (quick 261221-fte): the slbCover kernel
// on the Y lane — Σ pair·(λ·cover) in delta form.
float slbReplaceW(sampler2D coverTex, vec2 uv){
  float v = texture(coverTex, uv).y;
  if (uBlurOn <= 0.0) return v;
  float mC = slbMask(coverTex, uv);
  vec2 ring = uBlurRadius / max(uBlurSheet, vec2(1.0));
  float sum = 0.0;
  for (int i = 0; i < 16; i++){
    float a = float(i % 8) * 0.7853981633974483;           // π/4
    vec2 tap = uv + vec2(cos(a), sin(a)) * ring * (i < 8 ? 0.5 : 1.0);
    if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;
    sum += slbPair(mC, slbMask(coverTex, tap)) * (texture(coverTex, tap).y - v);
  }
  return v + sum * (1.0 / 16.0);
}

// The ONE committed-channel gather (D-05): the raw cover multiplies the raw
// channel BEFORE the pair weight, so the output is blur(a0·channel0) — a
// blurred product, never the product of two blurred fields.
vec4 slbProduct(sampler2D channelTex, sampler2D coverTex, vec2 uv){
  vec4 v = texture(coverTex, uv).x * texture(channelTex, uv);
  if (uBlurOn <= 0.0) return v;
  float mC = slbMask(coverTex, uv);
  vec2 ring = uBlurRadius / max(uBlurSheet, vec2(1.0));
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 16; i++){
    float a = float(i % 8) * 0.7853981633974483;           // π/4
    vec2 tap = uv + vec2(cos(a), sin(a)) * ring * (i < 8 ? 0.5 : 1.0);
    if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;
    sum += slbPair(mC, slbMask(coverTex, tap)) * (texture(coverTex, tap).x * texture(channelTex, tap) - v);
  }
  return v + sum * (1.0 / 16.0);
}`;

/**
 * quick 261208-ize — THE MOTION LAYER BLUR: a REAL directional convolution of
 * the stroke layer's premultiplied film along the stored per-texel travel
 * direction.
 *
 * A plain weighted average REPLACES the film: each raw attachment is
 * convolved along ±dir with 17 triangle-weighted taps at q = i/8 − 1 in
 * [-1, 1] — the camera-shutter exposure integral, matching the artist's
 * Photoshop directional-blur reference. Out-of-sheet taps are DROPPED and
 * the weights RENORMALISED over the taps actually used (Σw_used), so the
 * film's mass is conserved at the sheet borders. There is NO union with the
 * raw film, NO cover rim mask, NO min-confined pair and NO centre-anchored
 * delta: those preserved the source glyph structure and blocked the ink from
 * spreading — the artist rejected round 3 (2026-12-08) because the glyphs
 * stayed crisp under a faint smear instead of integrating into a streak.
 * The one exception is the fallback: a zero direction vector, or a texel
 * whose reach samples nothing in-sheet, returns its raw sample (v).
 *
 * The product channel is D-05: the raw cover multiplies the raw channel
 * BEFORE the kernel — blur(a0·channel0), never blur(a0)·blur(channel0).
 *
 * NEUTRAL BY BRANCH: uMlbOn is 0 unless a Solid Bristle motion stroke is
 * live; every helper then returns its raw sample. The merge and display
 * programs never declare these uniforms — the Edge law's text stays
 * byte-identical. Only the motion mirror programs interpolate this snippet.
 */
export const STROKE_LAYER_MOTION = `
uniform float uMlbOn;       // 1 while a Solid Bristle motion stroke is live
uniform float uMlbReach;    // the row's reach in document texels, each way
uniform vec2 uMlbSheet;     // the sheet size, document texels
uniform sampler2D uMlbDir;  // RG16F: the per-texel travel unit vector

// The blurred raw field along ±dir: 17 symmetric triangle-weighted taps, a
// plain normalised average (Σw_used — the border law). A zero direction
// vector degrades to the identity.
float mlbField(sampler2D fieldTex, vec2 uv){
  float v = texture(fieldTex, uv).x;
  if (uMlbOn <= 0.0) return v;
  vec2 dv = texture(uMlbDir, uv).xy;
  vec2 dir = dot(dv, dv) > 1e-8 ? normalize(dv) : vec2(0.0);
  vec2 step1 = dir * (uMlbReach / max(uMlbSheet, vec2(1.0)));
  float sum = 0.0;
  float wsum = 0.0;
  for (int i = 0; i < 17; i++){
    float q = float(i) * 0.125 - 1.0;
    vec2 tap = uv + step1 * q;
    if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;
    float w = 1.0 - abs(q);
    sum += w * texture(fieldTex, tap).x;
    wsum += w;
  }
  return wsum > 1e-6 ? sum / wsum : v;
}

// The same 17-tap average reading the layer film's replace-weight lane (.y).
float mlbFieldY(sampler2D fieldTex, vec2 uv){
  float v = texture(fieldTex, uv).y;
  if (uMlbOn <= 0.0) return v;
  vec2 dv = texture(uMlbDir, uv).xy;
  vec2 dir = dot(dv, dv) > 1e-8 ? normalize(dv) : vec2(0.0);
  vec2 step1 = dir * (uMlbReach / max(uMlbSheet, vec2(1.0)));
  float sum = 0.0;
  float wsum = 0.0;
  for (int i = 0; i < 17; i++){
    float q = float(i) * 0.125 - 1.0;
    vec2 tap = uv + step1 * q;
    if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;
    float w = 1.0 - abs(q);
    sum += w * texture(fieldTex, tap).y;
    wsum += w;
  }
  return wsum > 1e-6 ? sum / wsum : v;
}

// D-05: the ONE committed-channel gather — the raw cover multiplies the raw
// channel BEFORE the kernel: blur(a0·channel0), never blur(a0)·blur(c0).
vec4 mlbProduct(sampler2D channelTex, sampler2D coverTex, vec2 uv){
  vec4 v = texture(coverTex, uv).x * texture(channelTex, uv);
  if (uMlbOn <= 0.0) return v;
  vec2 dv = texture(uMlbDir, uv).xy;
  vec2 dir = dot(dv, dv) > 1e-8 ? normalize(dv) : vec2(0.0);
  vec2 step1 = dir * (uMlbReach / max(uMlbSheet, vec2(1.0)));
  vec4 sum = vec4(0.0);
  float wsum = 0.0;
  for (int i = 0; i < 17; i++){
    float q = float(i) * 0.125 - 1.0;
    vec2 tap = uv + step1 * q;
    if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;
    float w = 1.0 - abs(q);
    sum += w * (texture(coverTex, tap).x * texture(channelTex, tap));
    wsum += w;
  }
  return wsum > 1e-6 ? sum / wsum : v;
}`;

/**
 * The layer alpha law — ONE snippet shared verbatim by the merge and the two
 * union passes, so the three can never disagree. `uCoverL` is layerFilm's
 * cover attachment; `uEdgeFade` is the global transparency amount (0
 * neutral). The lateral fade is retired (2026-11-27): LATERAL_WEIGHT is
 * uniform over the stroke. quick 261128-r9p: the cover read is the BLURRED
 * layer cover (slbCover from STROKE_LAYER_BLUR), so the display and the
 * commit read one edge-blur law; at Edge blur 0 it returns the raw cover.
 */
const STROKE_LAYER_ALPHA = `${LATERAL_WEIGHT}
uniform sampler2D uCoverL;
uniform float uEdgeFade;
float layerAEff(vec2 uv){
  return clamp(lateralWeight(uEdgeFade) * slbCover(uCoverL, uv), 0.0, 1.0);
}
float layerReplaceW(vec2 uv){
  return clamp(lateralWeight(uEdgeFade) * slbReplaceW(uCoverL, uv), 0.0, 1.0);
}`;

/**
 * The layer film's reset at stroke start: cover 0, lateral 1. `clearTarget`
 * cannot be reused — it zeroes every attachment, and a lateral field of 0
 * would read every texel as "core" (u = 0) before the first dab covers it.
 */
export const strokeLayerClearFS = `${HEADER}
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
layout(location=2) out vec4 o2;
void main(){
  o0 = vec4(0.0);
  o1 = vec4(1.0);
  o2 = vec4(0.0);
}`;

/**
 * quick 261208-ize — the DIRECTION WRITE: one tiny pass stamps a dab's local
 * travel tangent (tipStrokeAngle — the per-dab field eachDab maintains; NEVER
 * the brush angle the gather rotates by) into the RG16F direction target over
 * the dab rect grown by the blur reach.
 */
export const strokeLayerDirFS = `${HEADER}
uniform vec2 uDirVec;      // the dab's travel tangent, aspect-corrected doc frame
layout(location=0) out vec4 o0;
void main(){
  o0 = vec4(uDirVec, 0.0, 0.0);
}`;

/**
 * quick 261208-ize — MOTION MIRROR PASS B (runs FIRST): the directional
 * convolution of the raw layer FILM, stored as a PURE BLUR. o0 is the
 * blurred cover (the ONE weight); the relief and the law channels are the
 * blurred products NORMALISED by the blurred cover (mlbProduct / coverB,
 * guarded), so the merge and the display — binding these textures in place
 * of the raw layer with uBlurOn forced 0 — reconstruct weight·blur(raw)
 * exactly through the shipped neutral mix. Live = committed by construction.
 */
export const strokeLayerMotionFilmFS = `${HEADER}
uniform vec2 uOutSize;
uniform sampler2D uCoverR;   // raw layer cover (layerFilm attachment 0)
uniform sampler2D uReliefR;  // raw layer thickness (layerRelief)
uniform sampler2D uLawR;     // raw layer surface law (layerFilm attachment 2)
layout(location=0) out vec4 o0;   // coverB
layout(location=1) out vec4 o1;   // blur(a0·relief) / coverB
layout(location=2) out vec4 o2;   // blur(a0·law) / coverB
${STROKE_LAYER_MOTION}
void main(){
  vec2 uv = gl_FragCoord.xy / uOutSize;
  float coverB = mlbField(uCoverR, uv);
  float replaceB = mlbFieldY(uCoverR, uv);
  float inv = coverB > 1e-4 ? 1.0 / coverB : 0.0;
  o0 = vec4(coverB, replaceB, 0.0, 0.0);
  o1 = vec4(mlbProduct(uReliefR, uCoverR, uv).x * inv, 0.0, 0.0, 0.0);
  o2 = vec4(mlbProduct(uLawR, uCoverR, uv).x * inv, 0.0, 0.0, 0.0);
}`;

/**
 * quick 261208-ize — MOTION MIRROR PASS A: the ink pair's directional
 * convolution, blur(a0·channel) per coefficient and per half, normalised by
 * pass B's blurred cover so the shipped neutral mix
 * (mix(film_S, layerA, weight·coverB)) reconstructs weight·blur(a0·channel).
 * Runs AFTER pass B; reads the CURRENT raw layer ink (the read halves are the
 * authoritative deposit state inside a stroke).
 */
export const strokeLayerMotionInkFS = `${HEADER}
uniform vec2 uOutSize;
uniform sampler2D uCoverR;   // raw layer cover (the product operand)
uniform sampler2D uCoverB;   // pass B's blurred cover (the divisor)
uniform sampler2D uInkAR;    // raw layer ink, A half
uniform sampler2D uInkBR;    // raw layer ink, B half
layout(location=0) out vec4 o0;   // blur(a0·inkA) / coverB
layout(location=1) out vec4 o1;   // blur(a0·inkB) / coverB
${STROKE_LAYER_MOTION}
void main(){
  vec2 uv = gl_FragCoord.xy / uOutSize;
  float coverB = texture(uCoverB, uv).x;
  float inv = coverB > 1e-4 ? 1.0 / coverB : 0.0;
  o0 = mlbProduct(uInkAR, uCoverR, uv) * inv;
  o1 = mlbProduct(uInkBR, uCoverR, uv) * inv;
}`;

/**
 * The layer's ONE coverage write per dab, in THREE attachments:
 *   0: the shipped cover lerp's payload — `vec4(target, 0, 0, a)` blended
 *      (ONE, ONE_MINUS_SRC_ALPHA), byte-for-byte the law bristleCoverFS
 *      applies to the sheet;
 *   1: the lateral coordinate `clamp(|across| / uLayerEdge, 0, 1)` blended
 *      with (MIN), so the layer keeps the MINIMUM over its covering dabs.
 *      `uLayerEdge` is BRISTLE_LAYER_EDGE (0.9 of the nominal footprint): the
 *      coordinate reaches 1 at the stroke's VISUAL edge, not at the old 0.66
 *      silhouette — measured at 2048, 0.66 saturated inside the deposit.
 *   2: Q2b's surface-LAW channel — the RAW gather alpha `vec4(g.alpha, …)`
 *      blended (ONE, ONE_MINUS_SRC_ALPHA), never `uCoverTarget·g.alpha`: the
 *      opacity factor must not enter the law; the fourth merge pass converts
 *      this channel into the sheet marker's union.
 *
 * A copy of bristleCoverFS's body — the gather and its guard included — that
 * recomputes the dab frame in main(): the shipped gather is never widened
 * (the photo-print gather adds the extended `shape` field on its own variant,
 * quick 261228-fmr) and the shipped program is untouched.
 */
export const bristleCoverLayerFS = `${HEADER}${BRISTLE_GATHER}
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
layout(location=2) out vec4 o2;
uniform float uCoverTarget;       // bristleBodyAlpha · carried alpha
uniform float uReplaceW;          // the dab's per-dab Replace level (per-texel weight numerator)
uniform float uLayerEdge;         // the lateral field's anchor (BRISTLE_LAYER_EDGE)
uniform float uBlend;             // 261226-qeu: the Blend stroke's blank-paper gate
uniform float uBlendIgnoreMask;   // 261227-ctf: 1 = ignore the Blend paint mask (skip the blank-paper gate)
void main(){
  vec2 p = vUv - uPoint;
  p.x *= uSheetAspect;
  vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;
  if (abs(q.x) > 1.15 || abs(q.y) > 1.15) discard;
  Gathered g = gatherBristle(vUv);
  float a = clamp(g.coverage, 0.0, 1.0);
  if (a <= 1e-3) discard;
  // 261226-qeu / 261227-ctf: the Blend stroke's blank-paper gate — same ramp as
  // the deposit; runs unless the ignore-mask option is on.
  if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));
  if (a <= 1e-3) discard;
  // §3.3 (261119-pod): the smear carries the cover toward the snapshot's
  // COVER alpha through the SAME helper and guard as bristleCoverFS.
  //
  // 261126 (edge-leg, Law 2): NOT on the stroke layer. The layer's cover is
  // the STROKE's own film, so dragging it toward the sheet's cover (the under)
  // pulled cover_L down to the under's ~0.8 every dab and let the under show
  // through the stroke's core (measured: 0.76–0.87 against 1.00 at Pickup 0).
  // The layer's colour pickup is the ink's job above; its cover is the deposit
  // weight, exactly as at Pickup 0. The sheet path keeps the arm verbatim.
  float target = a * uCoverTarget * g.alpha;
  if (uSmear > 0.0 && uSmearSmooth < 0.5) {
    float smear = smearWeight(g.nearest, uAlongPx + q.y * uHalfWidthPx, mix(wetAt(vUv), 1.0, uBlend));
    vec4 snapA = texture(uSnapA, vUv);
    vec4 snapB = texture(uSnapB, vUv);
    float own2 = dot(uPigmentA, uPigmentA) + dot(uPigmentB, uPigmentB);
    float can2 = dot(snapA, snapA) + dot(snapB.xyz, snapB.xyz);
    float cross7 = dot(uPigmentA, snapA) + dot(uPigmentB, snapB.xyz);
    float samePaint = cross7 / sqrt(max(own2 * can2, 1e-8));
    smear *= 1.0 - smoothstep(0.975, 0.995, samePaint);
    target = mix(target, a * uCoverTarget * snapB.a, smear);
  }
  o0 = vec4(target, uReplaceW * target, 0.0, a);
  // The lateral field: the dab's across coordinate in VISUAL-EDGE units, so
  // u = 1 lands where the deposit's cover ends (uLayerEdge · uRadius).
  o1 = vec4(clamp(abs(q.x) / max(uLayerEdge, 1e-4), 0.0, 1.0));
  // Q2b: the surface-law channel — the raw gather alpha, never the cover's
  // Body-weighted target. The smear arm above never enters it.
  o2 = vec4(g.alpha, 0.0, 0.0, g.alpha);
}`;

/**
 * THE STROKE-END MERGE — ONE LERP IN PIGMENT SPACE (261125, Spec 10 v2).
 *
 * Per texel it reads the sheet's film (`ink + fixed`), the layer's film (its
 * two ink attachments) and the frozen lateral alpha `aEff` (STROKE_LAYER_ALPHA:
 * `lateralWeight(u, amount, b)·cover_L`, u = 0 on the centre line, 1 at the
 * visual edge), and writes the COMPONENT-WISE coefficient mix
 *
 *     t_out = mix(t_sheet, t_L, aEff)        t = (absorbs 0..3, 4..6, S)
 *     ink   = t_out − fixed
 *
 * This is the engine's ONE subtractive lerp: averaging the ABSORBANCE
 * coefficients is what makes yellow over blue read green. The retired encoder
 * mixed DISPLAY REFLECTANCE bands (`aEff·band_L + (1−aEff)·band_S`) and refit
 * the sheet's seven coefficients + S with a bounded Levenberg–Marquardt solve;
 * averaging the nonlinear Kubelka-Munk reflectance is what produced the pale
 * lavender fringe, no pickup, smoothed feather noise and rectangular patches.
 *
 * No band value, no seed, no fit and no granulation division enters here. The
 * display's granulation `k` and 5-tap film blur are the compositor's own
 * steps, applied once to whatever this stores — so the merge is POINTWISE
 * while the Edge blur is off, and the layer's feather noise survives verbatim.
 *
 * quick 261128-r9p (D-05): while Edge blur is on, the committed contribution
 * is the blurred PRODUCT of the raw weight and the raw channel,
 * weight·blur(a0·channel0) — one rim mask serves the whole RGBA pair — and
 * the film law reads `film_out = (1 − aEff)·film_S + weight·blur(a0·channel0)`.
 * Two exact endpoints skip the mix: aEff >= 1 − 1e-4 writes the law's limit
 * weight·blur(a0·channel0), and aEff <= 1e-4 copies the sheet's raw ink
 * through (the merge renders into ink.write and the whole rect is blitted
 * back, so every texel must be written). uBlurOn 0 takes the shipped mix
 * verbatim, so Edge blur 0 reproduces the pre-change bytes exactly.
 */
export const strokeLayerMergeFS = `${HEADER}precision highp int;
uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uLayerA, uLayerB;
uniform vec2 uOutSize;
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;
${STROKE_LAYER_BLUR}
${STROKE_LAYER_ALPHA}
void main(){
  vec2 uv = gl_FragCoord.xy / uOutSize;
  float aEff = layerAEff(uv);
  vec4 inkA = texture(uInkA, uv);
  vec4 inkB = texture(uInkB, uv);
  vec4 fixedA = texture(uFixedA, uv);
  vec4 fixedB = texture(uFixedB, uv);

  // D-05: the committed contribution is the blurred PRODUCT blur(a0·channel0)
  // of the raw cover and the raw channel; a0 carries the global weight, so
  // the contribution is weight·slbProduct. Never a separately blurred channel.
  if (uBlurOn > 0.0){
    float weight = lateralWeight(uEdgeFade);
    vec4 contributionA = weight * slbProduct(uLayerA, uCoverL, uv);
    vec4 contributionB = weight * slbProduct(uLayerB, uCoverL, uv);
    if (aEff >= 1.0 - 1e-4){
      oA = contributionA - fixedA;
      oB = vec4(contributionB.rgb - fixedB.rgb, max(contributionB.a, 0.0) - fixedB.a);
      return;
    }
    if (aEff <= 1e-4){
      oA = inkA;
      oB = inkB;
      return;
    }
    // film_out = (1 − aEff)·film_S + weight·blur(a0·channel0), in storage form.
    oA = (inkA + fixedA) * (1.0 - aEff) + contributionA - fixedA;
    oB = vec4(
      (inkB.rgb + fixedB.rgb) * (1.0 - aEff) + contributionB.rgb - fixedB.rgb,
      max((inkB.a + fixedB.a) * (1.0 - aEff) + contributionB.a - fixedB.a, 0.0));
    return;
  }

  // The shipped neutral path, verbatim: Edge blur 0 never gathers.
  vec4 layerA = texture(uLayerA, uv);
  vec4 layerB = texture(uLayerB, uv);
  if (aEff >= 1.0 - 1e-4){
    oA = layerA - fixedA;
    oB = vec4(layerB.rgb - fixedB.rgb, max(layerB.a, 0.0) - fixedB.a);
    return;
  }
  if (aEff <= 1e-4){
    oA = inkA;
    oB = inkB;
    return;
  }
  oA = mix(inkA + fixedA, layerA, aEff) - fixedA;
  oB = vec4(
    mix(inkB.rgb + fixedB.rgb, layerB.rgb, aEff) - fixedB.rgb,
    max(mix(inkB.a + fixedB.a, layerB.a, aEff) - fixedB.a, 0.0));
}`;

/** The merge's coverage union: `cover_out = 1 − (1 − cover_S)·(1 − aEff)`. */
export const strokeLayerCoverFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uCoverS;
uniform vec2 uOutSize;
${STROKE_LAYER_BLUR}
${STROKE_LAYER_ALPHA}
void main(){
  vec2 uv = gl_FragCoord.xy / uOutSize;
  o0 = vec4(1.0 - (1.0 - texture(uCoverS, uv).x) * (1.0 - layerAEff(uv)));
}`;

/**
 * The merge's thickness union. Shipped law: `relief_out = relief_S + aEff ·
 * relief_L`; quick 261128-r9p (D-05) reads `relief_out = relief_S +
 * weight·blur(a0·relief0)` while Edge blur is on, so the committed thickness
 * carries the same blurred product as the ink pair. Quick 261221-fte
 * (per-texel Replace weight): the sheet relief is scaled by `1 − w` before the
 * layer relief joins — `relief_out = relief_S·(1 − w) + aEff·relief_L` — where
 * w is the blurred weight lane of the layer film's Y channel (λ·cover); 0
 * recovers the shipped additive union byte-for-byte. 261222-fhh Law 2: while a
 * Medium burial stroke is open (uLevelActive) the old sheet relief is equalized
 * through evalBase( — toward the painted-weighted 9-tap local mean by
 * level*coverage, then toward the kept mean by the per-texel Replace weight —
 * before the layer relief joins.
 */
export const strokeLayerReliefFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uReliefS, uReliefL;
uniform sampler2D uMarker;
uniform float uBurialThick, uLevelBase, uKeepBase, uLevelRadiusPx, uLevelActive;
uniform vec2 uOutSize;
${STROKE_LAYER_BLUR}
${STROKE_LAYER_ALPHA}
${TOOTH_LEVEL_GLSL}
${sampleOldMeanGLSL('uReliefS', 'uOutSize')}
void main(){
  vec2 uv = gl_FragCoord.xy / uOutSize;
  if (uLevelActive > 0.5){
    // 261222-fhh Law 2: equalize the old relief toward its painted-weighted
    // local mean, then toward the kept mean by the per-texel Replace weight.
    float tS = texture(uReliefS, uv).x;
    float tAvgS = (tS > 1e-4) ? sampleOldMean(uv, uLevelRadiusPx) : tS;
    float base = evalBase(tS, tAvgS, layerAEff(uv), layerReplaceW(uv), uLevelBase, uKeepBase);
    if (uBlurOn > 0.0){
      // D-05: the blurred PRODUCT of the raw weight and the raw thickness.
      o0 = vec4(base + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x);
      return;
    }
    o0 = vec4(base + layerAEff(uv) * texture(uReliefL, uv).x);
    return;
  }
  if (uBlurOn > 0.0){
    // D-05: the blurred PRODUCT of the raw weight and the raw thickness.
    o0 = vec4(texture(uReliefS, uv).x * (1.0 - layerReplaceW(uv)) + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x);
    return;
  }
  o0 = vec4(texture(uReliefS, uv).x * (1.0 - layerReplaceW(uv)) + layerAEff(uv) * texture(uReliefL, uv).x);
}`;

/**
 * Solid Bristle Q2b (261206-gjh) + quick 261220-ibm — the merge's FOURTH pass:
 * the surface RG union. R = `1 − (1 − m_S)·(1 − law)` on the sheet marker's R
 * (law = clamp(slbCover(uLayerLaw), 0, 1)); G = the old numerator kept on the
 * unmarked part plus the live stroke's own Emboss gain on the law part — the
 * exact formula the layer display arm evaluates with its live gain uniform.
 * The law channel is layerFilm's attachment 2 (the raw gather alpha); NO
 * uEdgeFade/lateralWeight is read — the opacity factor never enters the law.
 * The same Edge-blur law (STROKE_LAYER_BLUR) applies, so a blur spill is
 * marked exactly as the live display shows it (live = committed), and at
 * Edge blur 0 the union collapses to the direct stamp's per-dab accumulation
 * on the same dabs. 261222-fhh Law 1: pass 4 also propagates the marker's B
 * lane (the burial-thickness numerator) — `m.z * (1 − law) + uMarkerBurial * law`
 * — since the sheet marker is RGBA16F and solidK reads .xyz.
 */
export const strokeLayerMarkerFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uMarkerS, uLayerLaw;
uniform float uMarkerGain;
uniform float uMarkerBurial;
uniform vec2 uOutSize;
${STROKE_LAYER_BLUR}
void main(){
  vec2 uv = gl_FragCoord.xy / uOutSize;
  vec3 m = texture(uMarkerS, uv).xyz;
  float law = clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);
  float w = 1.0 - (1.0 - m.x) * (1.0 - law);
  o0 = vec4(w, m.y * (1.0 - law) + uMarkerGain * law, m.z * (1.0 - law) + uMarkerBurial * law, 0.0);
}`;

// Paper, generated per document and whenever the paper is changed, in two passes.
// paperFieldFS builds the sheet's procedural field into a half-float target:
//   x = height 0..1 (mean ~0.5), y = mottle 0..1 (fibre clumping, 0.5 neutral),
//   z = fleck 0..1 (0.5 none, below: dark speck, above: light fibre).
// paperLightFS then lights the height from the upper left and packs the paper texture.
// Positions are in "units": a texel of a 1100-texel-tall sheet, about 0.18 mm, so the
// grain looks the same at any document size.
export const paperFieldFS = `${HEADER}
out vec4 o;
uniform vec2 uRes, uOffset;   // target size and where it sits on the sheet (texels)
uniform float uScale;         // units per texel
uniform float uSeed;
uniform int uKind;
const float PI = 3.14159265;

uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float hash(vec2 c, float salt){
  ivec2 i = ivec2(floor(c));
  return float(pcg(uint(i.x) + pcg(uint(i.y) + pcg(uint(salt) + uint(uSeed * 7919.0))))) * (1.0 / 4294967296.0);
}
vec2 hash2(vec2 c, float salt){ return vec2(hash(c, salt), hash(c, salt + 1.0)); }
float vnoise(vec2 p, float salt){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i, salt), hash(i + vec2(1.0, 0.0), salt), f.x),
             mix(hash(i + vec2(0.0, 1.0), salt), hash(i + vec2(1.0, 1.0), salt), f.x), f.y);
}
// normalised to 0..1; each octave rotated so the lattice never shows
float fbm(vec2 p, int oct, float salt){
  float v = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 6; i++){
    if (i >= oct) break;
    v += a * vnoise(p, salt + float(i) * 13.0); n += a;
    p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.03 + 17.1; a *= 0.5;
  }
  return v / n;
}
// distances to the nearest and second-nearest of a jittered lattice of points
vec2 cells(vec2 p, float jitter, float salt){
  vec2 i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 c = vec2(x, y);
    float d = length(c + 0.5 + (hash2(i + c, salt) - 0.5) * jitter - f);
    if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(d1, d2);
}
// Rounded hills of random size and height scattered on a jittered grid; never polygonal
// like cells, because neighbouring hills simply add up. Roughly 0..1.
float blobs(vec2 p, float salt){
  vec2 i = floor(p), f = fract(p);
  float h = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 c = vec2(x, y);
    vec4 r = vec4(hash2(i + c, salt), hash2(i + c, salt + 2.0));
    vec2 d = c + r.xy - f;
    float rad = 0.35 + 0.4 * r.z;
    h += (0.5 + 0.5 * r.w) * exp(-dot(d, d) / (rad * rad));
  }
  return h * 0.75;
}
float segment(vec2 p, vec2 a, vec2 b){
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
// Thin strands scattered over a grid of 'cell' units, up to 'len' cells long and 'width'
// units wide; returns the coverage of the nearest. 'along' lines them up with x, the
// way a paper machine lays its fibres; 'density' is the share of grid slots that hold one.
float fibres(vec2 p, float cell, float len, float width, float density, float along, float salt){
  p /= cell;
  vec2 i = floor(p);
  float cov = 0.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){
    vec2 c = i + vec2(x, y);
    for (int k = 0; k < 2; k++){
      float s = salt + float(k) * 31.0;
      vec4 h = vec4(hash2(c, s), hash2(c, s + 2.0));
      if (h.w < density){
        float a = (h.z - 0.5) * PI * (1.0 - along);
        vec2 d = vec2(cos(a), sin(a)) * len * (0.35 + 0.65 * hash(c, s + 4.0)) * 0.5;
        float dist = segment(p, c + h.xy - d, c + h.xy + d) * cell;
        cov = max(cov, (1.0 - smoothstep(width * 0.5, width * 0.5 + 0.9, dist)) * (0.55 + 0.45 * hash(c, s + 5.0)));
      }
    }
  }
  return cov;
}
// small round specks: coverage of the nearest, 'density' of grid slots hold one
float specks(vec2 p, float cell, float radius, float density, float salt){
  vec2 i = floor(p / cell), f = p / cell - i;
  float cov = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 c = vec2(x, y);
    if (hash(i + c, salt + 2.0) < density){
      float r = radius * (0.4 + 0.6 * hash(i + c, salt + 3.0));
      float d = length(c + hash2(i + c, salt) - f) * cell;
      cov = max(cov, 1.0 - smoothstep(r * 0.6, r + 0.6, d));
    }
  }
  return cov;
}
// distance to the nearest centre of a hexagonal lattice with spacing 1
float hexDist(vec2 p){
  const vec2 s = vec2(1.0, 1.7320508);
  vec2 a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5;
  return min(length(a), length(b));
}
vec2 warp(vec2 p, float freq, float amount, float salt){
  return p + (vec2(fbm(p * freq, 3, salt), fbm(p * freq, 3, salt + 50.0)) - 0.5) * amount;
}

// Cold press: rounded, irregular bumps of mixed size (~0.5-2 mm) over a fine felt.
vec3 coldPress(vec2 p){
  vec2 q = warp(p, 0.02, 10.0, 100.0);
  float hills = blobs(q / 11.0, 110.0) * 0.6 + blobs(q / 5.5, 115.0) * 0.4;
  float h = hills * 0.5 + fbm(q * 0.09, 5, 120.0) * 0.38 + vnoise(p * 0.5, 130.0) * 0.12;
  return vec3(0.5 + (h - 0.5) * 1.3, fbm(p * 0.012, 4, 140.0), 0.5);
}
// Hot press: pressed nearly flat; only a faint felt and the fibres show.
vec3 hotPress(vec2 p){
  float h = fbm(p * 0.06, 4, 200.0) * 0.6 + vnoise(p * 0.4, 210.0) * 0.25 + fibres(p, 16.0, 2.5, 0.8, 0.3, 0.0, 220.0) * 0.05;
  return vec3(0.5 + (h - 0.4) * 0.45, fbm(p * 0.01, 4, 230.0), 0.5);
}
// Rough: big knobbly hills (~2-4 mm) with deep valleys between them.
vec3 rough(vec2 p){
  vec2 q = warp(p, 0.01, 40.0, 300.0);
  // hill size varies across the sheet, as on a mould-made rough
  float big = smoothstep(0.3, 0.7, fbm(p * 0.006, 3, 305.0));
  float hills = blobs(q / 26.0, 310.0) * (0.35 + 0.4 * big) + blobs(q / 12.0, 315.0) * (0.45 - 0.25 * big);
  float h = hills * 0.65 + fbm(q * 0.06, 5, 320.0) * 0.25 + vnoise(p * 0.45, 325.0) * 0.1;
  return vec3(0.5 + (h - 0.52) * 1.5, fbm(p * 0.01, 4, 330.0), 0.5);
}
// Khadi: handmade, lumpy at every scale, with raised fibres and dark inclusions.
vec3 khadi(vec2 p){
  vec2 q = warp(p, 0.008, 60.0, 400.0);
  float lumps = fbm(q * 0.035, 5, 410.0);
  vec2 c = cells(q / 13.0, 1.0, 420.0);
  float knobs = 1.0 - smoothstep(0.0, 0.9, c.x);
  float fib = fibres(warp(p, 0.05, 8.0, 430.0), 9.0, 3.0, 1.1, 0.6, 0.0, 440.0);
  float h = lumps * 0.5 + knobs * 0.3 + fbm(p * 0.2, 3, 450.0) * 0.16 + fib * 0.03;
  float dark = max(specks(p, 60.0, 2.0, 0.3, 460.0), fibres(warp(p, 0.06, 10.0, 465.0), 110.0, 0.4, 0.9, 0.3, 0.0, 470.0) * 0.6);
  return vec3(0.5 + (h - 0.5) * 1.6, fbm(p * 0.006, 4, 480.0) * 0.7 + fib * 0.25, 0.5 - dark * 0.35 + fib * 0.06);
}
// Washi: smooth and cloudy, a web of long kozo fibres lying on top, the odd bark speck.
vec3 washi(vec2 p){
  vec2 q = warp(p, 0.025, 28.0, 500.0);
  float longF = fibres(q, 42.0, 3.4, 1.3, 0.4, 0.0, 510.0) * (0.6 + 0.4 * vnoise(p * 0.05, 512.0));
  float fineF = fibres(warp(p, 0.05, 10.0, 515.0), 14.0, 3.0, 0.6, 0.45, 0.0, 520.0);
  float h = fbm(p * 0.05, 4, 530.0) * 0.8 + longF * 0.08 + fineF * 0.03;
  float cloud = fbm(p * 0.005, 5, 540.0);
  float bark = specks(p, 70.0, 1.6, 0.18, 550.0);
  return vec3(0.5 + (h - 0.42) * 0.7, cloud * 0.85 + longF * 0.15, 0.5 + longF * 0.16 + fineF * 0.05 - bark * 0.4);
}
// Laid: close laid lines (~1 mm) crossed by chain lines (~25 mm), over a soft felt.
vec3 laid(vec2 p){
  float wob = (fbm(p * vec2(0.004, 0.02), 3, 600.0) - 0.5) * 6.0;
  float lines = pow(0.5 + 0.5 * cos(2.0 * PI * (p.y + wob) / 5.6), 2.0);
  float cx = p.x + (fbm(p * vec2(0.02, 0.004), 3, 610.0) - 0.5) * 8.0;
  float dc = abs(fract(cx / 140.0) - 0.5) * 140.0;   // distance to the nearest chain line
  float chain = 1.0 - smoothstep(1.0, 3.5, dc);
  float h = lines * 0.1 + chain * 0.05 + fbm(p * 0.08, 4, 620.0) * 0.6;
  // the sheet runs a touch thicker beside each chain line, and the laid lines read faintly in the tone
  float tone = 0.5 - 0.12 * exp(-dc / 12.0) - 0.06 * lines + (fbm(p * 0.01, 3, 630.0) - 0.5) * 0.6;
  return vec3(0.5 + (h - 0.36) * 1.1, tone, 0.5);
}
// Canvas: a plain weave of slightly uneven threads under a coat of gesso.
vec3 canvas(vec2 p){
  const float T = 8.0;
  p += (vec2(vnoise(p * 0.02, 700.0), vnoise(p * 0.02, 701.0)) - 0.5) * T * 1.2;
  vec2 c = p / T, i = floor(c), f = fract(c);
  float tx = 0.8 + 0.2 * hash(vec2(i.x, 0.0), 702.0) + 0.3 * (vnoise(vec2(i.x * 5.0, c.y * 0.35), 703.0) - 0.5);
  float ty = 0.8 + 0.2 * hash(vec2(0.0, i.y), 704.0) + 0.3 * (vnoise(vec2(c.x * 0.35, i.y * 5.0), 705.0) - 0.5);
  // where a thread crosses over, it shows as a rice-grain bump along its length;
  // over and under alternate, so the grains make a checkerboard
  vec2 d = f - 0.5;
  bool warpUp = mod(i.x + i.y, 2.0) > 0.5;
  d *= warpUp ? vec2(2.3, 1.15) : vec2(1.15, 2.3);
  float grain = max(0.0, 1.0 - dot(d, d)) * (warpUp ? tx : ty);
  float h = sqrt(grain) * 0.75 + fbm(p * 0.15, 3, 706.0) * 0.25;
  return vec3(0.5 + (h - 0.55) * 1.1, fbm(p * 0.01, 3, 707.0), 0.5);
}
// Toned (Mi-Teintes honeycomb): a regular mesh of shallow pits ~1.5 mm across.
vec3 toned(vec2 p){
  vec2 q = warp(p, 0.05, 7.0, 800.0) / 9.0;
  float d = hexDist(q) * (0.8 + 0.4 * vnoise(q * 2.0, 805.0));
  float rims = smoothstep(0.1, 0.55, d);
  float h = rims * 0.28 + fbm(p * 0.09, 4, 810.0) * 0.6 + fibres(p, 12.0, 2.0, 0.9, 0.35, 0.0, 820.0) * 0.04;
  return vec3(0.5 + (h - 0.42) * 1.2, fbm(p * 0.012, 4, 830.0), 0.5 - specks(p, 60.0, 1.2, 0.2, 840.0) * 0.3);
}
// Kraft: smooth, streaky along the machine direction, with dark bark and recycled flecks.
vec3 kraft(vec2 p){
  float h = fbm(p * 0.07, 4, 900.0) * 0.6 + vnoise(p * 0.35, 910.0) * 0.32 + fibres(p, 10.0, 2.5, 0.9, 0.6, 0.7, 920.0) * 0.04;
  float streak = fbm(p * vec2(0.004, 0.03), 5, 930.0);
  float dark = max(fibres(warp(p, 0.08, 10.0, 935.0), 60.0, 0.35, 0.7, 0.2, 0.6, 940.0) * 0.6, specks(p, 40.0, 1.3, 0.35, 950.0));
  float light = fibres(warp(p, 0.08, 10.0, 955.0), 70.0, 0.4, 1.0, 0.25, 0.5, 960.0);
  return vec3(0.5 + (h - 0.45) * 0.7, streak * 0.8 + fbm(p * 0.01, 3, 970.0) * 0.2, 0.5 - dark * 0.28 + light * 0.12);
}
// Student (cellulose): a felt-pressed texture of small bumps all of one size, evenly spread.
vec3 student(vec2 p){
  vec2 q = warp(p, 0.03, 3.0, 995.0);
  vec2 c = cells(q / 7.0, 0.7, 1000.0);
  float bumps = 1.0 - smoothstep(0.0, 0.7, c.x);
  float h = bumps * 0.6 + fbm(p * 0.12, 3, 1010.0) * 0.4;
  return vec3(0.5 + (h - 0.48) * 1.1, fbm(p * 0.015, 3, 1020.0), 0.5);
}

void main(){
  vec2 p = (vUv * uRes + uOffset) * uScale;
  vec3 f;
  switch (uKind){
    case 1: f = hotPress(p); break;
    case 2: f = rough(p); break;
    case 3: f = khadi(p); break;
    case 4: f = washi(p); break;
    case 5: f = laid(p); break;
    case 6: f = canvas(p); break;
    case 7: f = toned(p); break;
    case 8: f = kraft(p); break;
    case 9: f = student(p); break;
    default: f = coldPress(p);
  }
  o = vec4(clamp(f, 0.0, 1.0), 1.0);
}`;

// Light the field's height from the upper left. Packs the paper texture:
//   r = lit relief (0.5 flat), g = height, b = mottle, a = fleck.
export const paperLightFS = `${HEADER}
out vec4 o;
uniform sampler2D uField;
uniform vec2 uTexel;
uniform float uBump;          // relief strength, already divided by units per texel
void main(){
  vec4 f = texture(uField, vUv);
  float l = texture(uField, vUv - vec2(uTexel.x, 0.0)).x, r = texture(uField, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture(uField, vUv - vec2(0.0, uTexel.y)).x, t = texture(uField, vUv + vec2(0.0, uTexel.y)).x;
  vec3 n = normalize(vec3((l - r) * uBump, (b - t) * uBump, 1.0));
  vec3 L = normalize(vec3(-0.5, 0.6, 0.62));
  // a little ambient occlusion: valleys sit in shadow whichever way the light falls
  float lit = 0.5 + (dot(n, L) - L.z) * 1.3 + (f.x - 0.5) * 0.25;
  o = vec4(clamp(lit, 0.0, 1.0), f.x, f.y, f.z);
}`;

/** The sheet's colour (linear) from a paper texel; shared by the display and the swatches. */
const PAPER_COLOUR = `
uniform vec3 uPaperTint, uFleckTint;
uniform float uMottle;
uniform float uTexture;       // texture strength: 0 a flat sheet of the tint, 1 full relief
// 261222-fhh UAT: the sheet's colour at an EXPLICIT texture coefficient t.
// The Studio screen shows the DOM fond (this sheet at t = 1) multiplied by
// the live canvas, so the surface display arm pre-compensates the transmittance
// against the fond — reading the fond at t = 1 and the target at t = gPaper
// without touching uTexture. paperColourVis/paperColour keep their exact
// shipped arithmetic.
vec3 paperColourT(vec4 paper, vec3 base, float t){
  vec3  c  = base * (1.0 + t * ((paper.r - 0.5) * 0.32 + (paper.b - 0.5) * uMottle * 2.0));
  float fl = (paper.a - 0.5) * 2.0 * t;
  return (fl < 0.0) ? mix(c, uFleckTint, -fl) : mix(c, min(base * 1.1 + 0.02, vec3(1.0)), fl);
}
// 261222-fhh Law 1: paperColourVis scales the paper texture by the Medium
// grain visibility (vis = 1.0 = the shipped paperColour).
vec3 paperColourVis(vec4 paper, vec3 base, float vis){
  float t  = uTexture * vis;
  return paperColourT(paper, base, t);
}
vec3 paperColour(vec4 paper, vec3 base){
  return paperColourVis(paper, base, 1.0);
}`;

/** A paper preview: the sheet with a granulating ultramarine wash across one corner. */
export const paperSwatchFS = `${HEADER}
out vec4 o;
uniform sampler2D uPaper;
${PAPER_COLOUR}
${TO_SRGB}
void main(){
  vec4 paper = texture(uPaper, vUv);
  vec3 c = paperColour(paper, uPaperTint);
  float x = vUv.x * 0.62 + (1.0 - vUv.y) * 0.38 + (paper.g - 0.5) * 0.03;
  float wash = smoothstep(0.6, 0.605, x);
  float gran = 1.0 + (0.5 - paper.g) * 2.4;
  float tide = 1.0 + 0.5 * exp(-(x - 0.6) * 90.0) * wash;
  c *= mix(vec3(1.0), pow(vec3(0.3, 0.38, 0.72), vec3(gran * tide)), wash);
  o = vec4(toSRGB(c), 1.0);
}`;

/** The sheet alone (fond / thumbs): PAPER_COLOUR + TO_SRGB, no swatch wash. */
export const paperSheetFS = `${HEADER}
out vec4 o;
uniform sampler2D uPaper;
${PAPER_COLOUR}
${TO_SRGB}
void main(){
  vec4 paper = texture(uPaper, vUv);
  vec3 c = paperColour(paper, uPaperTint);
  o = vec4(toSRGB(c), 1.0);
}`;

// Paint-bucket wash. uField holds, per document texel, the distance travelled from the
// tap through the chosen area (r, px; -1 outside it) and the distance to the area's edge
// (g, px). The front is a ramp uWidth px wide: a texel at distance r has received the
// fraction ramp(t - r) of its deposit once the front has reached t, so the frame that
// moves the front from uFrom to uTo lays down the difference. Summed over all frames
// that is exactly one deposit per texel, with no frame boundary to leave a tide line.
// Water is drawn with MAX blending, so it gets the cumulative ramp instead. MRT like splatFS.
export const fillFS = `${HEADER}
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
uniform highp sampler2D uField;
uniform sampler2D uPaper;
uniform float uFrom, uTo, uWidth, uSoft, uGrain, uGrainThr, uJitter;
uniform int uCumulative;
uniform vec4 uColor0, uColor1;
float ramp(float x){ return smoothstep(0.0, 1.0, clamp(x / uWidth, 0.0, 1.0)); }
void main(){
  vec2 f = texture(uField, vUv).rg;
  if (f.r < 0.0) discard;
  float h = texture(uPaper, vUv).g;
  float r = max(0.0, f.r + (h - 0.5) * uJitter);
  float w = ramp(uTo - r) - (uCumulative == 1 ? 0.0 : ramp(uFrom - r));
  if (w <= 0.0) discard;
  float edge = uSoft > 0.0 ? smoothstep(0.0, uSoft, f.g + 0.5) : 1.0;
  w *= edge * mix(1.0, smoothstep(uGrainThr - 0.08, uGrainThr + 0.08, h), uGrain);
  o0 = uColor0 * w;
  o1 = uColor1 * w;
}`;

/**
 * Final composite: spectral reconstruction of pigment on paper.
 *
 * Phase 64 (MED-34 / MED-35) — each display band reconstructs through the
 * two-constant Kubelka-Munk layer-over-white form from the settled scattering
 * scalar (the mobile plus the fixed alpha), calibrated by half the absorption
 * exponent so a scattering-free fragment evaluates the legacy exponential
 * verbatim. The scalar is scaled by the granulation factor beside the
 * coefficients (D-16), and the paper term stays the final multiply (D-15).
 *
 * Phase 64 (MED-15) — the paint thickness field shades as a lit relief:
 *   normal     two document texels of central difference (EMBOSS_STRIDE = 2.0,
 *              Phase 67 D-18), the same law paperLightFS uses (uReliefBump =
 *              1.0, fixed, never zoom-scaled)
 *   lit delta  uLightIntensity * (dot(n, L) - L.z) * uReliefBump * EMBOSS_GAIN
 *              EMBOSS_GAIN = 2.3, EMBOSS_SHADE_MAX = 1.5
 *              (post-UAT 2026-11-17: 3.0 read too strong once the colours
 *              stopped being veiled; the pen pressure now drives the
 *              thickness deposit instead — see reliefTaper in toothGate.ts)
 *   spec       uLightIntensity * uReliefBump * smoothstep(DEPTH_LO, DEPTH_HI, c)
 *              * EMBOSS_SPEC_GAIN
 *              * max(pow(dot(n, H), g) - pow(H.z, g), 0)   (261128-fm3)
 *              H = normalize(L + (0,0,1)) is ONE CPU-built vec3 uniform,
 *              built in Engine.drawDisplay once per draw — never normalized
 *              per fragment. No new fetch, sampler or texture unit: the five
 *              relief taps are reused. The smoothstep band thickness-gates the
 *              sheen off thin films so 1-texel relief speckle never sparkles
 *              while crests pass. The EMBOSS_SPEC_* values beside EMBOSS_GAIN
 *              and EMBOSS_SHADE_MAX are CALIBRATION START values the artist's
 *              live UAT may retune; the law does not change. Per-medium gloss
 *              (a matte watercolor versus a glossier acrylic finish) is
 *              DEFERRED: the engine has no medium identity and this quick
 *              adds none — one global gain/gloss serves every medium.
 *   shade      clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR,
 *              EMBOSS_SHADE_MAX) — the floor 0.35 (Phase 67 D-17) keeps a
 *              shadow side from crushing to black; the sheen left the sum.
 *   crest      specDelta * (1.0 - uFlat), added to lit as vec3(crestGlint)
 *              after the hue tint (Phase 67 D-16): the Blinn sheen rides as
 *              the additive crest glint, not inside the multiplicative shade.
 *   applied    in PIGMENT space on every mode: the transmittance becomes
 *              mn + (t - mn) * shade (mn = min(t)), which is exactly the live
 *              compositor layer's composite. The alpha never carries the light,
 *              so the stored sheet's cached-base round-trip is exact and the
 *              darkest bands never darken into an outline. shade == 1 with no
 *              crest glint emits the legacy lines byte-for-byte; mode 4 keeps
 *              the shipped reconstruction under that neutral guard and derives
 *              straight alpha from lit otherwise (D-19, D-22).
 * At a zero gradient dot(n, L) == L.z and the lit delta is exactly 0, so the
 * shade is 1.0 at any intensity (D-09: never a flat multiply). uFlat gates the
 * lit delta and the crest glint only, so a region pick reads the unshaded
 * sheet. The light angles arrive in radians; only Engine.drawDisplay converts
 * degrees.
 *
 * The sheen is neutral by the same exact law (261128-fm3): a flat field gives
 * n = (0,0,1) exactly, so dot(n, H) is H.z bit-exactly and both pow operands
 * are one evaluation whose difference is exactly 0 — the same zero-gradient
 * subtraction litDelta performs with dot(n, L) - L.z. The term multiplies by
 * uLightIntensity and uReliefBump, so intensity 0 and bump 0 each zero it, and
 * the shared (1.0 - uFlat) gate zeroes it under uFlat 1; a texel with zero
 * thickness never enters the block. The subtraction happens AFTER the exponent
 * deliberately: the literal max(dot(n, H) - H.z, 0.0) cannot carry a 16th-power
 * gloss (a crest delta of at most ~0.2 raised to 16 is ~1e-12, so the sheen
 * would never render); pow(H.z, g) is NOT precomputed on the CPU because GPU
 * and CPU pow can differ by one ulp and would break the exact flat-field zero.
 *
 * The sheen therefore ADDS the crest glint on top of the multiplicative shade
 * — one additive vec3 after the hue tint, so every mode and both variants
 * inherit it by construction and the alpha is never scaled (Phase 67 D-16).
 *
 * TWO VARIANTS, ONE SOURCE (261125-kvl, SPIKE 006). `displayFS` is the shipped
 * compositor — every export and the entire amount-0 path — and stays
 * byte-identical to the pre-change source. `displayLayerFS` is the LIVE
 * variant drawn only while an Edge stroke's layer is open: it adds the layer's
 * five samplers, mixes the two films' coefficients by `layerAeff` and then
 * reconstructs ONCE — the SAME coefficient composite the stroke-end merge
 * commits. The layer text is injected as empty strings into the shipped
 * variant, so the two can never drift structurally.
 */
function displaySource(layer: boolean, surface = false): string {
  // The layer-only samplers/uniforms. Column-aligned to the shared block.
  const layerUniforms = layer
    ? `
uniform sampler2D uLayerA, uLayerB;   // the open stroke's ink pair (absorbs, rgb+S)
uniform sampler2D uLayerCover;        // layerFilm attachment 0: cover_L
uniform sampler2D uLayerRelief;       // the open stroke's thickness
uniform float uEdgeFade;              // the global transparency amount`
    : '';
  // Solid Bristle Q2b (261206-gjh): the blended surface permutation's ONLY
  // declarations. displaySource(false) and displaySource(true) without
  // `surface` must never declare them, so every shipped program keeps its
  // exact bytes and uniform set.
  const surfaceUniforms = surface
    ? `
uniform sampler2D uMarker;            // per-texel solid-surface marker RGBA16F (texture unit 14)
// quick 261207-hnq: the Medium panel's six surface tuning values (defaults
// in DEFAULT_SOLID_TUNING). SURFACE programs only — the neutral display
// permutations and every gather declare none of them.
uniform float uSolidFilmScale;        // the film -> study-film scale (default 0.8)
uniform float uSolidReliefUnits;      // the surface amplitude (default 30)
uniform float uSolidPaperDepth;       // thickness-gated paper tooth (default 0.4)
uniform float uSolidShadeLift;        // directional shade lift (default 0.5)
uniform float uSolidCavity;           // groove occlusion (default 0.035)
uniform float uSolidGloss;            // Blinn glint (default 0.03)
uniform float uPaperFond;             // 261222-fhh UAT: 1 = the DOM fond underneath is this engine's own paperSheet (screen pre-compensation)
uniform float uPaperEmboss;           // quick 261222-tgt: paper-level emboss amplitude (0..2, default 0.3) — the paper tooth rides this, never the stroke's Emboss gain${layer ? `
uniform float uSolidLive;             // 1 while the open stroke is bristle-solid
uniform float uSolidLiveGain;         // the open stroke's own Emboss gain
uniform float uSolidLiveBurial;       // 261222-fhh Law 1: the open stroke's own burial thickness T_bury
uniform sampler2D uLayerLaw;          // layerFilm attachment 2: the raw gather alpha` : ''}`
    : '';
  // The live layer block, inserted BEFORE the single display reconstruction.
  const layerMix = layer
    ? `
  // THE LIVE STROKE LAYER (261125-kvl, SPIKE 006; coefficient mix 261125).
  // While an Edge stroke is open its dabs live in layerInk / layerFilm /
  // layerRelief instead of the sheet, and this block shows the composite the
  // stroke-end merge commits — the SAME law, in the same space:
  //
  //     film = mix(sheet film, layer film, layerAeff)   component-wise
  //
  // and then ONE reconstruction through displayBasisGLSL() below. Mixing the
  // ABSORBANCE COEFFICIENTS (never the reconstructed bands) is the engine's
  // subtractive pigment lerp: yellow over blue reads green, not a pale band
  // average. The merge writes exactly this coefficient mix pointwise, so no
  // band fit, no granulation division and no pre-blur re-encode the sheet;
  // the display's own 5-tap film soften is the only spatial step in either
  // state. The merge's other two committed fields are lit here the same way:
  // relief_out = relief_S + layerAeff·relief_L (quick 261128-r9p: while Edge
  // blur is on, weight·blur(a0·relief0) — the same blurred product as the
  // merge's relief pass), and the underlay's cover =
  // 1 − (1 − cover_S)(1 − layerAeff).
  float layerAeff = 0.0;
  float layerReplaceW = 0.0;
  {
    // quick 261128-r9p: the gate reads the BLURRED layer cover (slbCover),
    // so the spill texels render live exactly as the merge commits them.
    float layerCover = clamp(slbCover(uLayerCover, uv), 0.0, 1.0);
    if (layerCover > 1e-4){
      // quick 261128-r9p (D-05): the committed contribution is the blurred
      // PRODUCT of the raw weight and the raw channel, weight·blur(a0·c) —
      // never a separately blurred channel. It enters as the delta on the
      // shipped mix: mix + weight·(blur(a0·c) − a0·c), which is that law
      // exactly (aEff = weight·a0) and is the shipped mix at uBlurOn 0.
      vec4 rawInk = texture(uLayerA, uv);
      vec4 rawB4 = texture(uLayerB, uv);
      vec4 layerInk = rawInk;
      vec3 layerBands = rawB4.rgb;
      float layerScatter = rawB4.a;
      if (uFilmBlur > 0.0){
        vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);
        layerInk = mix(layerInk, (layerInk + texture(uLayerA, uv - dx) + texture(uLayerA, uv + dx)
          + texture(uLayerA, uv - dy) + texture(uLayerA, uv + dy)) * 0.2, uFilmBlur);
        vec4 lb1 = texture(uLayerB, uv - dx), lb2 = texture(uLayerB, uv + dx);
        vec4 lb3 = texture(uLayerB, uv - dy), lb4 = texture(uLayerB, uv + dy);
        layerBands = mix(layerBands, (layerBands + lb1.rgb + lb2.rgb + lb3.rgb + lb4.rgb) * 0.2, uFilmBlur);
        layerScatter = mix(layerScatter, (layerScatter + lb1.a + lb2.a + lb3.a + lb4.a) * 0.2, uFilmBlur);
      }
      layerInk *= k;
      layerBands *= k;
      layerScatter *= k;
      // The SAME lateralWeight the merge's layerAEff calls: one GLOBAL
      // transparency amount, uniform over the stroke (2026-11-27).
      layerAeff = clamp(lateralWeight(uEdgeFade) * layerCover, 0.0, 1.0);
      layerReplaceW = clamp(lateralWeight(uEdgeFade) * slbReplaceW(uLayerCover, uv), 0.0, 1.0);
      float weight = lateralWeight(uEdgeFade);
      vec4 blurInk = weight * (slbProduct(uLayerA, uLayerCover, uv) - layerCover * rawInk);
      vec4 blurB = weight * (slbProduct(uLayerB, uLayerCover, uv) - layerCover * rawB4);
      a = mix(a, layerInk, layerAeff) + k * blurInk;
      b = mix(b, layerBands, layerAeff) + k * blurB.rgb;
      scatter = mix(scatter, layerScatter, layerAeff) + k * blurB.a;
    }
  }`
    : '';
  // The relief taps: the layer variant lights the union thickness the merge
  // commits — the sheet relief scaled by the per-texel Replace weight `1 − w`
  // before the layer's own relief joins (quick 261221-fte) — with the SAME
  // formula the merge's relief pass reads, so live = committed. The weight
  // is the fragment's own scalar, exactly like the layer alpha weight: the
  // union field is a one-texel gradient, and the within-texel change at the
  // rim is a lighting term, never part of the band law. 261222-fhh Law 2: the
  // surface+layer variant reads the EQUALIZED live relief field directly (unit
  // 7 carries liveReliefEq there — the merge pass-3 law refreshed per dab).
  const reliefAt = (uv: string) =>
    layer
      ? surface
        ? `texture(uRelief, ${uv}).r`
        : `texture(uRelief, ${uv}).x * (1.0 - layerReplaceW) + (uBlurOn > 0.0 ? lateralWeight(uEdgeFade) * slbProduct(uLayerRelief, uLayerCover, ${uv}).x : layerAeff * texture(uLayerRelief, ${uv}).x)`
      : `texture(uRelief, ${uv}).x`;
  // The underlay's attenuation reads the committed coverage UNIONED with the
  // live layer's own cover (the merge's pass-2 law).
  const coverRead = layer
    ? 'clamp(1.0 - (1.0 - texture(uCover, uv).x) * (1.0 - layerAeff), 0.0, 1.0)'
    : 'clamp(texture(uCover, uv).x, 0.0, 1.0)';
  // Solid Bristle Q2b (261206-gjh) + quick 261220-ibm + 261222-fhh: the
  // per-texel surface weights from the RGBA16F marker. solidK.x is the union
  // law weight, solidK.y the gain-weighted numerator written at paint time,
  // solidK.z the burial-thickness numerator (261222-fhh Law 1); solidAmp is
  // the per-texel Emboss gain (G / R) and solidBury the per-texel burial
  // thickness T_bury (Z / R). The layer arm unions the live stroke's law
  // channel, its own gain and its own T_bury through the same formula the
  // fourth merge pass writes. A texel with solidW 0 (any other brush's paint)
  // keeps the shipped neutral output exactly; solidAmp 0 (Emboss 0 or a
  // negative clamped gain) renders the PAINT relief flat (shade 1) while the
  // paper tooth still shows at uPaperEmboss. gPaper is the
  // paper-grain visibility at the center texel (visColorFn, Law 1).
  const surfaceWeight = surface
    ? `
  // Solid Bristle corrective (261206-gjh): the per-texel surface LAW weight —
  // the sheet marker's R lane, unioned with the live layer's law channel on
  // the layer arm with the SAME expression the fourth merge pass commits.
  // solidAmp is the per-texel PAINT amplitude from the marker's G lane (the
  // live stroke's own gain on the layer arm); the study paint helpers scale
  // by it once, so gain 0 renders the paint relief FLAT (shade 1) and never
  // the shipped neutral emboss of the film the deposit left — the paper
  // tooth still shows at uPaperEmboss. 261222-fhh Law 1: solidBury
  // decodes the marker's B lane (the burial-thickness numerator over the
  // union weight, the live stroke's own T_bury on the layer arm); gPaper
  // gates the paper grain by the thickness already deposited.
  vec3 solidK = texture(uMarker, uv).xyz;
  ${layer ? 'float solidL = uSolidLive * clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);\n  ' : ''}float solidM = ${layer
    ? '1.0 - (1.0 - solidK.x) * (1.0 - solidL)'
    : 'solidK.x'};
  float solidAmp = ${layer
    ? '(solidK.y * (1.0 - solidL) + uSolidLiveGain * solidL)'
    : 'solidK.y'} / max(solidM, 1e-5);
  float solidBury = ${layer
    ? 'clamp((solidK.z * (1.0 - solidL) + uSolidLiveBurial * solidL) / max(solidM, 1e-5), 0.004, 0.025)'
    : '(solidK.x > 1e-5) ? clamp(solidK.z / solidK.x, 0.004, 0.025) : 0.008'};
  float solidW = solidM;
  float gPaper = mix(1.0, visColorFn(${reliefAt('uv')}, solidBury), solidW);`
    : '';
  // Solid Bristle Q2 (261206-dui): the DISPLAY arm of the study surface law
  // (spike 012, study-src/renderer.js:47-145), generated as the EMPTY STRING
  // for every shipped variant so the neutral programs keep their exact bytes;
  // the two surface exports below swap these fragments in. solidAmp (the
  // stroke's own Emboss gain) scales the PAINT relief only — normals, groove
  // occlusion and the T term; the thickness-gated paper tooth rides the
  // paper-level uPaperEmboss, never the brush gain (quick 261222-tgt).
  const surfaceHelpers = surface
    ? `
// Solid Bristle corrective (261206-gjh): the study's film -> surface pair
// (spike-012 renderer.js paperAt/surf). The accumulated thickness is in the
// study's THIN film units (the headless study's ph median 0.0051 / max
// 0.0736 on the reference sweep), so uSolidFilmScale (default 0.8) maps it
// onto the study's film and the surface uses the study's own 0.35 relief;
// Q2b's 10.8 x 50 mapping was a ~15x overshoot that saturated the normals.
// Since quick 261207-hnq the calibration ships as SURFACE uniforms — film
// scale, relief units, paper depth, shade lift, cavity and gloss — bound per
// draw from the engine's tuning bag, so the Medium panel tunes the look live
// with no shader recompile; the defaults are the shipped constants
// (DEFAULT_SOLID_TUNING). paper.g is mapped exactly like the gather's gate
// (SOLID_TOOTH_LO..HI), so the display's tooth and the deposit's threshold
// read one field. 261220-gs6: the paper term is gated by the paint's own
// thickness — full tooth on thin paint, buried as the film thickens. Quick
// 261220-ibm: the per-stroke Emboss gain rides solidAmp and is applied ONCE
// per texel — the marker G lane already stores it at paint time.
// 261222-fhh Law 1: solidSurfC freezes the paper visibility at the CENTER
// texel (visC = visRelief(center T, solidBury), computed once before the 8
// taps) — kills the tooth·vis'(T)·∇T cross-term; the taps only pass visC.
// quick 261222-tgt: solidAmp scales the PAINT relief only (the T term); the
// paper-tooth term takes the paper-level uPaperEmboss (default 0.3) so the
// paper grain is the same for every brush.
float solidTooth(vec2 uv){ return clamp((texture(uPaper, uv).g - ${glslFloat(SOLID_TOOTH_LO)}) / ${glslFloat(SOLID_TOOTH_HI - SOLID_TOOTH_LO)}, 0.0, 1.0); }
float solidPaint(float thickness, float amp){ return amp * thickness * uSolidFilmScale * uSolidReliefUnits; }
float solidSurfC(float T, float tooth, float amp, float visC){
  return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;
}`
    : '';
  // 67-UAT-2 (16-unit budget): the surface+layer display is the ONLY variant
  // that omits the decal normal-detail sampler. It is live-only (an open
  // Medium stroke — exports never open a layer) and a live engine carries no
  // decal normal (the deposits are bake-only), so the term is dead there
  // anyway; keeping its sampler would take the program to 17 texture units
  // and fail the LINK on a MAX_TEXTURE_IMAGE_UNITS=16 GPU — an exception
  // inside drawDisplay on the first live Medium stroke.
  const decalNormalDetail = !(layer && surface);
  // The relief block is the one insertion that is a SWAP, not an addition: the
  // neutral arm is the shipped emboss text, verbatim, so displayFS and
  // displayLayerFS stay byte-identical to the pre-change source.
  const embossBlock = surface
    ? `
  // Solid Bristle Q2b (261206-gjh): the shipped neutral emboss FIRST, exactly
  // as the neutral block computes it — the EMBOSS_STRIDE central-difference
  // EMBOSS_GAIN diffuse (clamp [EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX]) plus the
  // Blinn sheen as the additive crest glint (Phase 67 D-16..D-18). A texel
  // whose marker weight is 0 keeps this value verbatim (crestGlint 0).
  float neutralShade = 1.0;
  float neutralCrestGlint = 0.0;
  {
    float c = ${reliefAt('uv')};
    if (c > 0.0 || uDecalNormalOn > 0.5){
      float l = reliefTooth(uv - vec2(uTexel.x * EMBOSS_STRIDE, 0.0), ${reliefAt('uv - vec2(uTexel.x * EMBOSS_STRIDE, 0.0)')}), r = reliefTooth(uv + vec2(uTexel.x * EMBOSS_STRIDE, 0.0), ${reliefAt('uv + vec2(uTexel.x * EMBOSS_STRIDE, 0.0)')});
      float b = reliefTooth(uv - vec2(0.0, uTexel.y * EMBOSS_STRIDE), ${reliefAt('uv - vec2(0.0, uTexel.y * EMBOSS_STRIDE)')}), t = reliefTooth(uv + vec2(0.0, uTexel.y * EMBOSS_STRIDE), ${reliefAt('uv + vec2(0.0, uTexel.y * EMBOSS_STRIDE)')});
      ${decalNormalDetail
        ? 'vec2 dn = uDecalNormalOn > 0.5 ? texture(uDecalNormal, uv).rg * DECAL_NORMAL_GAIN : vec2(0.0);'
        : 'vec2 dn = vec2(0.0);'}
      vec3 n = normalize(vec3((l - r) * uReliefBump + dn.x, (b - t) * uReliefBump + dn.y, 1.0));
      // 67-UAT-2: the decal diffuse shade reads a steeper normal (tilt gain);
      // the crest glint below keeps the unscaled n.
      ${decalNormalDetail
        ? 'vec3 nShade = uDecalNormalOn > 0.5 ? normalize(vec3(((l - r) * uReliefBump + dn.x) * DECAL_SHADE_GAIN, ((b - t) * uReliefBump + dn.y) * DECAL_SHADE_GAIN, 1.0)) : n;'
        : 'vec3 nShade = n;'}
      vec3 L = normalize(vec3(
        cos(uLightElevation) * cos(uLightAzimuth),
        cos(uLightElevation) * sin(uLightAzimuth),
        sin(uLightElevation)));
      float litDelta = uLightIntensity * (dot(nShade, L) - L.z) * uReliefBump * EMBOSS_GAIN;
      float specGate = smoothstep(EMBOSS_SPEC_DEPTH_LO, EMBOSS_SPEC_DEPTH_HI, c);
      float specDelta = uLightIntensity * uReliefBump * specGate * EMBOSS_SPEC_GAIN *
        max(pow(max(dot(n, uSpecHalf), 0.0), EMBOSS_SPEC_GLOSS) - pow(uSpecHalf.z, EMBOSS_SPEC_GLOSS), 0.0);
      neutralShade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);
      neutralCrestGlint = specDelta * (1.0 - uFlat);
    }
  }
  float shade = neutralShade;
  float crestGlint = neutralCrestGlint * (1.0 - solidW);
  float occ = 0.0;
  vec3 nSurf = vec3(0.0, 0.0, 1.0);
  float crestLift = 0.0;
  // The study page's surface law (spike-012 renderer.js:47-145) at its hybrid
  // amplitude preset replaces the neutral shade wherever the marker is set —
  // at EVERY gain. The per-texel amplitude is solidAmp (the RGBA16F marker's
  // gain-weighted numerator over its union weight), applied ONCE to every
  // helper below, so amplitude 0 yields a flat study shade (1.0), not the
  // shipped emboss of the deposited film. uFlat keeps its shipped meaning: a
  // region pick (uFlat 1) skips the block and the sheet renders unshaded.
  if (uFlat < 0.5 && solidW > 0.0){
    vec3 L = normalize(vec3(
      cos(uLightElevation) * cos(uLightAzimuth),
      cos(uLightElevation) * sin(uLightAzimuth),
      sin(uLightElevation)));
    float visC = visRelief(${reliefAt('uv')}, solidBury);
    float hL1 = solidSurfC(${reliefAt('uv - vec2(uTexel.x, 0.0)')}, solidTooth(uv - vec2(uTexel.x, 0.0)), solidAmp, visC);
    float hR1 = solidSurfC(${reliefAt('uv + vec2(uTexel.x, 0.0)')}, solidTooth(uv + vec2(uTexel.x, 0.0)), solidAmp, visC);
    float hD1 = solidSurfC(${reliefAt('uv - vec2(0.0, uTexel.y)')}, solidTooth(uv - vec2(0.0, uTexel.y)), solidAmp, visC);
    float hU1 = solidSurfC(${reliefAt('uv + vec2(0.0, uTexel.y)')}, solidTooth(uv + vec2(0.0, uTexel.y)), solidAmp, visC);
    float hL2 = solidSurfC(${reliefAt('uv - vec2(2.0 * uTexel.x, 0.0)')}, solidTooth(uv - vec2(2.0 * uTexel.x, 0.0)), solidAmp, visC);
    float hR2 = solidSurfC(${reliefAt('uv + vec2(2.0 * uTexel.x, 0.0)')}, solidTooth(uv + vec2(2.0 * uTexel.x, 0.0)), solidAmp, visC);
    float hD2 = solidSurfC(${reliefAt('uv - vec2(0.0, 2.0 * uTexel.y)')}, solidTooth(uv - vec2(0.0, 2.0 * uTexel.y)), solidAmp, visC);
    float hU2 = solidSurfC(${reliefAt('uv + vec2(0.0, 2.0 * uTexel.y)')}, solidTooth(uv + vec2(0.0, 2.0 * uTexel.y)), solidAmp, visC);
    // s01 widens the diffuse normal so pixel grain does not punch dark holes
    // while the several-pixel bristle ridges keep their full slope. The
    // steepness is the study shader's 1.2 / 1.8 softened 25 % (the artist's
    // softer read beyond what the Emboss row can do).
    float dx1 = (hL1 - hR1) * 0.5;
    float dy1 = (hD1 - hU1) * 0.5;
    float dx2 = (hL2 - hR2) * 0.25;
    float dy2 = (hD2 - hU2) * 0.25;
    nSurf = normalize(vec3(dx1 * ${glslFloat(SOLID_NORMAL_STEEP)}, dy1 * ${glslFloat(SOLID_NORMAL_STEEP)}, 1.0));
    vec3 nd = normalize(vec3(mix(dx1, dx2, 0.8) * ${glslFloat(SOLID_NORMAL_STEEP_FAR)}, mix(dy1, dy2, 0.8) * ${glslFloat(SOLID_NORMAL_STEEP_FAR)}, 1.0));
    // Groove / contact occlusion (s02 Look 2): how far nearby paint rises
    // above this point within 3 to 7 px, neighbours toward the light weighted
    // most — 8 directions, two radii, weight j = 1:0.5.
    float center = solidPaint(${reliefAt('uv')}, solidAmp);
    vec2 ld = normalize(vec2(L.x, L.y) + vec2(1e-5));
    float gsum = 0.0;
    float gtotal = 0.0;
    for (int k = 0; k < 8; k++){
      float ang = float(k) * 0.785398;
      vec2 d = vec2(cos(ang), sin(ang));
      float bias = max(0.05, 0.35 + 0.65 * dot(d, ld));
      for (int j = 1; j <= 2; j++){
        float rr = j == 1 ? 3.0 : 7.0;
        float w = bias / float(j);
        gsum += w * clamp((solidPaint(${reliefAt('uv + d * (rr * uTexel)')}, solidAmp) - center) / rr, 0.0, 1.0);
        gtotal += w;
      }
    }
    // The sheet's LightSettings intensity scales the whole surface response:
    // 0 renders unlit exactly as the shipped emboss does, 1 is the surface
    // amplitude. The corrective uses the study page's HYBRID amplitude preset
    // (renderer.js SURFACE_PRESETS.hybrid): shade lift, cavity and the
    // [0.66, 1.34] clamp — the artist's read at the aggressive study preset
    // (0.70 / 0.07 / [0.55, 1.45]) stayed too harsh. Q2b's [0.0, 2.0] widened
    // clamp is gone: it only existed to hide the 10.8x amplitude.
    occ = gsum / max(gtotal, 1e-4);
    float diff = max(0.0, dot(nd, L));
    float studyShade = 1.0 + uSolidShadeLift * (diff - L.z);
    studyShade *= 1.0 - clamp(uSolidCavity * 2.0 * occ, 0.0, 0.5);
    float studyShadeC = clamp(1.0 + uLightIntensity * (studyShade - 1.0), ${glslFloat(SOLID_SHADE_MIN)}, ${glslFloat(SOLID_SHADE_MAX)});
    shade = neutralShade + solidW * (studyShadeC - neutralShade);
    crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * ${glslFloat(RELIEF_CREST_GAIN)};
  }`
    : `  // Phase 67 (D-16..D-18): light the paint thickness field. EMBOSS_STRIDE
  // (2.0) document texels of central difference — the gradient is fixed in
  // document space and cannot crawl under zoom or pan. A texel with no
  // thickness casts no shade. A flat field tilts the normal to (0, 0, 1),
  // where dot(n, L) - L.z is exactly 0 at any intensity: the emboss is a
  // gradient term, never a flat multiply — and the shade floor
  // EMBOSS_SHADE_FLOOR 0.35 keeps a shadow side from crushing to black (D-17).
  float shade = 1.0;
  float crestGlint = 0.0;
  {
    float c = ${reliefAt('uv')};
    if (c > 0.0 || uDecalNormalOn > 0.5){
      float l = reliefTooth(uv - vec2(uTexel.x * EMBOSS_STRIDE, 0.0), ${reliefAt('uv - vec2(uTexel.x * EMBOSS_STRIDE, 0.0)')}), r = reliefTooth(uv + vec2(uTexel.x * EMBOSS_STRIDE, 0.0), ${reliefAt('uv + vec2(uTexel.x * EMBOSS_STRIDE, 0.0)')});
      float b = reliefTooth(uv - vec2(0.0, uTexel.y * EMBOSS_STRIDE), ${reliefAt('uv - vec2(0.0, uTexel.y * EMBOSS_STRIDE)')}), t = reliefTooth(uv + vec2(0.0, uTexel.y * EMBOSS_STRIDE), ${reliefAt('uv + vec2(0.0, uTexel.y * EMBOSS_STRIDE)')});
      vec2 dn = uDecalNormalOn > 0.5 ? texture(uDecalNormal, uv).rg * DECAL_NORMAL_GAIN : vec2(0.0);
      vec3 n = normalize(vec3((l - r) * uReliefBump + dn.x, (b - t) * uReliefBump + dn.y, 1.0));
      // 67-UAT-2: the decal diffuse shade reads a steeper normal (tilt gain);
      // the crest glint below keeps the unscaled n.
      vec3 nShade = uDecalNormalOn > 0.5 ? normalize(vec3(((l - r) * uReliefBump + dn.x) * DECAL_SHADE_GAIN, ((b - t) * uReliefBump + dn.y) * DECAL_SHADE_GAIN, 1.0)) : n;
      vec3 L = normalize(vec3(
        cos(uLightElevation) * cos(uLightAzimuth),
        cos(uLightElevation) * sin(uLightAzimuth),
        sin(uLightElevation)));
      float litDelta = uLightIntensity * (dot(nShade, L) - L.z) * uReliefBump * EMBOSS_GAIN;
      // 261128-fm3: a view-fixed Blinn sheen on the SAME emboss block. H is the
      // one CPU-built half-vector and the five relief taps above are reused, so
      // the term costs one smoothstep, two pows and a few mults — no new fetch.
      // Identity is EXACT: a flat field gives n = (0,0,1), so dot(n, uSpecHalf)
      // is uSpecHalf.z bit-exactly and both pow operands are one evaluation
      // whose difference is 0 — the same zero-gradient subtraction litDelta
      // performs with dot(n, L) - L.z. The intensity and bump multiply (never
      // offset), the shared (1.0 - uFlat) gate applies to the lit delta and
      // the glint, and a texel with zero thickness never enters this block.
      // The subtraction is AFTER the exponent deliberately: the literal
      // max(dot(n, H) - H.z, 0.0) cannot carry a 16th-power gloss (a crest
      // delta of at most ~0.2 raised to 16 is ~1e-12 and the sheen would never
      // render). pow(H.z, g) is NOT precomputed on the CPU: GPU and CPU pow can
      // differ by one ulp and would break the exact flat-field zero.
      // Phase 67 (D-16): the sheen leaves the multiplicative shade and rides
      // as the additive crest glint — added to lit after the hue tint, so a
      // crest can lift past the fond while the shadow floor stands, and the
      // alpha is never scaled.
      float specGate = smoothstep(EMBOSS_SPEC_DEPTH_LO, EMBOSS_SPEC_DEPTH_HI, c);
      float specDelta = uLightIntensity * uReliefBump * specGate * EMBOSS_SPEC_GAIN *
        max(pow(max(dot(n, uSpecHalf), 0.0), EMBOSS_SPEC_GLOSS) - pow(uSpecHalf.z, EMBOSS_SPEC_GLOSS), 0.0);
      shade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);
      crestGlint = specDelta * (1.0 - uFlat);
    }
  }`;
  // Solid Bristle Q2: the study's self-shadow tint (renderer.js:126-134), in
  // the engine's transmittance space — a shaded paint deepens in its OWN hue.
  // 2026-12-18 UAT: the tint scales the WHOLE transmittance (the study's own
  // `pig * sh`). Q2b kept the darkest channel fixed (`tMin + (tSrgb - tMin) *
  // ...`), so muted photo browns/greys — a tiny span above the min channel —
  // showed almost no shade (−13 %, grey 0 %) while saturated colours shaded
  // fully (−55 %). Crests (shade >= 1) take the study's plain sh = shade too.
  const hueTint = surface
    ? `
  // Solid Bristle Q2b (261206-gjh): shaded paint deepens in its own hue
  // instead of going grey — the study's per-channel power (renderer.js:126-134),
  // and ONLY inside the blended guard: a texel outside the
  // law footprint (solidW 0) or at amplitude 0 keeps the shipped \`lit\` verbatim.
  if (uFlat < 0.5 && solidW > 0.0 && solidAmp > 0.0){
    vec3 hueT = tSrgb / max(max(tSrgb.r, max(tSrgb.g, tSrgb.b)), 1e-4);
    float chromaT = 1.0 - min(hueT.r, min(hueT.g, hueT.b));
    vec3 hueSh = shade < 1.0 ? pow(vec3(shade), vec3(1.0) + 0.25 * chromaT * 3.0 * (1.0 - hueT)) : vec3(shade);
    vec3 hueLit = tSrgb * hueSh;
    lit = mix(lit, hueLit, solidW);
  }`
    : '';
  // Solid Bristle Q2: the study's paper tint and paper shade (renderer.js:139-141).
  // At uFlat 1 the paper keeps its shipped tint (the region-pick path) — the
  // (1.0 - uFlat) factor below is what makes that sentence true.
  const paperTint = surface
    ? `
  // Solid Bristle Q2b (261206-gjh): the support keeps its own paper colour
  // (0.976 + 0.035 * tooth) touched by the paint's shade at its foot — the
  // study's paperShade (renderer.js:139-141) — as a weighted delta on the
  // shipped paper: exactly 1 at solidW 0 or uFlat 1. WR-02: the delta MUST be
  // uFlat-gated — at uFlat 1 the study block never runs (shade stays neutral,
  // occ 0), leaving a nonzero drift on a flat read without it.
  // 261222-fhh Law 1: the tooth is centered by gPaper (0.5 at gPaper 0 keeps
  // the paper's mean untinted; gPaper 1 restores the shipped tooth).
  // quick 261222-tgt: the correction form keeps the paint part at solidAmp
  // and the paper-tooth component at uPaperEmboss — at solidAmp 0 the paint
  // relief is flat but the paper tooth still shows (uPaperEmboss * t); at
  // solidAmp 1 + uPaperEmboss 1 it equals the pre-change inner product.
  paperCol *= 1.0 + (1.0 - uFlat) * solidW * (solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper)) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0) + (uPaperEmboss - solidAmp) * 0.035 * mix(0.5, solidTooth(uv), gPaper));
`
    : '';
  // Solid Bristle Q2: the study's flat-paper-subtracted Blinn glint
  // (renderer.js:136-144) on the SHIPPED half-vector, additive over paint
  // coverage only.
  const glint = surface
    ? `
  // Solid Bristle Q2b (261206-gjh): the study's flat-paper-subtracted Blinn
  // glint (renderer.js:136-144) — 33 shine, the hybrid preset's 0.03 gloss,
  // on the one CPU-built uSpecHalf; additive over paint coverage only, gated
  // off by uFlat, and marker- and amplitude-weighted so it is additive ZERO at
  // solidW 0 or amplitude 0.
  {
    float covT = ${coverRead};
    float specT = max(0.0, pow(max(dot(nSurf, uSpecHalf), 0.0), 33.0) - pow(uSpecHalf.z, 33.0));
    col += solidW * solidAmp * uLightIntensity * specT * uSolidGloss * 0.32 * covT * vec3(1.0, 0.98, 0.94) * (1.0 - uFlat);
  }`
    : '';
  // 261222-fhh Law 1: the granulation gate. The surface arm reads the
  // marker's B lane (burial-thickness numerator over the union weight — the
  // live stroke's own T_bury on the layer arm) and the raw relief, so each
  // texel's own accumulated film decides the paper-grain visibility
  // (gPaperGran = visColorFn at the texel's T and b). The neutral arm keeps
  // the shipped literal verbatim.
  const granBlock = surface
    ? `  vec4  mRaw  = texture(uMarker, uv);
  float tGran = texture(uRelief, uv).r; // layer variant: unit 7 = liveReliefEq
  ${layer ? `float lSolidGran = uSolidLive * clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);
  float wGran      = 1.0 - (1.0 - mRaw.r) * (1.0 - lSolidGran);
  float bGran      = (wGran > 1e-5)
      ? clamp((mRaw.b * (1.0 - lSolidGran) + uSolidLiveBurial * lSolidGran) / wGran, 0.004, 0.025)
      : 0.008;` : `float wGran = mRaw.r;
  float bGran = (mRaw.r > 1e-5) ? clamp(mRaw.b / mRaw.r, 0.004, 0.025) : 0.008;`}
  float gPaperGran = mix(1.0, visColorFn(tGran, bGran), wGran);
  float gran       = 1.0 + (uGranulation * gPaperGran) * (0.5 - paper.g) * 2.2;`
    : `  float gran = 1.0 + uGranulation * (0.5 - paper.g) * 2.2;`;
  // 261222-fhh Law 1: the paper colour reads the per-texel grain visibility
  // (gPaper, from the marker's B lane) on the surface arm; the neutral arm
  // emits the shipped paperColour(...) call verbatim.
  const paperColBlock = surface
    ? '  vec3 paperCol = paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, gPaper);'
    : '  vec3 paperCol = paperColour(paper, uMode == 3 ? vec3(1.0) : uPaperTint);';
  // 261222-fhh UAT: the Studio screen shows the DOM fond (this engine's own
  // paperSheet at texture coefficient 1) MULTIPLIED by the live canvas. The
  // display modes 4 and 2 return before the paper section, so the Law 1
  // gPaper gate never reached the screen. When the engine is told the fond is
  // aligned (uPaperFond 1), pre-compensate the transmittance: screen =
  // fond x lit' must equal the paper-section image light x paperColour(t=gPaper),
  // so lit' = target / fond, clamped to 1 (multiply can never brighten past
  // the fond). Unpainted texels (lit 1, gPaper 1) keep lit 1 exactly.
  const fondComp = surface
    ? `
  // quick 270101-kz9: the Medium relief crest light — additive after the glint,
  // bounded at 1, alpha never scaled.
  if (crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0));
  if ((uMode == 4 || uMode == 2) && uPaperFond > 0.5){
    vec3 fondSrb = toSRGB(paperColourT(paper, uPaperTint, 1.0));
    vec3 targetSrb = toSRGB(fromSRGB(lit) * paperColourT(paper, uPaperTint, gPaper));
    lit = min(targetSrb / max(fondSrb, vec3(1e-4)), vec3(1.0));
  }`
    : '';
  // 261222-fhh UAT: flag-on mode 4 must take the lit-derived branch — the
  // neutral reconstruction reads the uncompensated tSrgb and would discard the
  // pre-compensated lit. quick 270101-kz9: the Medium relief crest light is a
  // lit-only lift, so the surface arm also closes the neutral shortcut while
  // any crest light is present (crestLift > 0) and the lit-derived else runs.
  const neutralGate = surface ? ' && uPaperFond < 0.5 && crestLift == 0.0' : '';
  // quick 270101-kz9 (review WR-01): the paper-path neutral shortcut reads
  // only shade / crestGlint and never reads lit, so the surface arm also
  // closes it while any crest light is present (crestLift > 0) and
  // fromSRGB(lit) runs — the crest lift always flows through lit.
  const litLinearCrestGate = surface ? ' && crestLift == 0.0' : '';
  return `${HEADER}${layer ? `${STROKE_LAYER_BLUR}
${LATERAL_WEIGHT}` : ''}
out vec4 o;
uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uWet, uPaper;
uniform sampler2D uRelief; // Phase 64: paint thickness field (one channel)
uniform sampler2D uCover;  // SPIKE 001: pigment-layer coverage (one channel)
// Phase 67 UAT (normal-detail mix): the decal normal-detail target — RG = the
// doc-frame tangent-space normal xy already weighted by mask · opacity · depth
// (0, 0 outside every deposited placement). uDecalNormalOn 0 keeps the detail
// term at exact zero (no decal normal raster in this engine).
${decalNormalDetail ? 'uniform sampler2D uDecalNormal;\n' : ''}uniform float uDecalNormalOn;
// LIVE OVER COMMITTED (2026-11-21): the committed sheet this session's ink
// paints over. Bound ONLY by the live compositor render (Engine.drawDisplay
// with no export target) — every export path leaves uUnderlayOn at 0, so the
// stored/captured sheet stays stroke-only.
uniform sampler2D uUnderlay;
uniform float uUnderlayOn;
uniform vec4 uView;       // canvas px -> document uv: uv = (fragCoord - xy) / zw
uniform vec2 uTexel;      // document texel size
uniform float uGranulation, uEdgeDarken;
uniform float uFilmBlur;  // display polish: 5-tap soften of the PAINT FILM, 0 = off
uniform float uFlat;      // 1: ignore the paper's relief, grain and wetness (for region picking)
uniform vec3 uDesk;
uniform int uMode;        // 0 screen, 1 export on paper, 2 export transparent, 3 export on white, 4 display pigment alpha, 5 relief shade export
uniform sampler2D uRef;   // reference image (screen only), sRGB, y up
uniform vec4 uRefRect;    // its placement in document uv: xy origin, zw size
uniform float uRefOpacity;
uniform float uShadow;    // screen only: size of the sheet's shadow on the desk (canvas px), 0 for exports
uniform float uDpr;
uniform float uLightAzimuth, uLightElevation, uLightIntensity, uReliefBump; // Phase 64: radians, radians, 0..4, fixed bump${layerUniforms}${surfaceUniforms}
// 261128-fm3: the Blinn half-vector H = normalize(L + V), V = (0,0,1) —
// built ONCE per draw on the CPU (Engine.drawDisplay) and uploaded as this ONE
// vec3; never normalized per fragment, and no new fetch, sampler or unit.
uniform vec3 uSpecHalf;
const float EMBOSS_GAIN = 2.3;
const float EMBOSS_SHADE_MAX = 1.5;
// Phase 67 (D-18): the central-difference stride, in document texels.
const float EMBOSS_STRIDE = 2.0;
// Phase 67 (D-17): the shade floor — a shadow side never crushes to black.
const float EMBOSS_SHADE_FLOOR = 0.35;
// 261128-fm3: the sheen's CALIBRATION START values (the artist's live UAT may
// retune them; the law does not change). Per-medium gloss (a matte watercolor
// versus a glossier acrylic finish) is DEFERRED: the engine has no medium
// identity today and this quick adds none — one global gain/gloss serves
// every medium.
// The gain is deliberately modest next to EMBOSS_GAIN 2.3.
const float EMBOSS_SPEC_GAIN = 1.0;
// Low gloss: a broad, soft crest highlight, not a mirror point.
const float EMBOSS_SPEC_GLOSS = 16.0;
// The smoothstep band thickness-gates the sheen off thin films, so 1-texel
// relief speckle on a near-flat wash never sparkles; crests pass fully.
const float EMBOSS_SPEC_DEPTH_LO = 0.05;
const float EMBOSS_SPEC_DEPTH_HI = 0.35;
// Phase 67 UAT (normal-detail mix): the decal normal-detail gain — the scale
// the decoded doc-frame decal normal xy joins the emboss normal with.
const float DECAL_NORMAL_GAIN = ${glslFloat(DECAL_NORMAL_GAIN)};
// 67-UAT-2 (micro-shadows): the decal diffuse-shade tilt gain.
const float DECAL_SHADE_GAIN = ${glslFloat(DECAL_SHADE_GAIN)};
${PAPER_COLOUR}
${TO_SRGB}
float density(vec2 uv){ return texture(uInkA, uv).x + texture(uFixedA, uv).x; }

// Display polish: the film's absorbance at one texel. The PAPER is never part
// of this — a bristle sheet's stair-stepped rim softens without touching the
// paper grain or its fibres.
void filmAt(vec2 uv, out vec4 a, out vec3 b, out float s){
  a = texture(uInkA, uv) + texture(uFixedA, uv);
  vec4 ib = texture(uInkB, uv), fb = texture(uFixedB, uv);
  b = ib.rgb + fb.rgb;
  s = ib.a + fb.a;
}

// Signed distance (canvas px) from p to the sheet, moved down by \`drop\`.
float sheetDist(vec2 p, float drop){
  vec2 q = abs(p - uView.xy - uView.zw * 0.5 + vec2(0.0, drop)) - uView.zw * 0.5;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

// The sheet lying on the desk: a tight contact shadow at its edge and a soft one
// cast a little downward, as from a light above and in front.
vec3 desk(vec2 p){
  float R = uShadow;
  float contact = 1.0 - smoothstep(0.0, 0.12 * R, sheetDist(p, 0.03 * R));
  float d = max(sheetDist(p, 0.3 * R), 0.0) / R;
  float ambient = exp(-3.0 * d * d) * 0.75 + exp(-0.9 * d) * 0.25;   // a soft core with a long, faint tail
  vec3 lin = pow(uDesk, vec3(2.2)) * (1.0 - 0.45 * contact) * (1.0 - 0.32 * ambient);
  return toSRGB(lin);
}
${toothHelpers}
${surfaceHelpers}
void main(){
  vec2 uv = (gl_FragCoord.xy - uView.xy) / uView.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0){
    // Compositor layer: nothing outside the sheet — the fond is the compositor's.
    o = (uMode == 2 || uMode == 4) ? vec4(0.0) : (uMode == 5 ? vec4(128.0 / 255.0, 0.0, 0.0, 1.0) : vec4(uShadow > 0.0 ? desk(gl_FragCoord.xy) : uDesk, 1.0));
    return;
  }

  vec4 paper = mix(texture(uPaper, uv), vec4(0.5), uFlat);
  vec4 iB = texture(uInkB, uv);
  vec4 fB = texture(uFixedB, uv);
  vec4 a = texture(uInkA, uv) + texture(uFixedA, uv);
  vec3 b = iB.rgb + fB.rgb;
  // Phase 64 (MED-34): the settled scattering scalar, one broadband value for
  // every band. It is scaled with the coefficients below, so the grainiest
  // paint is also the most variable in opacity (D-16).
  float scatter = iB.a + fB.a;
  if (uFilmBlur > 0.0){
    // Display polish: one texel of 5-tap soften of the PAINT FILM. The gather
    // deposits near-binary coverage, so the mark's rim reads as a stair step;
    // averaging the paint alone restores the reference's sub-pixel falloff
    // while the paper keeps its grain and fibres.
    vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);
    vec4 a1, a2, a3, a4; vec3 b1, b2, b3, b4; float s1, s2, s3, s4;
    filmAt(uv - dx, a1, b1, s1); filmAt(uv + dx, a2, b2, s2);
    filmAt(uv - dy, a3, b3, s3); filmAt(uv + dy, a4, b4, s4);
    a = mix(a, (a + a1 + a2 + a3 + a4) * 0.2, uFilmBlur);
    b = mix(b, (b + b1 + b2 + b3 + b4) * 0.2, uFilmBlur);
    scatter = mix(scatter, (scatter + s1 + s2 + s3 + s4) * 0.2, uFilmBlur);
  }

  // Granulation: pigment settles into the valleys of the paper.
  float d0 = a.x;
${granBlock}
  // Edge darkening from the density gradient keeps fine pen work crisp.
  float l = density(uv - vec2(uTexel.x, 0.0)), r = density(uv + vec2(uTexel.x, 0.0));
  float bt = density(uv - vec2(0.0, uTexel.y)), t = density(uv + vec2(0.0, uTexel.y));
  float edge = min(length(vec2(r - l, t - bt)) / (d0 + 1.0), 1.0);
  float k = mix(gran * (1.0 + uEdgeDarken * edge), 1.0, uFlat);
  a *= k; b *= k; scatter *= k;
${layerMix}
  vec3 rgb = vec3(0.0);
  float tr;
${displayBasisGLSL()}
${surfaceWeight}

${embossBlock}

  // Phase 64: ONE shading law for every mode. The live compositor layer
  // (mode 4) shades in PIGMENT space — the pigment colour scales, the alpha
  // does not. Scaling the linear transmittance instead (the first cut) darkened
  // the darkest bands, so the emboss gradient read as a dark outline, and it
  // made the mode-2 sheet's cached-base alpha differ from the live layer.
  // Emitting the shaded transmittance as mn + (t - mn) * shade makes mode 2,
  // mode 4 and the cached-base round-trip the SAME law by construction. At
  // shade == 1 every legacy line below is byte-identical.
  vec3 tSrgb = toSRGB(rgb);
  float tMin = min(min(tSrgb.r, tSrgb.g), tSrgb.b);
  vec3 lit = vec3(tMin) + (tSrgb - vec3(tMin)) * shade;
${hueTint}
  // Phase 67 (D-16): the crest glint adds on top of the multiplicative shade
  // after the hue tint — the alpha is never scaled.
  lit += vec3(crestGlint);
${fondComp}
  // Phase 67 (PROJ-14, D-19): relief shade export — R encodes shade around
  // the neutral 128 byte, G the additive crest glint; B 0, A 1.
  if (uMode == 5){
    o = vec4(floor(128.0 + (shade - 1.0) * 128.0 + 0.5) / 255.0, clamp(crestGlint, 0.0, 1.0), 0.0, 1.0);
    return;
  }
  if (uMode == 4){
    // PIGMENT ALPHA (compositor display, 2026-10-26 round 2). The same
    // transmittance as mode 2, re-expressed as straight-alpha pigment so the
    // live sheet stacks with REAL layer alpha. Light washes stay translucent,
    // dense pigment masks. displayFS writes PREMULTIPLIED pixels (F1 contract),
    // so scale the colour by alpha. Storage/export keeps mode 2's opaque sheet.
    // Phase 64/67: the emboss scales only the premultiplied colour; the alpha
    // is never scaled by the light — the neutral condition below keeps the
    // shipped reconstruction byte-for-byte, any light response derives the
    // alpha from lit (Phase 67 D-19).
    //
    // 2026-11-21 (the artist's live-vs-committed report): alpha is the
    // DARKNESS alpha ONLY — the exact arithmetic of the committed sheet's
    // transmittance→pigment conversion (rasterAlpha.ts: alpha = 1 − min(t),
    // colour = (t − min) / alpha). SPIKE 001's max(darkAlpha, cover) broke
    // that parity: Body-100 paint read opaque LIVE while the SAME sheet read
    // translucent once committed (yellow hides blue live, multiplies to green
    // after a re-bake), so the live surface stopped being what you get. Over
    // any fond, source-over of this layer equals the cached base's: live and
    // committed render the same pixels by construction. The coverage channel
    // no longer drives display alpha (it still drives deposition, erode and
    // the wet gate); paint covers by depositing more pigment, not by alpha.
    //
    // LIVE OVER COMMITTED (2026-11-21): the engine's OWN dab law, applied to
    // the committed sheet under this session's ink. A dab REPLACES pigment
    // (ink <- ink*(1-a) + C*a, and Engine.bristleInk draws 1/1b attenuate the
    // settled pool by the same a), so across the sheet the base's remaining
    // share is exactly 1 - cover (the coverage channel is the union of every
    // dab's a). The base film is attenuated by that share, NOT multiplied in
    // whole: a full-core dab (cover 1) replaces the base, a bristle gap
    // (cover 0) keeps it — the artist's blended-yellow-over-blue re-render
    // (#142), never the dark film-multiply.
    if (uUnderlayOn > 0.5){
      vec3 tNew = fromSRGB(lit);
      // 261220-f3y (UAT dark-photo holes): an exact-zero base is annihilated by
      // ANY remaining share — pow(0, x) = 0 for x > 0 — and pow(0, 0) is
      // undefined in GLSL (a full-core dab read black on a pure-black photo
      // pixel). Floor the base at the smallest non-zero 8-bit transmittance
      // (fromSRGB(1/255) = 1/255/12.92): the law stays continuous at zero and
      // cover 1 replaces the photo on every base. Base bytes >= 1 unchanged.
      vec3 tBase = max(fromSRGB(texture(uUnderlay, uv).rgb), vec3(1.0 / 255.0 / 12.92));
      float cov = ${coverRead};
      vec3 all = min(toSRGB(tNew * pow(tBase, vec3(1.0 - cov))), vec3(1.0));
      float m = min(min(all.r, all.g), all.b);
      float ua = clamp(1.0 - m, 0.0, 1.0);
      vec3 up = ua > 0.0 ? (all - vec3(1.0 - ua)) / ua : vec3(0.0);
      o = vec4(clamp(up, 0.0, 1.0) * ua, ua);
      return;
    }
    // Phase 67 (D-19, D-22): the neutral condition (shade 1, zero glint) keeps
    // the shipped reconstruction lines byte-identical; any light response — the
    // hue tint, the surface study law or the crest glint — derives straight
    // alpha from the SHADED transmittance lit instead, so what is painted live
    // is what the cached sheet carries (litMin subtraction: (lit - min, 1 - min)).
    if (shade == 1.0 && crestGlint == 0.0${neutralGate}){
      float alpha = clamp(1.0 - tMin, 0.0, 1.0);
      vec3 pigment = alpha > 0.0 ? (tSrgb - vec3(1.0 - alpha)) / alpha : vec3(0.0);
      pigment = clamp(pigment, 0.0, 1.0);
      o = vec4(pigment * alpha * shade, alpha);
    } else {
      float litMin = min(min(lit.r, lit.g), lit.b);
      o = vec4(clamp(lit - vec3(litMin), 0.0, 1.0), clamp(1.0 - litMin, 0.0, 1.0));
    }
    return;
  }

  if (uMode == 2){
    // TRANSMITTANCE, opaque (R2.2 paper-agnostic multiply seam). lit is how
    // much paper light gets through the pigment. Composited with
    // mix-blend-mode: multiply over ANY fond: result = fond x lit, exactly the
    // live mode-4 layer's composite. No alpha to misread (F1 neon / fringe)
    // and no un-mix round-trip to lose thin strokes (F2 fade).
    o = vec4(lit, 1.0);
    return;
  }

  // Paper: the sheet's tint, lit relief, fibre mottling and flecks (linear light).
${paperColBlock}
${paperTint}  // On screen, a reference image shows through the paper, under the paint.
  if (uMode == 0 && uRefOpacity > 0.0){
    vec2 ruv = (uv - uRefRect.xy) / uRefRect.zw;
    if (ruv.x >= 0.0 && ruv.y >= 0.0 && ruv.x <= 1.0 && ruv.y <= 1.0){
      vec4 r = texture(uRef, ruv);
      vec3 lin = pow(r.rgb, vec3(2.2));
      paperCol = mix(paperCol, lin, r.a * uRefOpacity);
    }
  }
  // Back to linear for the paper multiply. The neutral condition (shade 1,
  // zero crest glint) keeps the legacy linear transmittance exactly, so a
  // relief-free sheet stays byte-identical (Phase 67 D-22). quick 270101-kz9
  // (review WR-01): the surface arm also closes this shortcut while any
  // Medium relief crest light is present, so the lift flows through
  // fromSRGB(lit) on the paper path too.
  vec3 litLinear = shade == 1.0 && crestGlint == 0.0${litLinearCrestGate} ? rgb : fromSRGB(lit);
  vec3 col = litLinear * paperCol;
${glint}
  // Wet paper reads darker and slightly cool.
  float ws = uMode == 3 ? 0.0 : smoothstep(0.02, 0.7, texture(uWet, uv).x) * (1.0 - uFlat);
  col *= vec3(1.0) - ws * vec3(0.12, 0.11, 0.08);

  // On screen, the cut edge of the sheet catches a faint shade, so it reads as a thin card.
  if (uShadow > 0.0){
    float inside = -sheetDist(gl_FragCoord.xy, 0.0);
    col *= mix(0.9, 1.0, smoothstep(0.0, 1.5 * uDpr, inside));
  }

  o = vec4(toSRGB(col), 1.0);
}`;
}

/**
 * The shipped compositor — every export, the amount-0 path and every draw
 * whose target is a texture. Byte-identical to the pre-change source: the
 * layer-only insertions above all emit the empty string.
 */
export const displayFS = displaySource(false);

/**
 * The LIVE compositor while an Edge stroke's layer is open (bound by
 * Engine.drawDisplay only when the render target is null AND `layerOpen` is
 * true). Shows the coefficient mix the stroke-end merge will commit; never
 * bound by an export.
 */
export const displayLayerFS = displaySource(true);

/**
 * Solid Bristle Q2b (261206-gjh): the blended surface, picked by
 * Engine.drawDisplay whenever the sheet's per-texel marker is non-empty (or
 * the live stroke is bristle-solid). Computes the shipped neutral shade
 * verbatim, the gained study shade, and mixes them by the per-texel marker —
 * so a mixed sheet keeps each stroke's law and a marker-empty sheet never
 * selects this program. Declares uMarker (unit 14) on top of displayFS's exact
 * uniform set; the RGBA16F marker carries the union weight, the gain-weighted
 * amplitude numerator and (since 261222-fhh) the gain-weighted burial
 * thickness numerator (B lane), so every study-only term is marker-,
 * amplitude- and burial-weighted.
 */
export const displaySurfaceFS = displaySource(false, true);

/**
 * The blended surface over the live Edge layer. The marker weight is the SAME
 * law-channel union the fourth merge pass commits, so committing changes no
 * pixel. Declares uMarker, uSolidLive, the live gain uniform and uLayerLaw
 * (unit 15).
 */
export const displaySurfaceLayerFS = displaySource(true, true);

// ============================================================
//  Spec 11 — the NEUTRAL gather consumers (the identity gate).
//
//  Each consumer above composes `${HEADER}${BRISTLE_GATHER}`; the neutral
//  program must be the same consumer with the pre-change gather, byte for
//  byte. Deriving it from the ONE text (replacing the gather substring)
//  proves the rest of the program can never drift between the variants.
//  The engine builds these at construction and compiles the extended ones
//  lazily, the first time the driven feather noise is above 0 or the
//  falloff leaves 50.
// ============================================================
// The EXTENDED variants keep the shipped consumer names (that IS their text);
// these explicit aliases name the permutation at the selection site.
export const bristleDepositExtendedFS = bristleDepositFS;
export const bristleCoverExtendedFS = bristleCoverFS;
export const bristleReliefExtendedFS = bristleReliefFS;
export const bristleCoverLayerExtendedFS = bristleCoverLayerFS;
export const bristleMarkerExtendedFS = bristleMarkerFS;

export const bristleDepositNeutralFS = bristleDepositFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_NEUTRAL,
);
export const bristleCoverNeutralFS = bristleCoverFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_NEUTRAL,
);
export const bristleReliefNeutralFS = bristleReliefFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_NEUTRAL,
);
export const bristleCoverLayerNeutralFS = bristleCoverLayerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_NEUTRAL,
);
export const bristleMarkerNeutralFS = bristleMarkerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_NEUTRAL,
);

// Solid Bristle Q2 (261206-dui): the four surface consumers, derived EXACTLY
// like the neutral ones — one replace of the gather substring on the SAME
// extended consumer strings, so the surrounding program text can never drift.
export const bristleDepositSurfaceFS = bristleDepositFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE,
);
export const bristleCoverSurfaceFS = bristleCoverFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE,
);
export const bristleReliefSurfaceFS = bristleReliefFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE,
);
export const bristleCoverLayerSurfaceFS = bristleCoverLayerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE,
);
export const bristleMarkerSurfaceFS = bristleMarkerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE,
);

// v6.4 (2026-12-11): the corner permutations of the five surface consumers,
// derived the same way — one replace of the SAME program strings, so the
// single program text (and its codegen) can never drift between the shipped
// and corner variants. Selected per DRAW (Engine.gatherProgram) when the dab
// carries the corner-seal dose, never for a quiet or scripted stamp.
export const bristleDepositSurfaceCornerFS = bristleDepositFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_CORNER,
);
export const bristleCoverSurfaceCornerFS = bristleCoverFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_CORNER,
);
export const bristleReliefSurfaceCornerFS = bristleReliefFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_CORNER,
);
export const bristleCoverLayerSurfaceCornerFS = bristleCoverLayerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_CORNER,
);
export const bristleMarkerSurfaceCornerFS = bristleMarkerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_CORNER,
);

// quick 261213-tpo: the tip-offset consumers, derived the same way — one
// replace of the SAME five extended program strings, so the surrounding text
// (and its codegen) can never drift from the shipped surface consumers.
export const bristleDepositSurfaceOffsetFS = bristleDepositFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET,
);
export const bristleCoverSurfaceOffsetFS = bristleCoverFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET,
);
export const bristleReliefSurfaceOffsetFS = bristleReliefFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET,
);
export const bristleCoverLayerSurfaceOffsetFS = bristleCoverLayerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET,
);
export const bristleMarkerSurfaceOffsetFS = bristleMarkerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET,
);
export const bristleDepositSurfaceOffsetCornerFS = bristleDepositFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET_CORNER,
);
export const bristleCoverSurfaceOffsetCornerFS = bristleCoverFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET_CORNER,
);
export const bristleReliefSurfaceOffsetCornerFS = bristleReliefFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET_CORNER,
);
export const bristleCoverLayerSurfaceOffsetCornerFS = bristleCoverLayerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET_CORNER,
);
export const bristleMarkerSurfaceOffsetCornerFS = bristleMarkerFS.replace(
  BRISTLE_GATHER,
  () => BRISTLE_GATHER_SURFACE_OFFSET_CORNER,
);

// quick 261228-fmr: the photo-print consumers (the reveal stroke law). One
// chained derivation per family — the print gather, the pressure-scaled
// print alpha, and the photo-base colour/target — so the shipped consumers
// stay byte-identical and only the print variants change. quick 261228-moi
// adds the four marker variants (photoPrintMarker — gather swap only, the
// marker body byte-identical) so the layer fallback arm's Q2b law channel is
// honest for a print stroke.
// 2026-12-29 (photo opacity = brush opacity): the print alpha carries the
// Photo opacity `uPrintOpacity` (Engine.setPhotoBase's second argument). The
// print source pair is the full-opacity photo — no white matte — and the
// Photo opacity is the print's source-over weight, exactly a brush Opacity:
// canvas <- canvas * (1 - o*a) + photo * (o*a). 1 keeps the shipped full print.
const PRINT_ALPHA =
  'float a = clamp(g.shape, 0.0, 1.0) * printPress(uEdgePress) * uPrintOpacity * step(1.0 / 255.0, texture(uPrintB, vUv).a);';
const SHIPPED_ALPHA = 'float a = clamp(g.coverage, 0.0, 1.0);';
const SHIPPED_COLOR = 'vec4 cA = g.cA;\n  vec3 cB = g.cB;';
const PRINT_COLOR = 'vec4 cA = texture(uPrintA, vUv);\n  vec3 cB = texture(uPrintB, vUv).rgb;';
const SHIPPED_TARGET = 'float target = a * uCoverTarget * g.alpha;';
const PRINT_TARGET = 'float target = a;';

function photoPrintDeposit(base: string, gather: string): string {
  return base
    .replace(BRISTLE_GATHER, () => gather)
    .replace(SHIPPED_ALPHA, () => PRINT_ALPHA)
    .replace(SHIPPED_COLOR, () => PRINT_COLOR);
}

function photoPrintCover(base: string, gather: string): string {
  return base
    .replace(BRISTLE_GATHER, () => gather)
    .replace(SHIPPED_ALPHA, () => PRINT_ALPHA)
    .replace(SHIPPED_TARGET, () => PRINT_TARGET);
}

export const bristleDepositPrintFS = photoPrintDeposit(bristleDepositFS, BRISTLE_PRINT_GATHER);
export const bristleDepositPrintCornerFS = photoPrintDeposit(bristleDepositFS, BRISTLE_PRINT_GATHER_CORNER);
export const bristleDepositPrintOffsetFS = photoPrintDeposit(bristleDepositFS, BRISTLE_PRINT_GATHER_OFFSET);
export const bristleDepositPrintOffsetCornerFS = photoPrintDeposit(
  bristleDepositFS,
  BRISTLE_PRINT_GATHER_OFFSET_CORNER,
);
export const bristleCoverPrintFS = photoPrintCover(bristleCoverFS, BRISTLE_PRINT_GATHER);
export const bristleCoverPrintCornerFS = photoPrintCover(bristleCoverFS, BRISTLE_PRINT_GATHER_CORNER);
export const bristleCoverPrintOffsetFS = photoPrintCover(bristleCoverFS, BRISTLE_PRINT_GATHER_OFFSET);
export const bristleCoverPrintOffsetCornerFS = photoPrintCover(bristleCoverFS, BRISTLE_PRINT_GATHER_OFFSET_CORNER);
export const bristleCoverLayerPrintFS = photoPrintCover(bristleCoverLayerFS, BRISTLE_PRINT_GATHER);
export const bristleCoverLayerPrintCornerFS = photoPrintCover(bristleCoverLayerFS, BRISTLE_PRINT_GATHER_CORNER);
export const bristleCoverLayerPrintOffsetFS = photoPrintCover(bristleCoverLayerFS, BRISTLE_PRINT_GATHER_OFFSET);
export const bristleCoverLayerPrintOffsetCornerFS = photoPrintCover(
  bristleCoverLayerFS,
  BRISTLE_PRINT_GATHER_OFFSET_CORNER,
);

// quick 261228-moi: the honest fallback marker arm (Q2b surface-law channel)
// for a print stroke — the marker source with ONLY the gather swapped for the
// print gather (NO alpha / colour / target substitution): the marker body
// (the coverage/alpha discard and the four-lane marker output) stays
// byte-identical to bristleMarkerFS, so the law channel reads the same print
// gather (g.alpha) the print layer wrote.
function photoPrintMarker(base: string, gather: string): string {
  return base.replace(BRISTLE_GATHER, () => gather);
}

export const bristleMarkerPrintFS = photoPrintMarker(bristleMarkerFS, BRISTLE_PRINT_GATHER);
export const bristleMarkerPrintCornerFS = photoPrintMarker(bristleMarkerFS, BRISTLE_PRINT_GATHER_CORNER);
export const bristleMarkerPrintOffsetFS = photoPrintMarker(bristleMarkerFS, BRISTLE_PRINT_GATHER_OFFSET);
export const bristleMarkerPrintOffsetCornerFS = photoPrintMarker(
  bristleMarkerFS,
  BRISTLE_PRINT_GATHER_OFFSET_CORNER,
);

// quick 261230-suy: the four NEUTRAL print consumers — the Pen 1B photo reveal
// (gatherProgram's non-surface branch, printGatherNeutralProgram). Same
// shipped photoPrintDeposit / photoPrintCover / photoPrintMarker helpers over
// BRISTLE_PRINT_GATHER_NEUTRAL; no offset / corner variants (tipOffset 1 and
// the corner seal are surface-only).
export const bristleDepositPrintNeutralFS = photoPrintDeposit(bristleDepositFS, BRISTLE_PRINT_GATHER_NEUTRAL);
export const bristleCoverPrintNeutralFS = photoPrintCover(bristleCoverFS, BRISTLE_PRINT_GATHER_NEUTRAL);
export const bristleCoverLayerPrintNeutralFS = photoPrintCover(bristleCoverLayerFS, BRISTLE_PRINT_GATHER_NEUTRAL);
export const bristleMarkerPrintNeutralFS = photoPrintMarker(bristleMarkerFS, BRISTLE_PRINT_GATHER_NEUTRAL);

// 261222-fhh Law 2 direct path: the unified telescoped relief shader — the
// base (BRISTLE_GATHER) is exported for source pins but never registered; the
// four surface permutations are what reliefUnifiedProgram selects.
export const bristleReliefUnifiedFS = bristleReliefUnifiedSource(BRISTLE_GATHER);
export const bristleReliefUnifiedSurfaceFS = bristleReliefUnifiedSource(BRISTLE_GATHER_SURFACE);
export const bristleReliefUnifiedSurfaceCornerFS = bristleReliefUnifiedSource(BRISTLE_GATHER_SURFACE_CORNER);
export const bristleReliefUnifiedSurfaceOffsetFS = bristleReliefUnifiedSource(BRISTLE_GATHER_SURFACE_OFFSET);
export const bristleReliefUnifiedSurfaceOffsetCornerFS = bristleReliefUnifiedSource(BRISTLE_GATHER_SURFACE_OFFSET_CORNER);

// ============================================================
//  quick 261217-h8y — the committed key cache as the pickup canvas.
//
//  On a key opened on its committed cache (blank live sheet) the display
//  underlay IS the canvas the paint crosses. One GPU pass converts the sRGB
//  underlay into the sheet's 7-absorbance-coefficient pair; the base
//  permutations read that pair with the display seam's own gate
//  (Engine.basePickupActive(): underlayTex != null), never moving a neutral
//  byte.
//
//  Canvas law (one source, preview = pickup): where the sheet has paint the
//  sheet wins; where it has none the base is the canvas —
//    c_eff = c_sheet + c_base * (1 - cs)     union weight w = cs + ba * (1 - cs)
//  where cs is the sheet cover and ba the base darkness alpha 1 - min(t)
//  (stored in the conversion pair's oB.a). The conversion runs once at
//  setUnderlay time; the pickup shaders sample the converted pair — no
//  per-tap conversion.
// ============================================================

/** The GPU conversion pass: sRGB underlay -> 7 absorbance coefficients + darkness alpha. */
export const baseCanvasFS = `${HEADER}${pigmentFromDisplayGLSL()}`;

// The base carrier's wetAt block: the sheet keeps its last-touch decay; a
// committed-base texel is ALWAYS WET (age 0) — its wetness is the normalized
// union weight only, `min(ba * (1 - cs) / uBodyFloor, 1)`.
const CARRIER_BASE_WETAT = `float wetAt(vec2 uv){
  float cs = clamp(texture(uCover, uv).x, 0.0, 1.0);
  float sheet;
  if (uWetMode == 1) {
    float age = max(uNow - texture(uTimes, uv).r, 0.0);
    sheet = exp(-age / max(uWetSeconds, 1.0)) * clamp(cs / uBodyFloor, 0.0, 1.0);
  } else {
    sheet = texture(uWet, uv).x * cs;
  }
  float baseWet = min(texture(uBaseB, uv).a * (1.0 - cs) / uBodyFloor, 1.0);
  return clamp(sheet + baseWet, 0.0, 1.0);
}`;

/** Replace the wetAt function block (from `float wetAt(vec2 uv){` to its `\n}`). */
function replaceWetAt(source: string, replacement: string): string {
  const start = source.indexOf('float wetAt(vec2 uv){');
  if (start < 0) return source;
  const end = source.indexOf('\n}', start);
  if (end < 0) return source;
  return source.slice(0, start) + replacement + source.slice(end + 2);
}

/**
 * The base-aware carrier, derived from the evaluated neutral carrier by
 * `.replace()` calls only (the surrounding program text can never drift).
 * Transforms: the base pair uniforms; the three union cover weights
 * w_i = a_i + ba_i * (1 - a_i); the effective canvas c_sheet + c_base *
 * (1 - cs) per tap; and the always-wet base wetAt block. liftGate,
 * samePaint, pickup and the carried mix stay verbatim.
 */
export const bristleCarrierBaseFS = replaceWetAt(
  bristleCarrierFS
    .replace(
      'uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uWet, uCover;',
      'uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uWet, uCover;\nuniform sampler2D uBaseA, uBaseB;',
    )
    .replace(
      'float w0 = a0;\n  float w1 = a1;\n  float w2 = a2;',
      'float w0 = a0 + texture(uBaseB, pos - tapUv).a * (1.0 - a0);\n  float w1 = a1 + texture(uBaseB, pos).a * (1.0 - a1);\n  float w2 = a2 + texture(uBaseB, pos + tapUv).a * (1.0 - a2);',
    )
    .replace(
      'canvasA = (canvasAt(pos - tapUv) * w0 + canvasAt(pos) * w1 + canvasAt(pos + tapUv) * w2) / wSum;',
      'canvasA = ((canvasAt(pos - tapUv) + texture(uBaseA, pos - tapUv) * (1.0 - a0)) * w0 + (canvasAt(pos) + texture(uBaseA, pos) * (1.0 - a1)) * w1 + (canvasAt(pos + tapUv) + texture(uBaseA, pos + tapUv) * (1.0 - a2)) * w2) / wSum;',
    )
    .replace(
      'canvasB = (canvasAtB(pos - tapUv) * w0 + canvasAtB(pos) * w1 + canvasAtB(pos + tapUv) * w2) / wSum;',
      'canvasB = ((canvasAtB(pos - tapUv) + texture(uBaseB, pos - tapUv).rgb * (1.0 - a0)) * w0 + (canvasAtB(pos) + texture(uBaseB, pos).rgb * (1.0 - a1)) * w1 + (canvasAtB(pos + tapUv) + texture(uBaseB, pos + tapUv).rgb * (1.0 - a2)) * w2) / wSum;',
    ),
  CARRIER_BASE_WETAT,
);

// ============================================================
//  quick 261217-h8y (Task 2) — the base snapshot and the base gather
//  permutations. Same law as the base carrier: the effective canvas
//  c_sheet + c_base * (1 - cs) and the union cover weight cs + ba * (1 - cs);
//  the base texel is ALWAYS WET (age 0), the sheet keeps its decay. Neutral
//  exports stay byte-identical — these are separate constants selected only
//  while Engine.basePickupActive().
// ============================================================

/** The gather consumer keys the Engine selects over (one shared union). */
export type BristleConsumer = 'bristleDeposit' | 'bristleCover' | 'bristleRelief' | 'bristleCoverLayer' | 'bristleMarker';

/**
 * The base-aware gather transform: adds the base cover uniform and swaps the
 * gather wetAt block for the always-wet union law. A hoisted function
 * declaration with inline literals only — it runs at module evaluation
 * (BRISTLE_GATHER_BASE is built beside the other gather constants), so it
 * must not reference a top-level `const` declared later.
 */
function applyGatherBase(source: string): string {
  const withUniform = source.replace(
    'uniform sampler2D uSnapB;',
    'uniform sampler2D uSnapB;\nuniform sampler2D uBaseB;\nuniform float uPhotoBase;',
  );
  const wetAt = `float wetAt(vec2 uv){
  float age = max(uNow - texture(uTimes, uv).r, 0.0);
  float cs = clamp(texture(uSnapB, uv).a, 0.0, 1.0);
  float sheetWet = exp(-age / max(uWetSeconds, 1.0)) * min(cs / uBodyFloor, 1.0);
  float baseWet = min(texture(uBaseB, uv).a * (1.0 - cs) / uBodyFloor, 1.0);
  return clamp(sheetWet + baseWet, 0.0, 1.0);
}`;
  const start = withUniform.indexOf('float wetAt(vec2 uv){');
  if (start < 0) return withUniform;
  const end = withUniform.indexOf('\n}', start);
  if (end < 0) return withUniform;
  return withUniform.slice(0, start) + wetAt + withUniform.slice(end + 2);
}

/** The six base gather constants — one generator, the fifth parameter true. */
export const BRISTLE_GATHER_BASE = bristleGatherSource(true, false, false, false, true);
export const BRISTLE_GATHER_BASE_NEUTRAL = bristleGatherSource(false, false, false, false, true);
export const BRISTLE_GATHER_BASE_SURFACE = bristleGatherSource(true, true, false, false, true);
export const BRISTLE_GATHER_BASE_SURFACE_CORNER = bristleGatherSource(true, true, true, false, true);
export const BRISTLE_GATHER_BASE_SURFACE_OFFSET = bristleGatherSource(true, true, false, true, true);
export const BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER = bristleGatherSource(true, true, true, true, true);

// The base snapshot: oA/oB.rgb carry the effective canvas c_sheet + c_base *
// (1 - cs); oB.a stays the SHEET cover (the gather derives the union from it
// plus uBaseB.a).
export const bristleCanvasBaseFS = bristleCanvasFS
  .replace(
    'uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uCover;',
    'uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uCover;\nuniform sampler2D uBaseA, uBaseB;',
  )
  .replace(
    'oA = texture(uInkA, vUv) + texture(uFixedA, vUv);',
    'float share = 1.0 - clamp(texture(uCover, vUv).x, 0.0, 1.0);\n  oA = texture(uInkA, vUv) + texture(uFixedA, vUv) + texture(uBaseA, vUv) * share;',
  )
  .replace(
    'vec3 b = (texture(uInkB, vUv) + texture(uFixedB, vUv)).rgb;',
    'vec3 b = (texture(uInkB, vUv) + texture(uFixedB, vUv)).rgb + texture(uBaseB, vUv).rgb * share;',
  );

/**
 * 261227-e2b: the Ignore-paint-mask-OFF blank-paper gate in the base consumers
 * reads the cover union weight cs + ba * (1 - cs) weighted by uPhotoBase (1
 * when the bound base is a photo base, 0 on painted pickup where the gate
 * reduces bit-exact to the sheet-only term). The smear gate (baseUnionGate)
 * and the cover target (baseUnionTarget) keep the unweighted h8y union.
 */
function photoBlankGate(source: string): string {
  return source.replace(
    'a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));',
    'a *= smoothstep(0.55, 0.85, clamp((texture(uSnapB, vUv).a + texture(uBaseB, vUv).a * uPhotoBase * (1.0 - texture(uSnapB, vUv).a)) / uBodyFloor, 0.0, 1.0));',
  );
}

/** Union solid gate: the cover weight is cs + ba * (1 - cs), ba = uBaseB.a. */
function baseUnionGate(source: string): string {
  return photoBlankGate(
    source.replace(
      'smear *= smoothstep(0.55, 0.85, clamp(snapB.a / uBodyFloor, 0.0, 1.0));',
      'smear *= smoothstep(0.55, 0.85, clamp((snapB.a + texture(uBaseB, vUv).a * (1.0 - snapB.a)) / uBodyFloor, 0.0, 1.0));',
    ),
  );
}

/** Union cover target: the cover drags toward cs + ba * (1 - cs). */
function baseUnionTarget(source: string): string {
  return photoBlankGate(
    source.replace(
      'target = mix(target, a * uCoverTarget * snapB.a, smear);',
      'target = mix(target, a * uCoverTarget * (snapB.a + texture(uBaseB, vUv).a * (1.0 - snapB.a)), smear);',
    ),
  );
}

// 30 base consumers = 5 consumers x 6 flavors, each derived by ONE replace of
// the SAME consumer string (the derivation shape of the neutral/surface
// consumers above), so the surrounding program text can never drift.
export const bristleDepositBaseFS = baseUnionGate(bristleDepositFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE));
export const bristleCoverBaseFS = baseUnionTarget(bristleCoverFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE));
export const bristleReliefBaseFS = bristleReliefFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE);
export const bristleCoverLayerBaseFS = baseUnionTarget(bristleCoverLayerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE));
export const bristleMarkerBaseFS = bristleMarkerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE);

export const bristleDepositBaseNeutralFS = baseUnionGate(bristleDepositFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_NEUTRAL));
export const bristleCoverBaseNeutralFS = baseUnionTarget(bristleCoverFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_NEUTRAL));
export const bristleReliefBaseNeutralFS = bristleReliefFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_NEUTRAL);
export const bristleCoverLayerBaseNeutralFS = baseUnionTarget(bristleCoverLayerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_NEUTRAL));
export const bristleMarkerBaseNeutralFS = bristleMarkerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_NEUTRAL);

export const bristleDepositBaseSurfaceFS = baseUnionGate(bristleDepositFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE));
export const bristleCoverBaseSurfaceFS = baseUnionTarget(bristleCoverFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE));
export const bristleReliefBaseSurfaceFS = bristleReliefFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE);
export const bristleCoverLayerBaseSurfaceFS = baseUnionTarget(bristleCoverLayerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE));
export const bristleMarkerBaseSurfaceFS = bristleMarkerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE);

export const bristleDepositBaseSurfaceCornerFS = baseUnionGate(bristleDepositFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_CORNER));
export const bristleCoverBaseSurfaceCornerFS = baseUnionTarget(bristleCoverFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_CORNER));
export const bristleReliefBaseSurfaceCornerFS = bristleReliefFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_CORNER);
export const bristleCoverLayerBaseSurfaceCornerFS = baseUnionTarget(bristleCoverLayerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_CORNER));
export const bristleMarkerBaseSurfaceCornerFS = bristleMarkerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_CORNER);

export const bristleDepositBaseSurfaceOffsetFS = baseUnionGate(bristleDepositFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET));
export const bristleCoverBaseSurfaceOffsetFS = baseUnionTarget(bristleCoverFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET));
export const bristleReliefBaseSurfaceOffsetFS = bristleReliefFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET);
export const bristleCoverLayerBaseSurfaceOffsetFS = baseUnionTarget(bristleCoverLayerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET));
export const bristleMarkerBaseSurfaceOffsetFS = bristleMarkerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET);

export const bristleDepositBaseSurfaceOffsetCornerFS = baseUnionGate(bristleDepositFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER));
export const bristleCoverBaseSurfaceOffsetCornerFS = baseUnionTarget(bristleCoverFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER));
export const bristleReliefBaseSurfaceOffsetCornerFS = bristleReliefFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER);
export const bristleCoverLayerBaseSurfaceOffsetCornerFS = baseUnionTarget(bristleCoverLayerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER));
export const bristleMarkerBaseSurfaceOffsetCornerFS = bristleMarkerFS.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER);
