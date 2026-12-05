const quad = (x0, y0, x1, y1, x2, y2) => (t) => {
  const mt = 1 - t;
  return [
    mt * mt * x0 + 2 * mt * t * x1 + t * t * x2,
    mt * mt * y0 + 2 * mt * t * y1 + t * t * y2,
  ];
};

// Fan-like wrist sweep matching the golden reference (dry-bristle fan).
export function goldenArc() {
  return { sampler: quad(330, 800, 560, 30, 1210, 540), steps: 660 };
}

// The same sweep repeated as a wrist fan: every band is the base arc rotated
// about a pivot below-left, so the roots converge and the dry tails spread
// out exactly like the reference artwork.
export function goldenFan() {
  const base = quad(330, 800, 560, 30, 1210, 540);
  const pivot = [70, 1010];
  const strokes = [];
  const n = 9;
  const step = 0.09;
  for (let k = 0; k < n; k++) {
    const a = (k - (n - 1) / 2) * step;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const trim = 0.02 + 0.008 * Math.abs(k - (n - 1) / 2);
    strokes.push({
      steps: 520,
      sampler: (t) => {
        const u = trim + (1 - 2 * trim) * t;
        const p = base(u);
        const dx = p[0] - pivot[0];
        const dy = p[1] - pivot[1];
        return [pivot[0] + dx * ca - dy * sa, pivot[1] + dx * sa + dy * ca];
      },
    });
  }
  return strokes;
}

// Straight sweep with a light turn, matching the magenta reference.
export function pinkSweep() {
  return { sampler: quad(200, 720, 780, 280, 1230, 540), steps: 460 };
}

export function paintDemo(engine, strokes) {
  const token = { cancelled: false };
  let si = 0;
  let i = 0;
  let active = false;
  const tick = () => {
    if (token.cancelled) return;
    const st = strokes[si];
    if (!st) return;
    if (!active) {
      const [x, y] = st.sampler(0);
      engine.begin(x, y, st.params);
      active = true;
      i = 0;
    }
    const t0 = performance.now();
    while (i < st.steps && performance.now() - t0 < 9) {
      i++;
      const [x, y] = st.sampler(i / st.steps);
      engine.moveTo(x, y);
    }
    if (i >= st.steps) {
      const [x, y] = st.sampler(1);
      engine.end(x, y);
      active = false;
      si++;
    }
    if (si < strokes.length) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return token;
}
