// <clt-plot>: the distribution of the sample mean turning into a bell as n grows, for the statistics posts.
//
// For each of three populations (uniform, the lopsided mixture from <sample-means>, and a strongly skewed
// exponential), the exact distribution of the mean of n values is computed by repeated convolution on a grid, for
// n = 1, 2, 5 and 30. At n = 1 it is the population itself. The curve morphs from one n to the next, and the dashed
// curve is the normal distribution with the same mean and standard deviation, μ and σ/√n. Each curve is scaled to
// its own peak, so the shape stays readable as it narrows.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the lopsided one at n = 30.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const W = 480;
const H = 280;
const LEFT = 20;
const RIGHT = 460;
const BASE = 240;
const TOP = 30;

const X1 = 10;
const BINS = 200; // grid for the convolutions, bin width 0.05
const H_BIN = X1 / BINS;
const POINTS = 241; // display grid
const NS = [1, 2, 5, 30];

const MOVE = 1300;
const HOLD = 1300;
const STEP = MOVE + HOLD;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const sx = (x: number) => LEFT + (x / X1) * (RIGHT - LEFT);
const gauss = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI));

const POPULATIONS: { name: string; pdf: (x: number) => number }[] = [
  { name: 'flat population', pdf: (x) => (x >= 0.5 && x <= 9.5 ? 1 : 0) },
  { name: 'lopsided population', pdf: (x) => 0.7 * gauss(x, 3, 1) + 0.3 * gauss(x, 6.5, 1.2) },
  { name: 'skewed population', pdf: (x) => Math.exp(-x / 1.5) },
];

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function convolve(a: number[], b: number[]) {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    if (a[i] < 1e-14) continue;
    for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  }
  return out;
}

interface Frame { curve: number[]; normal: number[]; mu: number; n: number; pop: number }

/** Density of the mean of n values on the display grid, and the matching normal, each scaled to a peak of 1. */
function frames(): Frame[] {
  const xs = Array.from({ length: POINTS }, (_, i) => (i / (POINTS - 1)) * X1);
  const out: Frame[] = [];
  POPULATIONS.forEach(({ pdf }, pop) => {
    const p = Array.from({ length: BINS }, (_, i) => pdf((i + 0.5) * H_BIN));
    const total = p.reduce((a, b) => a + b, 0);
    for (let i = 0; i < BINS; i++) p[i] /= total;
    const mu = p.reduce((a, v, i) => a + v * (i + 0.5) * H_BIN, 0);
    const sigma = Math.sqrt(p.reduce((a, v, i) => a + v * ((i + 0.5) * H_BIN - mu) ** 2, 0));
    let sum = p;
    let n = 1;
    for (const target of NS) {
      while (n < target) {
        sum = convolve(sum, p);
        n++;
      }
      // Sum index k is the mean (k / n + 0.5) · H_BIN; interpolate onto the display grid.
      const curve = xs.map((x) => {
        const k = (x / H_BIN - 0.5) * n;
        const i = Math.floor(k);
        if (i < 0 || i + 1 >= sum.length) return 0;
        return ((sum[i] + (sum[i + 1] - sum[i]) * (k - i)) * n) / H_BIN; // probability per bin → density
      });
      const normal = xs.map((x) => gauss(x, mu, sigma / Math.sqrt(n)));
      const cmax = Math.max(...curve);
      const nmax = Math.max(...normal);
      const scale = Math.max(cmax, nmax);
      out.push({ curve: curve.map((v) => v / scale), normal: normal.map((v) => v / scale), mu, n, pop });
    }
  });
  return out;
}

class CltPlot extends HTMLElement {
  private frames: Frame[] = [];
  private area!: SVGPolygonElement;
  private normal!: SVGPolylineElement;
  private mean!: SVGLineElement;
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private elapsed = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.frames = frames();

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);
    for (let x = 0; x <= X1; x++) {
      svg.append(el('line', { x1: sx(x), y1: TOP - 15, x2: sx(x), y2: BASE, stroke: GRID }));
      const t = el('text', { x: sx(x), y: BASE + 18, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
      t.textContent = String(x);
      svg.append(t);
    }
    svg.append(el('line', { x1: LEFT, y1: BASE, x2: RIGHT, y2: BASE, stroke: INK }));
    this.area = el('polygon', { fill: BLUE, 'fill-opacity': 0.2, stroke: BLUE, 'stroke-width': 2 });
    this.normal = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
    this.mean = el('line', { y1: TOP - 15, y2: BASE, stroke: MUTED, 'stroke-dasharray': '2 3' });
    svg.append(this.area, this.mean, this.normal);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(NS.length * 2 - 1, NS.length * 2 - 1, 0);
      return;
    }
    this.draw(0, 0, 0);
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible && !this.frame) {
        this.started = performance.now() - this.elapsed;
        this.frame = requestAnimationFrame(this.tick);
      }
    }, { threshold: 0.4 }).observe(this);
  }

  private tick = (now: number) => {
    if (!this.visible) {
      this.frame = 0;
      return;
    }
    this.elapsed = now - this.started;
    // Hold each frame, then move to the next one; after the last, move back to the first.
    const count = this.frames.length;
    const t = this.elapsed % (STEP * count);
    const i = Math.floor(t / STEP);
    const local = t - i * STEP;
    const s = local < HOLD ? 0 : ease((local - HOLD) / MOVE);
    this.draw(i, (i + 1) % count, s);
    this.frame = requestAnimationFrame(this.tick);
  };

  private draw(a: number, b: number, s: number) {
    const fa = this.frames[a];
    const fb = this.frames[b];
    const y = (v: number) => (BASE - v * (BASE - TOP)).toFixed(1);
    const pts: string[] = [`${sx(0)},${BASE}`];
    const npts: string[] = [];
    for (let i = 0; i < POINTS; i++) {
      const x = sx((i / (POINTS - 1)) * X1).toFixed(1);
      pts.push(`${x},${y(fa.curve[i] + (fb.curve[i] - fa.curve[i]) * s)}`);
      npts.push(`${x},${y(fa.normal[i] + (fb.normal[i] - fa.normal[i]) * s)}`);
    }
    pts.push(`${sx(X1)},${BASE}`);
    this.area.setAttribute('points', pts.join(' '));
    this.normal.setAttribute('points', npts.join(' '));
    // The dashed normal is left out at n = 1, where the curve is just the population.
    const shown = s < 0.5 ? fa : fb;
    const op = fa.n === 1 && fb.n === 1 ? 0 : fa.n === 1 ? s : fb.n === 1 ? 1 - s : 1;
    this.normal.setAttribute('stroke-opacity', op.toFixed(2));
    const mx = sx(fa.mu + (fb.mu - fa.mu) * s).toFixed(1);
    this.mean.setAttribute('x1', mx);
    this.mean.setAttribute('x2', mx);
    this.readout.textContent = `${POPULATIONS[shown.pop].name}      n = ${String(shown.n).padStart(2, ' ')}`;
  }
}

customElements.define('clt-plot', CltPlot);
