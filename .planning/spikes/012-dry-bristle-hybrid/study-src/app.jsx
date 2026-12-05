import { useEffect, useRef } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { Engine } from './engine.js';
import { ReliefRenderer } from './renderer.js';
import { measureInk } from './measure.js';
import { paintDemo, goldenArc, goldenFan, pinkSweep } from './demo.js';
import tipUrl from '../assets/tip.png?inline';
import tipPreviewUrl from '../assets/tip-preview.png?inline';

const W = 1440;
const H = 900;

// Natural dry-bristle preset (natural-bristles pack):
// natural: kind oil, contact flat, mix 35, load 40, drag 20, viscosity 100,
// bristles 50, length 20, dryness 30, useBrushTip true, flowJit 100.
// Stored defaults from the tuned panel: Size 120, Opacity 100, Bristles 34,
// Load 43, Drag 100, Viscosity 94, Length 54, Dryness 26, Flow jitter 86.
const MAGENTA_BRISTLES = {
  color: '#e020d0',
  size: 120,
  opacity: 1,
  bristles: 0.34,
  load: 0.43,
  drag: 1,
  viscosity: 0.94,
  length: 0.54,
  dryness: 0.26,
  flowJit: 0.86,
  tipStamp: true,
};

const DRY_BRISTLES = {
  color: '#e0aa2c',
  size: 210,
  opacity: 1,
  bristles: 0.5,
  load: 0.4,
  drag: 0.2,
  viscosity: 1,
  length: 0.2,
  dryness: 0.3,
  flowJit: 1,
  tipStamp: true,
};

const FAN_BRISTLES = {
  ...DRY_BRISTLES,
  size: 115,
  dryness: 0.32,
  load: 0.45,
  bristles: 0.2,
};

const ROUGH_BRISTLES = {
  color: '#cf4053',
  size: 170,
  opacity: 0.95,
  bristles: 0.14,
  load: 0.75,
  drag: 0.6,
  viscosity: 1,
  length: 0.65,
  dryness: 0.3,
  flowJit: 0.35,
  tipStamp: true,
};

// Stored paper defaults: Paper grain 0.35, Grain scale 1.1 px, Relief 0.5,
// Gloss 0.06, Cavity 0.07, Light 89°. Interior constants follow the app's
// Paint lighting panel: elevation 40°, strength 70, paint gloss 30, shadow
// intensity 40, reach 20, softness 75, and the magenta canvas (#FAF0F5).
const PAPER = {
  paperScale: 1.1,
  paperDepth: 0.35,
  relief: 0.5,
  gloss: 0.06,
  cavity: 0.07,
  lightAz: (89 * Math.PI) / 180,
  shadeLift: 0.7,
  shadeFloor: 0.55,
  shadeMax: 1.45,
  shine: 33,
  paperColor: [0.987, 0.947, 0.967],
};

// Spike 012 surface amplitude presets (axis 1), applied as a set: the 011
// timid emboss, the study's aggressive one, and the compromise. The extra
// dials (relief height, shade lift, cavity, gloss, light) stay live.
const SURFACE_PRESETS = {
  '011': { relief: 0.12, shadeLift: 0.35, shadeFloor: 0.72, shadeMax: 1.26, cavity: 0, gloss: 0 },
  hybrid: { relief: 0.3, shadeLift: 0.5, shadeFloor: 0.66, shadeMax: 1.34, cavity: 0.035, gloss: 0.03 },
  study: { relief: 0.5, shadeLift: 0.7, shadeFloor: 0.55, shadeMax: 1.45, cavity: 0.07, gloss: 0.06 },
};

// Spike 012: the trace arms and the seeded-determinism seed.
const MODE = {
  seed: 1337,
  strokeMode: 'tip',
  surfacePreset: 'study',
  bodyGrain: 0.35,
  hybPitch: 2.4,
  hybFlow: 1,
  hybDepletion: 0.3,
};

const INITIAL = { ...MAGENTA_BRISTLES, ...PAPER, ...MODE };

