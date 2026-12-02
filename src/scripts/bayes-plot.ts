// <bayes-plot>: a prior turning into a posterior as data arrives, for the statistics posts.
//
// Labels from a new annotator are checked one at a time; each is wrong with probability 0.12 (the true error rate,
// dotted line). Three rows share one axis of error rates q from 0 to 0.4: the prior (fixed), the likelihood
// q^k (1 − q)^(n − k), and the posterior, prior × likelihood. Each curve is scaled to its own peak. The run is shown
// twice, first with an informed prior (as if 2 errors had been seen in 32 earlier labels), then with a flat prior,
// on the same labels. The first labels go slowly, then they speed up.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end of the first run.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const YELLOW = '#d4a017';
const RED = '#c2475a';
const OK = '#b7bec7';
const W = 480;
const LEFT = 20;
const RIGHT = 460;
const Q1 = 0.4;
const STRIP = 30;
const ROW_TOP = 62; // top of the first row
const ROW_H = 92;
const ROW_GAP = 16;
const H = ROW_TOP + 3 * ROW_H + 2 * ROW_GAP + 34;
const RECENT = 40;
const POINTS = 300;

const Q_TRUE = 0.12;
const N = 200;
const SLOW = 1600;
const DECAY = 0.82;
const FAST = 70;
const END = 3500;

// Priors as Beta(a, b): density ∝ q^(a − 1) (1 − q)^(b − 1).
const PRIORS = [
  { name: 'informed prior', a: 2, b: 30 },
  { name: 'flat prior', a: 1, b: 1 },
];

const sx = (q: number) => LEFT + (q / Q1) * (RIGHT - LEFT);
const xlogy = (x: number, y: number) => (x === 0 ? 0 : x * Math.log(y));

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** Curve q^x (1 − q)^y over the display grid, scaled to a peak of 1. */
function curve(x: number, y: number): number[] {
  const logs = Array.from({ length: POINTS + 1 }, (_, i) => {
    const q = Math.min(Math.max((i / POINTS) * Q1, 1e-9), 1 - 1e-9);
    return xlogy(x, q) + xlogy(y, 1 - q);
  });
  const top = Math.max(...logs);
  return logs.map((v) => Math.exp(v - top));
}

class BayesPlot extends HTMLElement {
  private draws: boolean[] = [];
  private starts: number[] = [];
  private run = 0;
  private areas: SVGPolygonElement[] = [];
  private recent: SVGRectElement[] = [];
  private priorName!: SVGTextElement;
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private elapsed = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    let seed = 12;
    const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) + 0.5) / 4294967296;
    this.draws = Array.from({ length: N }, () => rand() < Q_TRUE);
    let t = 0;
    for (let k = 0; k < N; k++) {
      this.starts.push(t);
      t += Math.max(FAST, SLOW * DECAY ** k);
    }
    this.run = t + END;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);

    const bottom = ROW_TOP + 3 * ROW_H + 2 * ROW_GAP;
    for (let i = 0; i <= 4; i++) {
      const x = sx(i / 10);
      svg.append(el('line', { x1: x, y1: ROW_TOP - 4, x2: x, y2: bottom, stroke: GRID }));
      const tl = el('text', { x, y: bottom + 18, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
      tl.textContent = (i / 10).toFixed(1);
      svg.append(tl);
    }
    svg.append(el('line', { x1: sx(Q_TRUE), y1: ROW_TOP - 4, x2: sx(Q_TRUE), y2: bottom, stroke: MUTED, 'stroke-dasharray': '2 3' }));

    const size = (RIGHT - LEFT) / RECENT;
    for (let i = 0; i < RECENT; i++) {
      const r = el('rect', { x: (LEFT + i * size + 1).toFixed(2), y: STRIP - size / 2, width: (size - 2).toFixed(2), height: (size - 2).toFixed(2), rx: 2 });
      this.recent.push(r);
      svg.append(r);
    }
    const sl = el('text', { x: LEFT, y: STRIP - size / 2 - 6, fill: MUTED, 'font-size': 12 });
    sl.textContent = 'latest labels checked: wrong (red) or correct (grey)';
    svg.append(sl);

    const colors = [YELLOW, INK, RED];
    const names = ['prior', 'likelihood', 'posterior = prior × likelihood'];
    for (let r = 0; r < 3; r++) {
      const base = ROW_TOP + (r + 1) * ROW_H + r * ROW_GAP;
      svg.append(el('line', { x1: LEFT, y1: base, x2: RIGHT, y2: base, stroke: INK }));
      const area = el('polygon', { fill: colors[r], 'fill-opacity': 0.18, stroke: colors[r], 'stroke-width': 2 });
      this.areas.push(area);
      svg.append(area);
      const tl = el('text', { x: RIGHT, y: base - ROW_H + 14, fill: MUTED, 'font-size': 12.5, 'text-anchor': 'end' });
      tl.textContent = names[r];
      svg.append(tl);
      if (r === 0) this.priorName = tl;
    }

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(0, N);
      return;
    }
    this.draw(0, 0);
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
    const t = this.elapsed % (this.run * PRIORS.length);
    const which = Math.floor(t / this.run);
    const local = t - which * this.run;
    let n = 0;
    while (n < N && this.starts[n] <= local) n++;
    this.draw(which, n);
    this.frame = requestAnimationFrame(this.tick);
  };

  /** The state after the first n labels, with prior number `which`. */
  private draw(which: number, n: number) {
    const { name, a, b } = PRIORS[which];
    let k = 0;
    for (let i = 0; i < n; i++) if (this.draws[i]) k++;

    this.recent.forEach((r, i) => {
      const j = n - RECENT + i;
      r.setAttribute('visibility', j >= 0 ? 'visible' : 'hidden');
      if (j >= 0) r.setAttribute('fill', this.draws[j] ? RED : OK);
    });

    const curves = [curve(a - 1, b - 1), curve(k, n - k), curve(a - 1 + k, b - 1 + n - k)];
    curves.forEach((c, r) => {
      const base = ROW_TOP + (r + 1) * ROW_H + r * ROW_GAP;
      const pts: string[] = [`${sx(0)},${base}`];
      c.forEach((v, i) => pts.push(`${sx((i / POINTS) * Q1).toFixed(1)},${(base - v * (ROW_H - 22)).toFixed(1)}`));
      pts.push(`${sx(Q1)},${base}`);
      this.areas[r].setAttribute('points', pts.join(' '));
    });
    this.priorName.textContent = name;

    const mean = (a + k) / (a + b + n);
    this.readout.textContent = `${name}   labels: ${String(n).padStart(3, ' ')}   errors: ${String(k).padStart(2, ' ')}   posterior mean: ${mean.toFixed(3)}`;
  }
}

customElements.define('bayes-plot', BayesPlot);
