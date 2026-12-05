const VERT = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(P[gl_VertexID], 0.0, 1.0);
}`;

// Reference surface pass port (s01/s02 WGSL): surface = film height * relief +
// paper tooth buried by the film (exp(-paint * 400)); classic directional
// diffuse around the flat-plane reference, groove occlusion, self-shadow
// tint toward the paint hue, soft Blinn highlight. Color coverage comes from
// the paint alpha, relief from the height buffer, exactly as the app
// separates them.
const FRAG = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uPaint;
uniform sampler2D uHeight;
uniform sampler2D uTooth;
uniform vec2 uRes;
uniform vec3 uPaper;
uniform vec3 uLight;
uniform float uPaperScale;
uniform float uPaperDepth;
uniform float uRelief;
uniform float uGloss;
uniform float uCavity;
uniform float uShadeLift;
uniform float uShadeFloor;
uniform float uShadeMax;
uniform float uShine;
uniform float uBodyGrain;

// The same tooth array gates the CPU deposit and embosses here: one texture
// keeps both passes aligned and avoids hashing noise per sample.
float paperTooth(vec2 frag) {
  ivec2 ip = ivec2(clamp(frag, vec2(0.0), uRes - 1.0));
  ip.y = int(uRes.y) - 1 - ip.y;
  return texelFetch(uTooth, ip, 0).r;
}

vec4 paint(vec2 frag) {
  ivec2 ip = ivec2(clamp(frag, vec2(0.0), uRes - 1.0));
  ip.y = int(uRes.y) - 1 - ip.y;
  return texelFetch(uPaint, ip, 0);
}

float film(vec2 frag) {
  ivec2 ip = ivec2(clamp(frag, vec2(0.0), uRes - 1.0));
  ip.y = int(uRes.y) - 1 - ip.y;
  return texelFetch(uHeight, ip, 0).r;
}

float paintPx(vec2 frag) {
  return film(frag) * uRelief * 100.0;
}

// Paper relief lives in the support itself (s00 paperHeight): the film only
// buries it. It is present on bare paper too, which is what keeps a grain
// under the paint once the film thins. Axis 2: the tooth never drops below
// uBodyGrain of its bare amplitude, so the grain reads INSIDE the stroke
// body, not only at its silhouette. One tooth, deposit and relief alike.
float paperAt(vec2 frag, float h) {
  float keep = max(exp(-h * 400.0), uBodyGrain);
  return paperTooth(frag) * uPaperDepth * 6.0 * keep;
}

float surf(vec2 frag) {
  float h = film(frag);
  return h * uRelief * 100.0 + paperAt(frag, h);
}

// Groove / contact occlusion (s02 Look 2): how far nearby paint rises above
// this point within 3 to 7 px, neighbours toward the light weighted most.
float groove(vec2 frag, float center) {
  vec2 ld = normalize(vec2(uLight.x, uLight.y) + vec2(1e-5));
  float sum = 0.0;
  float total = 0.0;
  for (int k = 0; k < 8; k++) {
    float a = float(k) * 0.785398;
    vec2 d = vec2(cos(a), sin(a));
    float bias = max(0.05, 0.35 + 0.65 * dot(d, ld));
    for (int j = 1; j <= 2; j++) {
      float r = j == 1 ? 3.0 : 7.0;
      float w = bias / float(j);
      sum += w * clamp((paintPx(frag + d * r) - center) / r, 0.0, 1.0);
      total += w;
    }
  }
  return sum / max(total, 1e-4);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec4 t = paint(frag);
  float cover = clamp(t.a, 0.0, 1.0);
  vec3 pig = t.a > 1e-5 ? t.rgb / t.a : vec3(0.0);
  float h = film(frag);
  float th = paperTooth(frag);

  float hL = surf(frag + vec2(-1.0, 0.0));
  float hR = surf(frag + vec2(1.0, 0.0));
  float hD = surf(frag + vec2(0.0, -1.0));
  float hU = surf(frag + vec2(0.0, 1.0));
  float hL2 = surf(frag + vec2(-2.0, 0.0));
  float hR2 = surf(frag + vec2(2.0, 0.0));
  float hD2 = surf(frag + vec2(0.0, -2.0));
  float hU2 = surf(frag + vec2(0.0, 2.0));
  // s01 widens the diffuse normal so pixel grain does not punch dark holes
  // while the several-pixel bristle ridges keep their full slope.
  float dx1 = (hL - hR) * 0.5;
  float dy1 = (hD - hU) * 0.5;
  float dx2 = (hL2 - hR2) * 0.25;
  float dy2 = (hD2 - hU2) * 0.25;
  vec3 n = normalize(vec3(dx1 * 1.2, dy1 * 1.2, 1.0));
  vec3 nd = normalize(vec3(mix(dx1, dx2, 0.8) * 1.8, mix(dy1, dy2, 0.8) * 1.8, 1.0));

  float occ = groove(frag, h * uRelief * 100.0);

  // Classic directional (s02): flat plane stays at 1, ridges rise, slopes
  // away from the light fall; groove occlusion digs the bristle valleys.
  float diff = max(0.0, dot(nd, uLight));
  float shade = 1.0 + uShadeLift * (diff - uLight.z);
  shade *= 1.0 - clamp(uCavity * 2.0 * occ, 0.0, 0.5);
  shade = clamp(shade, uShadeFloor, uShadeMax);

  // Self-shadow tint (Look 2): shaded paint deepens in its own hue instead
  // of going grey, so the emboss stays saturated like the reference.
  vec3 hue = pig / max(max(pig.r, max(pig.g, pig.b)), 1e-4);
  float chroma = 1.0 - min(hue.r, min(hue.g, hue.b));
  vec3 sh = vec3(shade);
  if (shade < 1.0) {
    vec3 e = vec3(1.0) + 0.25 * chroma * 3.0 * (1.0 - hue);
    sh = pow(vec3(shade), e);
  }

  vec3 hv = normalize(uLight + vec3(0.0, 0.0, 1.0));
  float spec = max(0.0, pow(max(dot(n, hv), 0.0), uShine) - pow(hv.z, uShine));

  // The support keeps its own paper color; paint shadows touch its foot.
  vec3 paperCol = uPaper * (0.976 + 0.035 * th);
  float paperShade = 1.0 + 0.10 * (shade - 1.0) - 0.25 * occ;
  vec3 base = mix(paperCol * paperShade, pig * sh, cover);
  base += spec * uGloss * 0.32 * cover * vec3(1.0, 0.98, 0.94);
  outColor = vec4(base, 1.0);
}`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || 'shader compile failed');
  }
  return sh;
}