const pct = (v) => `${Math.round(v * 100)}%`;
const d1 = (v) => v.toFixed(1);
const d2 = (v) => v.toFixed(2);
const hex8 = (v) => `#${(v >>> 0).toString(16).padStart(8, '0')}`;
const r3 = (v) => (v === null || v === undefined ? '—' : v.toFixed(3));

function Slider({ label, value, min, max, step, display, onChange }) {
  return (
    <label class="row">
      <span class="row-label">{label}</span>
      <span class="row-value">{display}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onInput={(e) => onChange(parseFloat(e.currentTarget.value))}
      />
    </label>
  );
}

export function App() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const rendererRef = useRef(null);
  const demoRef = useRef(null);
  const params = useSignal(INITIAL);
  const strokeInfo = useSignal(null);
  const measureResult = useSignal(null);

  const set = (key, v) => {
    params.value = { ...params.value, [key]: v };
  };

  const applyBrush = (brush) => {
    params.value = { ...params.value, ...brush };
  };

  const applySurface = (name) => {
    const preset = SURFACE_PRESETS[name];
    if (preset) params.value = { ...params.value, ...preset, surfacePreset: name };
  };

  const startDemo = (geometry, brush) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (demoRef.current) demoRef.current.cancelled = true;
    const P = { ...params.value, ...brush };
    params.value = P;
    engine.reset();
    const geo = geometry();
    const list = Array.isArray(geo) ? geo : [geo];
    demoRef.current = paintDemo(engine, list.map((g) => ({ ...g, params: P })));
  };

  const runMeasure = () => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.draw(params.value);
    const rgba = renderer.readRGBA();
    measureResult.value = measureInk(rgba, W, H);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const engine = new Engine(W, H);
    const renderer = new ReliefRenderer(canvas, W, H);
    engineRef.current = engine;
    rendererRef.current = renderer;
    engine.onStroke = (info) => {
      strokeInfo.value = info;
    };

    const img = new Image();
    img.onload = () => {
      engine.setTip(img);
      if (location.hash === '#fan') startDemo(goldenFan, FAN_BRISTLES);
      else startDemo(pinkSweep, MAGENTA_BRISTLES);
    };
    img.src = tipUrl;

    let drawing = false;
    const toCanvas = (e) => {
      const r = canvas.getBoundingClientRect();
      return [
        ((e.clientX - r.left) * W) / r.width,
        ((e.clientY - r.top) * H) / r.height,
      ];
    };
    const onDown = (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      if (demoRef.current) {
        demoRef.current.cancelled = true;
        demoRef.current = null;
      }
      const [x, y] = toCanvas(e);
      engine.begin(x, y, { ...params.value });
      drawing = true;
    };
    const onMove = (e) => {
      if (!drawing) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of evs) {
        const [x, y] = toCanvas(ev);
        engine.moveTo(x, y);
      }
    };
    const onUp = (e) => {
      if (!drawing) return;
      drawing = false;
      const [x, y] = toCanvas(e);
      engine.end(x, y);
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    let raf = 0;
    let lastSig = '';
    const loop = () => {
      const P = params.value;
      const sig = JSON.stringify(P);
      if (engine.toothDirty && engine.tooth) {
        renderer.uploadTooth(engine.tooth);
        engine.toothDirty = false;
      }
      if (engine.dirty) {
        renderer.upload(engine.px, engine.ph);
        engine.dirty = false;
        lastSig = sig;
        renderer.draw(P);
      } else if (sig !== lastSig) {
        lastSig = sig;
        renderer.draw(P);
      }
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      if (demoRef.current) demoRef.current.cancelled = true;
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const p = params.value;
  const angleDeg = Math.round((p.lightAz * 180) / Math.PI);
  const info = strokeInfo.value;
  const m = measureResult.value;

  return (
    <div class="app">
      <main class="stage">
        <div class="canvas-wrap">
          <canvas ref={canvasRef} width={W} height={H} />
        </div>
        <p class="hint">
          Drag on the canvas to paint — brush and trace mode apply to new
          strokes; surface and paper re-shade at once
        </p>
      </main>
      <aside class="panel">
        <header>
          <h1>Solid bristle study</h1>
          <p class="sub">
            natural oil engine · tip stamp vs hybrid sweep · paper tooth · relief emboss
          </p>
        </header>

        <section>
          <h2>Brush</h2>
          <div class="swatches">
            <input
              type="color"
              value={p.color}
              onInput={(e) => set('color', e.currentTarget.value)}
            />
            <button class="chip" onClick={() => set('color', '#d28f0f')}>Ochre</button>
            <button class="chip" onClick={() => set('color', '#c21ad0')}>Magenta</button>
            <button class="chip" onClick={() => set('color', '#2b3550')}>Ink</button>
          </div>
          <div class="buttons presets">
            <button class="chip" onClick={() => applyBrush(DRY_BRISTLES)}>Dry Bristles</button>
            <button class="chip" onClick={() => applyBrush(ROUGH_BRISTLES)}>Rough Bristles</button>
          </div>
          <Slider label="Size" value={p.size} min={20} max={320} step={2}
            display={`${Math.round(p.size)} px`} onChange={(v) => set('size', v)} />
          <Slider label="Opacity" value={p.opacity * 100} min={5} max={100} step={1}
            display={pct(p.opacity)} onChange={(v) => set('opacity', v / 100)} />
          <Slider label="Bristles" value={p.bristles * 100} min={0} max={100} step={1}
            display={pct(p.bristles)} onChange={(v) => set('bristles', v / 100)} />
          <Slider label="Load" value={p.load * 100} min={0} max={100} step={1}
            display={pct(p.load)} onChange={(v) => set('load', v / 100)} />
          <Slider label="Drag" value={p.drag * 100} min={0} max={100} step={1}
            display={pct(p.drag)} onChange={(v) => set('drag', v / 100)} />
          <Slider label="Viscosity" value={p.viscosity * 100} min={0} max={100} step={1}
            display={pct(p.viscosity)} onChange={(v) => set('viscosity', v / 100)} />
          <Slider label="Length" value={p.length * 100} min={0} max={100} step={1}
            display={pct(p.length)} onChange={(v) => set('length', v / 100)} />
          <Slider label="Dryness" value={p.dryness * 100} min={0} max={100} step={1}
            display={pct(p.dryness)} onChange={(v) => set('dryness', v / 100)} />
          <Slider label="Flow jitter" value={p.flowJit * 100} min={0} max={100} step={1}
            display={pct(p.flowJit)} onChange={(v) => set('flowJit', v / 100)} />
          <label class="check">
            <input
              type="checkbox"
              checked={p.tipStamp}
              onChange={(e) => set('tipStamp', e.currentTarget.checked)}
            />
            Use sampled tip contact
          </label>
        </section>

        <section>
          <h2>Trace mode — axis 3</h2>
          <div class="buttons modes">
            <button
              class={`chip${p.strokeMode === 'tip' ? ' on' : ''}`}
              onClick={() => set('strokeMode', 'tip')}
            >
              Tip stamp (study)
            </button>
            <button
              class={`chip${p.strokeMode === 'hybrid' ? ' on' : ''}`}
              onClick={() => set('strokeMode', 'hybrid')}
            >
              Hybrid sweep
            </button>
          </div>
          <Slider label="Hair pitch" value={p.hybPitch} min={1.2} max={5} step={0.1}
            display={`${d1(p.hybPitch)} px`} onChange={(v) => set('hybPitch', v)} />
          <Slider label="Sweep flow" value={p.hybFlow} min={0} max={2} step={0.05}
            display={d2(p.hybFlow)} onChange={(v) => set('hybFlow', v)} />
          <Slider label="Depletion" value={p.hybDepletion} min={0} max={1} step={0.01}
            display={d2(p.hybDepletion)} onChange={(v) => set('hybDepletion', v)} />
          <label class="row seed-row">
            <span class="row-label">Seed</span>
            <span class="row-value">{p.seed}</span>
            <input
              type="number"
              min={0}
              step={1}
              value={p.seed}
              onInput={(e) => {
                const v = parseInt(e.currentTarget.value, 10);
                if (Number.isFinite(v)) set('seed', Math.max(0, v));
              }}
            />
          </label>
          <p class="cap">
            {info
              ? `${info.mode === 'hybrid' ? 'hybrid' : 'tip'} · seed ${hex8(info.seed)}${info.clumps ? ` · ${info.clumps} clumps` : ''}`
              : 'the per-stroke seed appears after the first stroke'}
          </p>
        </section>

        <section>
          <h2>Surface — axis 1</h2>
          <div class="buttons modes">
            {Object.keys(SURFACE_PRESETS).map((name) => (
              <button
                class={`chip${p.surfacePreset === name ? ' on' : ''}`}
                onClick={() => applySurface(name)}
              >
                {name === '011' ? '011 timid' : name === 'study' ? 'Study' : 'Hybrid'}
              </button>
            ))}
          </div>
          <Slider label="Relief height" value={p.relief} min={0} max={8} step={0.05}
            display={`${d2(p.relief)} px`} onChange={(v) => set('relief', v)} />
          <Slider label="Shade lift" value={p.shadeLift} min={0} max={1.4} step={0.05}
            display={d2(p.shadeLift)} onChange={(v) => set('shadeLift', v)} />
          <Slider label="Cavity" value={p.cavity} min={0} max={1} step={0.01}
            display={d2(p.cavity)} onChange={(v) => set('cavity', v)} />
          <Slider label="Gloss" value={p.gloss} min={0} max={1.5} step={0.02}
            display={d2(p.gloss)} onChange={(v) => set('gloss', v)} />
          <Slider label="Light angle" value={angleDeg} min={0} max={360} step={1}
            display={`${angleDeg}°`} onChange={(v) => set('lightAz', (v * Math.PI) / 180)} />
        </section>

        <section>
          <h2>Paper &amp; relief</h2>
          <Slider label="Paper grain" value={p.paperDepth} min={0} max={3} step={0.05}
            display={d2(p.paperDepth)} onChange={(v) => set('paperDepth', v)} />
          <Slider label="Grain scale" value={p.paperScale} min={1} max={8} step={0.1}
            display={`${d1(p.paperScale)} px`} onChange={(v) => set('paperScale', v)} />
          <Slider label="Body grain — axis 2" value={p.bodyGrain} min={0} max={1} step={0.01}
            display={d2(p.bodyGrain)} onChange={(v) => set('bodyGrain', v)} />
        </section>

        <section>
          <h2>Measure — 011 gate</h2>
          <div class="buttons">
            <button onClick={runMeasure}>Measure ink band</button>
          </div>
          {m ? (
            m.error ? (
              <p class="cap">measure: {m.error}</p>
            ) : (
              <p class="cap">
                ink {m.bbox} (target ≈134 px) · acAlong {r3(m.acAlong)} (0.882) ·
                acAcross {r3(m.acAcross)} (−0.127) · paper {r3(m.paperFrac)}
              </p>
            )
          ) : (
            <p class="cap">
              paint a like-for-like stroke (≈134 px inked), then measure the
              composited ink band
            </p>
          )}
        </section>

        <section>
          <h2>Demo strokes</h2>
          <div class="buttons">
            <button onClick={() => startDemo(goldenFan, FAN_BRISTLES)}>Golden fan</button>
            <button onClick={() => startDemo(goldenArc, DRY_BRISTLES)}>Golden arc</button>
            <button onClick={() => startDemo(pinkSweep, MAGENTA_BRISTLES)}>Magenta sweep</button>
            <button
              onClick={() => {
                if (demoRef.current) {
                  demoRef.current.cancelled = true;
                  demoRef.current = null;
                }
                if (engineRef.current) engineRef.current.stampTip(1140, 520, { ...params.value }, -0.5);
              }}
            >
              Tip stamp
            </button>
            <button
              class="ghost"
              onClick={() => {
                if (demoRef.current) {
                  demoRef.current.cancelled = true;
                  demoRef.current = null;
                }
                if (engineRef.current) engineRef.current.reset();
              }}
            >
              Clear
            </button>
          </div>
        </section>

        <section class="tip">
          <h2>Sampled tip</h2>
          <div class="tip-frame">
            <img src={tipPreviewUrl} alt="Bristle tip alpha mask" />
          </div>
          <p class="cap">tips/0.png · 474 × 910 · natural-bristles pack</p>
        </section>

        <footer>Independent bristle study · spike 012</footer>
      </aside>
    </div>
  );
}
