// <diffusion-plot>: the two halves of a diffusion model on a made-up 2D dataset, for the diffusion models post.
//
// The data is 240 points along two arcs (faint grey bands show where the data lies). First the forward process:
// each point is shrunk towards the origin and mixed with its own fixed noise, x_t = a_t x_0 + b_t eps, until the
// cloud is a round standard normal blob. Then generation: 240 fresh noise points are denoised one step at a time
// and settle on the two arcs. Nothing is trained: the denoiser is the exact best one for this data, computed in
// figures/_export.py of that post (data in ./diffusion-data.ts). A readout gives the step, the signal and the noise.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the finished generation.

import { el, MUTED, animateWhileVisible } from './bowl3d.ts';
import { DIFFUSION } from './diffusion-data.ts';

const W = 640;
const H = 410;
const PAD = 16;
const X0 = -3;
const X1 = 3;
const Y0 = -1.95;
const Y1 = 1.95;
const PW = W - 2 * PAD;
const PH = ((Y1 - Y0) / (X1 - X0)) * PW;
const px = (x: number) => PAD + ((x - X0) / (X1 - X0)) * PW;
const py = (y: number) => PAD + ((Y1 - y) / (Y1 - Y0)) * PH;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const BAND = '#d9dde3';

const N = DIFFUSION.x0.length / 2;
const F = DIFFUSION.steps.length; // frames, from step T down to 0
const T = DIFFUSION.steps[0];

// timeline in ms
const HOLD_DATA = 1800;
const FORWARD = 5200;
const HOLD_NOISE = 1500;
const REVERSE = 6500;
const HOLD_END = 2800;
const PERIOD = HOLD_DATA + FORWARD + HOLD_NOISE + REVERSE + HOLD_END;

const ease = (u: number) => u * u * (3 - 2 * u);

/** Fractional frame index for forward progress p in [0, 1] (step 0 -> step T). */
function forwardFrame(p: number) {
  return (1 - p) * (F - 1);
}

function lerpAt(arr: number[], f: number) {
  const i = Math.min(F - 2, Math.floor(f));
  const u = f - i;
  return arr[i] * (1 - u) + arr[i + 1] * u;
}

class DiffusionPlot extends HTMLElement {
  private dots: SVGCircleElement[] = [];
  private readout!: HTMLDivElement;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });

    svg.append(el('rect', { x: PAD, y: PAD, width: PW, height: PH, fill: 'none', stroke: '#c9ced6' }));
    svg.append(el('line', { x1: px(X0), y1: py(0), x2: px(X1), y2: py(0), stroke: '#e3e8df' }));
    svg.append(el('line', { x1: px(0), y1: py(Y0), x2: px(0), y2: py(Y1), stroke: '#e3e8df' }));
    // where the data lies: two faint bands through the cloud centres
    const c = DIFFUSION.centres;
    const half = c.length / 4;
    for (const start of [0, half]) {
      const pts: string[] = [];
      for (let k = start; k < start + half; k++) pts.push(`${px(c[2 * k] / 100).toFixed(1)},${py(c[2 * k + 1] / 100).toFixed(1)}`);
      svg.append(el('polyline', { points: pts.join(' '), fill: 'none', stroke: BAND, 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    }
    for (const t of [-3, -2, -1, 1, 2, 3]) {
      const s = el('text', { x: px(t), y: py(0) + 14, fill: MUTED, 'font-size': 11, 'text-anchor': 'middle' });
      s.textContent = String(t).replace('-', '−');
      svg.append(s);
    }
    for (let k = 0; k < N; k++) {
      const d = el('circle', { r: 3, fill: BLUE, 'fill-opacity': 0.8 });
      svg.append(d);
      this.dots.push(d);
    }
    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.drawGen(F - 1);
      this.readout.textContent = `Generated: ${N} new points, each started as pure noise and was denoised over ${T} steps.`;
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % PERIOD));
  }

  private place(xs: (k: number) => number, ys: (k: number) => number, color: string) {
    for (let k = 0; k < N; k++) {
      const d = this.dots[k];
      d.setAttribute('cx', px(xs(k)).toFixed(1));
      d.setAttribute('cy', py(ys(k)).toFixed(1));
      d.setAttribute('fill', color);
    }
  }

  private drawForward(f: number) {
    const a = lerpAt(DIFFUSION.a, f);
    const b = lerpAt(DIFFUSION.b, f);
    const x0 = DIFFUSION.x0;
    const e = DIFFUSION.eps;
    this.place((k) => (a * x0[2 * k] + b * e[2 * k]) / 100, (k) => (a * x0[2 * k + 1] + b * e[2 * k + 1]) / 100, BLUE);
    return { a, b };
  }

  private drawGen(f: number) {
    const i = Math.min(F - 2, Math.floor(f));
    const u = f - i;
    const g0 = DIFFUSION.gen[i];
    const g1 = DIFFUSION.gen[i + 1];
    this.place(
      (k) => (g0[2 * k] * (1 - u) + g1[2 * k] * u) / 100,
      (k) => (g0[2 * k + 1] * (1 - u) + g1[2 * k + 1] * u) / 100,
      ORANGE,
    );
    return { a: lerpAt(DIFFUSION.a, f), b: lerpAt(DIFFUSION.b, f), step: Math.round(lerpAt(DIFFUSION.steps, f)) };
  }

  private draw(t: number) {
    if (t < HOLD_DATA) {
      this.drawForward(F - 1);
      this.readout.textContent = `The data: ${N} points along two arcs.`;
      return;
    }
    t -= HOLD_DATA;
    if (t < FORWARD) {
      const f = forwardFrame(ease(t / FORWARD));
      const { a, b } = this.drawForward(f);
      const step = Math.round(lerpAt(DIFFUSION.steps, f));
      this.readout.textContent = `Adding noise: step ${step} of ${T}, signal ${a.toFixed(2)}, noise ${b.toFixed(2)}`;
      return;
    }
    t -= FORWARD;
    if (t < HOLD_NOISE) {
      this.drawForward(0);
      this.readout.textContent = `Step ${T}: nothing of the data is left, only a round cloud of noise.`;
      return;
    }
    t -= HOLD_NOISE;
    if (t < REVERSE) {
      const f = ease(t / REVERSE) * (F - 1);
      const { a, b, step } = this.drawGen(f);
      this.readout.textContent = `Removing noise from fresh noise points: step ${step} of ${T}, signal ${a.toFixed(2)}, noise ${b.toFixed(2)}`;
      return;
    }
    this.drawGen(F - 1);
    this.readout.textContent = `Generated: ${N} new points, each started as pure noise and was denoised over ${T} steps.`;
  }
}

customElements.define('diffusion-plot', DiffusionPlot);