export class ReliefRenderer {
  constructor(canvas, w, h) {
    canvas.width = w;
    canvas.height = h;
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error('WebGL2 is unavailable');
    this.gl = gl;
    this.w = w;
    this.h = h;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'program link failed');
    }
    this.prog = prog;
    this.u = {};
    for (const name of [
      'uPaint', 'uHeight', 'uTooth', 'uRes', 'uPaper', 'uLight', 'uPaperScale',
      'uPaperDepth', 'uRelief', 'uGloss', 'uCavity', 'uShadeLift', 'uShadeFloor',
      'uShadeMax', 'uShine', 'uBodyGrain',
    ]) {
      this.u[name] = gl.getUniformLocation(prog, name);
    }
    this.tex = this.makeTexture(gl.RGBA32F);
    this.texH = this.makeTexture(gl.R32F);
    this.texT = this.makeTexture(gl.R32F);
  }

  makeTexture(internal) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, internal, this.w, this.h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    return tex;
  }

  upload(color, height) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.w, this.h, gl.RGBA, gl.FLOAT, color);
    gl.bindTexture(gl.TEXTURE_2D, this.texH);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.w, this.h, gl.RED, gl.FLOAT, height);
  }

  uploadTooth(tooth) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.texT);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.w, this.h, gl.RED, gl.FLOAT, tooth);
  }

  draw(p) {
    const gl = this.gl;
    gl.viewport(0, 0, this.w, this.h);
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(this.u.uPaint, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texH);
    gl.uniform1i(this.u.uHeight, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.texT);
    gl.uniform1i(this.u.uTooth, 2);
    gl.uniform2f(this.u.uRes, this.w, this.h);
    gl.uniform3f(this.u.uPaper, p.paperColor[0], p.paperColor[1], p.paperColor[2]);
    // Paint lighting: Direction 89° (stored slider), elevation 40°, strength
    // 70% — the same directional model the app lights the layer with.
    const elev = (40 * Math.PI) / 180;
    const ce = Math.cos(elev);
    const lx = ce * Math.cos(p.lightAz);
    const ly = ce * Math.sin(p.lightAz);
    const lz = Math.sin(elev);
    gl.uniform3f(this.u.uLight, lx, ly, lz);
    gl.uniform1f(this.u.uPaperScale, p.paperScale);
    gl.uniform1f(this.u.uPaperDepth, p.paperDepth);
    gl.uniform1f(this.u.uRelief, p.relief);
    gl.uniform1f(this.u.uGloss, p.gloss);
    gl.uniform1f(this.u.uCavity, p.cavity);
    gl.uniform1f(this.u.uShadeLift, p.shadeLift);
    gl.uniform1f(this.u.uShadeFloor, p.shadeFloor ?? 0.55);
    gl.uniform1f(this.u.uShadeMax, p.shadeMax ?? 1.45);
    gl.uniform1f(this.u.uShine, p.shine);
    gl.uniform1f(this.u.uBodyGrain, p.bodyGrain ?? 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // The artist-triggered ink measurement reads the composited frame: the
  // same definition the 011 prototype used (spike 010 measure-band), on one
  // retained frame — no agent render.
  readRGBA() {
    const gl = this.gl;
    const buf = new Uint8Array(this.w * this.h * 4);
    gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    return buf;
  }
}
