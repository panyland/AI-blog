// <dist-plot>: a probability distribution with its parameters animated, for the statistics posts.
//
// The parameters move through a few values, and the shape, the mean (dashed line) and the range within one
// standard deviation of the mean (shaded) follow along. A live readout shows the parameters, mean and variance.
//
// Attributes:
//   kind="normal"   bernoulli | binomial | poisson | uniform | normal
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the first stop.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const RED = '#c2475a';
const YELLOW = '#f4c430';
const W = 480;
const H = 300;
const PAD = 22; // room for the x tick labels

const MOVE = 1400;
const HOLD = 900;
const STEP = MOVE + HOLD;

type Params = number[];
interface Kind {
  view: [number, number, number, number]; // x0, x1, y0, y1
  ticks: number; // label every n-th integer on the x axis
  stops: Params[]; // parameter values to move between; the last should equal the first
  names: string[]; // readout names of the parameters
  digits: number[]; // decimals for each parameter in the readout
  mean: (p: Params) => number;
  variance: (p: Params) => number;
  pmf?: (k: number, p: Params) => number; // discrete
  pdf?: (x: number, p: Params) => number; // continuous
  barWidth?: number;
  shadeLabel?: string;
}

function poisson(k: number, lambda: number) {
  let v = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) v *= lambda / i;
  return v;
}

function binomial(k: number, n: number, p: number) {
  if (k > n) return 0;
  let c = 1;
  for (let i = 1; i <= k; i++) c *= (n - k + i) / i;
  return c * p ** k * (1 - p) ** (n - k);
}

const KINDS: Record<string, Kind> = {
  bernoulli: {
    view: [-0.8, 1.8, 0, 1.05], ticks: 1, stops: [[0.5], [0.2], [0.9], [0.5]], names: ['p'], digits: [2],
    mean: ([p]) => p, variance: ([p]) => p * (1 - p),
    pmf: (k, [p]) => (k === 1 ? p : k === 0 ? 1 - p : 0), barWidth: 0.5,
  },
  binomial: {
    view: [-0.8, 10.8, 0, 0.36], ticks: 1, stops: [[10, 0.5], [10, 0.2], [10, 0.8], [10, 0.5]],
    names: ['n', 'p'], digits: [0, 2],
    mean: ([n, p]) => n * p, variance: ([n, p]) => n * p * (1 - p),
    pmf: (k, [n, p]) => binomial(k, n, p),
  },
  poisson: {
    view: [-0.8, 20.8, 0, 0.4], ticks: 5, stops: [[1], [4], [10], [1]], names: ['λ'], digits: [1],
    mean: ([l]) => l, variance: ([l]) => l,
    pmf: (k, [l]) => poisson(k, l),
  },
  uniform: {
    view: [-1, 4, 0, 1.3], ticks: 1, stops: [[0, 1], [1.5, 2.5], [0, 3], [0, 1]], names: ['a', 'b'], digits: [1, 1],
    mean: ([a, b]) => (a + b) / 2, variance: ([a, b]) => (b - a) ** 2 / 12,
    pdf: (x, [a, b]) => (x >= a && x <= b ? 1 / (b - a) : 0),
  },
  normal: {
    view: [-6, 6, 0, 0.75], ticks: 1, stops: [[0, 1], [2, 1], [-1.5, 1], [0, 1], [0, 2], [0, 0.6], [0, 1]],
    names: ['μ', 'σ'], digits: [1, 1],
    mean: ([m]) => m, variance: ([, s]) => s * s,
    pdf: (x, [m, s]) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI)),
    shadeLabel: '68 %',
  },
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const fmt = (v: number, digits: number) => (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits).replace('-', '−');
// Pad with figure spaces (digit-wide under tabular-nums), so the text keeps one width.
const pad = (text: string, width: number) => text.padStart(width, '\u2007');

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

