// <entropy-plot>: a guessed distribution q moving towards and away from the true distribution p, for the statistics
// posts, with entropy, cross-entropy and KL divergence shown as one bar of bits.
//
// Four image sources have true probabilities p = (1/2, 1/4, 1/8, 1/8), drawn as grey outlined bars. The guess q is
// drawn as blue bars and moves through a few stops: uniform, closer, exactly p, too confident, reversed, uniform. The
// bar below has length H(p, q), the cross-entropy: its blue part is the entropy H(p), and the red part is the KL
// divergence, the extra bits paid for guessing q instead of p.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the uniform guess.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const RED = '#c2475a';
const W = 480;
const H = 330;
const LEFT = 30;
const RIGHT = 460;
const BASE = 200;
const TOP = 30;
const GAUGE_Y = 262;
const GAUGE_H = 20;
const BITS = 3.5; // gauge range

const NAMES = ['phone', 'AI', 'scanner', 'screenshot'];
const P = [0.5, 0.25, 0.125, 0.125];
const STOPS = [
  [0.25, 0.25, 0.25, 0.25],
  [0.4, 0.3, 0.15, 0.15],
  P,
  [0.85, 0.05, 0.05, 0.05],
  [0.1, 0.15, 0.3, 0.45],
  [0.25, 0.25, 0.25, 0.25],
];
const MOVE = 1500;
const HOLD = 1500;
const STEP = MOVE + HOLD;
const LOOP = STEP * (STOPS.length - 1);

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const gx = (bits: number) => LEFT + (bits / BITS) * (RIGHT - LEFT);
const entropy = (p: number[]) => -p.reduce((a, x) => a + (x > 0 ? x * Math.log2(x) : 0), 0);
const cross = (p: number[], q: number[]) => -p.reduce((a, x, i) => a + (x > 0 ? x * Math.log2(q[i]) : 0), 0);

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

class EntropyPlot extends HTMLElement {
  private qBars: SVGRectElement[] = [];
  private klBar!: SVGRectElement;
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private elapsed = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);

    const by = (v: number) => BASE - v * (BASE - TOP);
    for (const v of [0.25, 0.5, 0.75, 1]) {
      svg.append(el('line', { x1: LEFT, y1: by(v), x2: RIGHT, y2: by(v), stroke: GRID }));
      const t = el('text', { x: LEFT - 6, y: by(v) + 4, fill: MUTED, 'font-size': 11, 'text-anchor': 'end' });
      t.textContent = v.toFixed(2);
      svg.append(t);
    }
    svg.append(el('line', { x1: LEFT, y1: BASE, x2: RIGHT, y2: BASE, stroke: INK }));
    const slot = (RIGHT - LEFT) / P.length;
    P.forEach((p, i) => {
      const cx = LEFT + slot * (i + 0.5);
      const q = el('rect', { x: cx - 26, width: 52, fill: BLUE, 'fill-opacity': 0.75 });
      this.qBars.push(q);
      svg.append(q);
      svg.append(el('rect', { x: cx - 30, y: by(p), width: 60, height: BASE - by(p), fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
      const t = el('text', { x: cx, y: BASE + 17, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
      t.textContent = NAMES[i];
      svg.append(t);
    });
    const legend = el('text', { x: RIGHT, y: TOP - 12, fill: MUTED, 'font-size': 12, 'text-anchor': 'end' });
    legend.textContent = 'true p: dashed outline   guess q: blue';
    svg.append(legend);

    // Gauge: entropy (fixed, blue) plus KL (red) = cross-entropy.
    const h = entropy(P);
    svg.append(el('rect', { x: gx(0), y: GAUGE_Y, width: gx(h) - gx(0), height: GAUGE_H, fill: BLUE, 'fill-opacity': 0.75 }));
    this.klBar = el('rect', { x: gx(h), y: GAUGE_Y, height: GAUGE_H, fill: RED, 'fill-opacity': 0.8 });
    svg.append(this.klBar);
    for (let b = 0; b <= 3; b++) {
      svg.append(el('line', { x1: gx(b), y1: GAUGE_Y + GAUGE_H, x2: gx(b), y2: GAUGE_Y + GAUGE_H + 4, stroke: MUTED }));
      const t = el('text', { x: gx(b), y: GAUGE_Y + GAUGE_H + 17, fill: MUTED, 'font-size': 11, 'text-anchor': 'middle' });
      t.textContent = `${b}`;
      svg.append(t);
    }
    const gl = el('text', { x: LEFT, y: GAUGE_Y - 7, fill: MUTED, 'font-size': 12 });
    gl.textContent = 'bits per image: entropy (blue) + KL divergence (red) = cross-entropy';
    svg.append(gl);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(STOPS[0]);
      return;
    }
    this.draw(STOPS[0]);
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
    const t = this.elapsed % LOOP;
    const i = Math.floor(t / STEP);
    const local = t - i * STEP;
    const s = local < HOLD ? 0 : ease((local - HOLD) / MOVE);
    this.draw(STOPS[i].map((v, j) => v + (STOPS[i + 1][j] - v) * s));
    this.frame = requestAnimationFrame(this.tick);
  };

  private draw(q: number[]) {
    const by = (v: number) => BASE - v * (BASE - TOP);
    q.forEach((v, i) => {
      this.qBars[i].setAttribute('y', by(v).toFixed(2));
      this.qBars[i].setAttribute('height', (BASE - by(v)).toFixed(2));
    });
    const h = entropy(P);
    const ce = cross(P, q);
    const kl = Math.max(0, ce - h);
    this.klBar.setAttribute('width', Math.max(0, gx(Math.min(ce, BITS)) - gx(h)).toFixed(2));
    this.readout.textContent = `entropy ${h.toFixed(2)}   cross-entropy ${ce.toFixed(2)}   KL divergence ${kl.toFixed(2)}   (bits)`;
  }
}

customElements.define('entropy-plot', EntropyPlot);