class DistPlot extends HTMLElement {
  private kind!: Kind;
  private widths: number[] = [];
  private elapsed = 0;
  private layer!: SVGGElement;
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.kind = KINDS[this.getAttribute('kind') ?? 'normal'] ?? KINDS.normal;
    // Widest text each parameter takes anywhere between its stops (a minus sign counts as one character).
    this.widths = this.kind.names.map((_, j) => {
      const vals = this.kind.stops.map((p) => p[j]);
      return Math.max(...[Math.min(...vals), Math.max(...vals)].map((v) => fmt(v, this.kind.digits[j]).length));
    });

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);
    this.layer = el('g');
    svg.append(this.layer);
    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    this.draw(this.kind.stops[0]);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
    const stops = this.kind.stops;
    const t = (now - this.started) % (STEP * (stops.length - 1));
    const i = Math.floor(t / STEP);
    const s = ease(Math.min(1, (t - i * STEP) / MOVE));
    this.draw(stops[i].map((v, j) => v + (stops[i + 1][j] - v) * s));
    this.frame = requestAnimationFrame(this.tick);
  };

  private px(x: number, y: number): [number, number] {
    const [x0, x1, y0, y1] = this.kind.view;
    return [((x - x0) / (x1 - x0)) * W, ((y1 - y) / (y1 - y0)) * (H - PAD)];
  }

  /** The density as a polyline from `from` to `to`, optionally closed down to the axis. */
  private curve(from: number, to: number, p: Params, closed: boolean) {
    const f = this.kind.pdf!;
    const xs: number[] = [];
    for (let i = 0; i <= 300; i++) xs.push(from + ((to - from) * i) / 300);
    if (this.kind === KINDS.uniform) {
      // Add the exact corners, so the edges of the flat density stay vertical.
      const [a, b] = p;
      for (const c of [a, b]) if (c > from && c < to) xs.push(c - 1e-9, c + 1e-9);
      xs.sort((u, v) => u - v);
    }
    let d = xs.map((x, i) => {
      const [qx, qy] = this.px(x, f(x, p));
      return `${i ? 'L' : 'M'}${qx.toFixed(1)},${qy.toFixed(1)}`;
    }).join('');
    if (closed) {
      const [bx, by] = this.px(to, 0);
      const [ax] = this.px(from, 0);
      d += `L${bx.toFixed(1)},${by.toFixed(1)}L${ax.toFixed(1)},${by.toFixed(1)}Z`;
    }
    return d;
  }

  private draw(p: Params) {
    const k = this.kind;
    const [x0, x1] = k.view;
    const [, base] = this.px(0, 0);
    const mean = k.mean(p);
    const sd = Math.sqrt(k.variance(p));
    this.layer.replaceChildren();

    for (let i = Math.ceil(x0); i <= Math.floor(x1); i++) {
      if (i % k.ticks !== 0) continue;
      const [gx] = this.px(i, 0);
      this.layer.append(el('line', { x1: gx, y1: 0, x2: gx, y2: base, stroke: GRID }));
      const label = el('text', { x: gx, y: base + 16, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
      label.textContent = String(i).replace('-', '−');
      this.layer.append(label);
    }

    const [lo] = this.px(mean - sd, 0);
    const [hi] = this.px(mean + sd, 0);
    const [mx] = this.px(mean, 0);
    if (k.pmf) {
      // Discrete: shade the band behind the bars, then draw one bar per value.
      this.layer.append(el('rect', { x: lo, y: 0, width: Math.max(0, hi - lo), height: base, fill: YELLOW, 'fill-opacity': 0.35 }));
      const w = k.barWidth ?? 0.65;
      for (let v = Math.max(0, Math.ceil(x0)); v <= Math.floor(x1); v++) {
        const prob = k.pmf(v, p);
        const [ax, ay] = this.px(v - w / 2, prob);
        const [bx] = this.px(v + w / 2, 0);
        this.layer.append(el('rect', { x: ax, y: ay, width: bx - ax, height: Math.max(0, base - ay), fill: BLUE }));
      }
      this.layer.append(el('line', { x1: mx, y1: 0, x2: mx, y2: base, stroke: RED, 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
    } else {
      // Continuous: shade the area under the density within one standard deviation, then the curve.
      this.layer.append(el('path', { d: this.curve(mean - sd, mean + sd, p, true), fill: YELLOW, 'fill-opacity': 0.55 }));
      if (k.shadeLabel) {
        const [tx, ty] = this.px(mean, k.pdf!(mean, p) * 0.3);
        const text = el('text', { x: tx, y: ty, fill: INK, 'font-size': 13, 'text-anchor': 'middle' });
        text.textContent = k.shadeLabel;
        this.layer.append(text);
      }
      this.layer.append(el('path', { d: this.curve(x0, x1, p, false), stroke: BLUE, 'stroke-width': 3, fill: 'none' }));
      const [, my] = this.px(mean, k.pdf!(mean, p));
      this.layer.append(el('line', { x1: mx, y1: my, x2: mx, y2: base, stroke: RED, 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
    }
    this.layer.append(el('line', { x1: 0, y1: base, x2: W, y2: base, stroke: INK }));

    const params = k.names.map((name, j) => `${name} = ${pad(fmt(p[j], k.digits[j]), this.widths[j])}`).join('   ');
    this.readout.textContent = `${params}      mean = ${pad(fmt(mean, 2), 5)}   variance = ${pad(fmt(sd * sd, 2), 5)}`;
  }
}

customElements.define('dist-plot', DistPlot);
