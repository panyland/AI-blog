// <sample-means>: samples drawn from a population, their means stacking up, for the statistics posts.
//
// Each sample of n values falls from the population curve onto a strip, its mean is marked, and the mean drops onto
// a stack below. There is one stack per sample size, filled one after the other. The first few samples go slowly,
// then they speed up. The dashed vertical line is the population mean.
//
// Attributes:
//   label="..."          accessible description (role="img")
//   population="..."     lopsided (default: 0.7 · N(3, 1) + 0.3 · N(6.5, 1.2)) | skewed (exponential, mean 1.5)
//   sizes="4,16"         sample size of each stack
//   means="80"           sample means per stack
//   bars                 draw each stack as a histogram instead of stacked dots, for many means
//   normal               draw the normal curve the central limit theorem predicts over each stack (with bars)
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the full stacks.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const RED = '#c2475a';
const W = 480;

const X0 = 0;
const X1 = 10;
const LO = X0 + 0.1; // values are kept inside [LO, HI]
const HI = X1 - 0.1;
const LEFT = 20;
const RIGHT = 460;
const DOT = 6.4; // vertical spacing of stacked dots
const BAR_MAX = 125; // height of the tallest bar or normal curve, in px

const CURVE_BASE = 95; // baseline of the population curve
const CURVE_TOP = 25;
const STRIP = 128; // y of the sample strip
const FIRST_BASE = 285; // baseline of the first stack
const STACK_GAP = 150;

// Timing: sample k takes max(fast, SLOW · DECAY^k) ms; a pause between the stacks and at the end.
const SLOW = 2600;
const DECAY = 0.62;
const GAP = 1200;
const END = 3500;

const gauss = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI));
const MIX = [{ w: 0.7, m: 3, s: 1 }, { w: 0.3, m: 6.5, s: 1.2 }];
const SCALE = 1.5;

type Rand = () => number;
const POPULATIONS: Record<string, { pdf: (x: number) => number; draw: (rand: Rand, normal: Rand) => number }> = {
  lopsided: {
    pdf: (x) => MIX.reduce((a, c) => a + c.w * gauss(x, c.m, c.s), 0),
    draw: (rand, normal) => {
      const c = rand() < MIX[0].w ? MIX[0] : MIX[1];
      return c.m + c.s * normal();
    },
  },
  skewed: {
    pdf: (x) => (x >= 0 ? Math.exp(-x / SCALE) / SCALE : 0),
    draw: (rand) => -SCALE * Math.log(rand()),
  },
};

const sx = (x: number) => LEFT + ((x - X0) / (X1 - X0)) * (RIGHT - LEFT);

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

interface Event { stack: number; k: number; start: number; dur: number }

class SampleMeans extends HTMLElement {
  private sizes: number[] = [];
  private count = 0;
  private bars = false;
  private bin = 0.15;
  private bases: number[] = [];
  private samples: number[][][] = [];
  private means: number[][] = [];
  private bins: number[][] = []; // bin index of each mean
  private heights: number[][] = []; // how many earlier means landed in the same bin
  private barScale = 1; // px per mean in a bar
  private events: Event[] = [];
  private loop = 0;
  private stackDots: SVGCircleElement[][] = [];
  private barRects: Map<number, SVGRectElement>[] = [];
  private sampleDots: SVGCircleElement[] = [];
  private meanTick!: SVGLineElement;
  private flyer!: SVGCircleElement;
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private elapsed = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const pop = POPULATIONS[this.getAttribute('population') ?? 'lopsided'] ?? POPULATIONS.lopsided;
    this.sizes = (this.getAttribute('sizes') ?? '4,16').split(',').map(Number);
    this.count = Number(this.getAttribute('means') ?? 80);
    this.bars = this.hasAttribute('bars');
    this.bin = this.bars ? 0.1 : 0.15;
    this.bases = this.sizes.map((_, i) => FIRST_BASE + i * STACK_GAP);
    const lastBase = this.bases[this.bases.length - 1];
    const H = lastBase + 35;

    // The population's mean and standard deviation, on a fine grid over the kept range.
    const grid = Array.from({ length: 2000 }, (_, i) => LO + ((i + 0.5) / 2000) * (HI - LO));
    const weights = grid.map(pop.pdf);
    const total = weights.reduce((a, b) => a + b, 0);
    const mu = grid.reduce((a, x, i) => a + x * weights[i], 0) / total;
    const sigma = Math.sqrt(grid.reduce((a, x, i) => a + (x - mu) ** 2 * weights[i], 0) / total);

    // The same samples on every load.
    let seed = 2024;
    const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) + 0.5) / 4294967296;
    const normal = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
    const draw = () => {
      for (;;) {
        const x = pop.draw(rand, normal);
        if (x > LO && x < HI) return x;
      }
    };
    this.samples = this.sizes.map((n) => Array.from({ length: this.count }, () => Array.from({ length: n }, draw)));
    this.means = this.samples.map((st) => st.map((s) => s.reduce((a, b) => a + b, 0) / s.length));
    this.bins = this.means.map((ms) => ms.map((m) => Math.floor(m / this.bin)));
    this.heights = this.bins.map((bs) => {
      const counts = new Map<number, number>();
      return bs.map((b) => {
        const h = counts.get(b) ?? 0;
        counts.set(b, h + 1);
        return h;
      });
    });

    // One scale for all stacks: the tallest final bar or normal peak is BAR_MAX px high.
    if (this.bars) {
      let top = 0;
      this.bins.forEach((bs, s) => {
        const counts = new Map<number, number>();
        for (const b of bs) counts.set(b, (counts.get(b) ?? 0) + 1);
        top = Math.max(top, ...counts.values());
        if (this.hasAttribute('normal')) top = Math.max(top, this.count * this.bin * gauss(mu, mu, sigma / Math.sqrt(this.sizes[s])));
      });
      this.barScale = BAR_MAX / top;
    }

    const fast = this.bars ? 25 : 110;
    let t = 0;
    this.sizes.forEach((_, stack) => {
      for (let k = 0; k < this.count; k++) {
        const dur = Math.max(fast, SLOW * DECAY ** k);
        this.events.push({ stack, k, start: t, dur });
        t += dur;
      }
      t += stack === this.sizes.length - 1 ? END : GAP;
    });
    this.loop = t;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);

    for (let x = X0; x <= X1; x++) {
      svg.append(el('line', { x1: sx(x), y1: 10, x2: sx(x), y2: lastBase, stroke: GRID }));
      const tl = el('text', { x: sx(x), y: lastBase + 18, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
      tl.textContent = String(x);
      svg.append(tl);
    }

    // Population curve.
    const peak = Math.max(...Array.from({ length: 201 }, (_, i) => pop.pdf(X0 + (i / 200) * (X1 - X0))));
    const pts: string[] = [`${sx(X0)},${CURVE_BASE}`];
    for (let i = 0; i <= 200; i++) {
      const x = X0 + (i / 200) * (X1 - X0);
      pts.push(`${sx(x).toFixed(1)},${(CURVE_BASE - (pop.pdf(x) / peak) * (CURVE_BASE - CURVE_TOP)).toFixed(1)}`);
    }
    pts.push(`${sx(X1)},${CURVE_BASE}`);
    svg.append(el('polygon', { points: pts.join(' '), fill: BLUE, 'fill-opacity': 0.15, stroke: BLUE, 'stroke-width': 1.5 }));

    const label = (text: string, y: number) => {
      const node = el('text', { x: RIGHT, y, fill: MUTED, 'font-size': 12.5, 'text-anchor': 'end' });
      node.textContent = text;
      svg.append(node);
    };
    label('population', CURVE_TOP + 4);
    label('one sample', STRIP - 10);
    this.sizes.forEach((n, s) => {
      svg.append(el('line', { x1: LEFT, y1: this.bases[s], x2: RIGHT, y2: this.bases[s], stroke: INK }));
      label(`means of samples of ${n}`, this.bases[s] - 120);
    });
    svg.append(el('line', { x1: LEFT, y1: CURVE_BASE, x2: RIGHT, y2: CURVE_BASE, stroke: INK }));
    svg.append(el('line', { x1: LEFT, y1: STRIP, x2: RIGHT, y2: STRIP, stroke: GRID, 'stroke-width': 1 }));
    svg.append(el('line', {
      x1: sx(mu), y1: CURVE_TOP - 12, x2: sx(mu), y2: lastBase, stroke: MUTED, 'stroke-dasharray': '4 3',
    }));

    if (this.bars) {
      this.barRects = this.bins.map((bs, s) => {
        const rects = new Map<number, SVGRectElement>();
        for (const b of new Set(bs)) {
          const r = el('rect', {
            x: (sx(b * this.bin) + 0.5).toFixed(2), width: (sx(this.bin) - sx(0) - 1).toFixed(2),
            y: this.bases[s], height: 0, fill: RED,
          });
          rects.set(b, r);
          svg.append(r);
        }
        return rects;
      });
      if (this.hasAttribute('normal')) {
        this.sizes.forEach((n, s) => {
          const se = sigma / Math.sqrt(n);
          const npts: string[] = [];
          for (let i = 0; i <= 400; i++) {
            const x = X0 + (i / 400) * (X1 - X0);
            const y = this.bases[s] - this.count * this.bin * gauss(x, mu, se) * this.barScale;
            npts.push(`${sx(x).toFixed(1)},${y.toFixed(1)}`);
          }
          svg.append(el('polyline', { points: npts.join(' '), fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));
        });
      }
    } else {
      this.stackDots = this.bins.map((bs, s) =>
        bs.map((b, k) => {
          const cx = sx((b + 0.5) * this.bin);
          const cy = this.bases[s] - DOT / 2 - this.heights[s][k] * DOT;
          const dot = el('circle', { cx: cx.toFixed(2), cy: cy.toFixed(2), r: 3, fill: RED });
          svg.append(dot);
          return dot;
        }));
    }
    for (let i = 0; i < Math.max(...this.sizes); i++) {
      const dot = el('circle', { r: 3.4, fill: BLUE });
      this.sampleDots.push(dot);
      svg.append(dot);
    }
    this.meanTick = el('line', { stroke: RED, 'stroke-width': 2.5 });
    this.flyer = el('circle', { r: 3, fill: RED });
    svg.append(this.meanTick, this.flyer);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(this.loop - 1);
      return;
    }
    this.draw(0);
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
    this.draw(this.elapsed % this.loop);
    this.frame = requestAnimationFrame(this.tick);
  };

  /** Where the k-th mean of a stack lands: the top of its dot, or the top of its bar once it is added. */
  private landing(s: number, k: number): [number, number] {
    const b = this.bins[s][k];
    const x = sx((b + 0.5) * this.bin);
    if (this.bars) return [x, this.bases[s] - (this.heights[s][k] + 1) * this.barScale];
    return [x, this.bases[s] - DOT / 2 - this.heights[s][k] * DOT];
  }

  private draw(t: number) {
    // The event running at time t, or the last one that started before it (during a pause).
    let cur = -1;
    for (let i = 0; i < this.events.length && this.events[i].start <= t; i++) cur = i;
    const ev = cur >= 0 ? this.events[cur] : undefined;
    const f = ev ? Math.min(1, (t - ev.start) / ev.dur) : 0;
    // Number of means already on each stack.
    const landed = this.sizes.map((_, s) =>
      !ev ? 0 : s < ev.stack ? this.count : s > ev.stack ? 0 : ev.k + (f >= 1 ? 1 : 0));

    if (this.bars) {
      this.barRects.forEach((rects, s) => {
        const counts = new Map<number, number>();
        for (let k = 0; k < landed[s]; k++) counts.set(this.bins[s][k], (counts.get(this.bins[s][k]) ?? 0) + 1);
        for (const [b, r] of rects) {
          const h = (counts.get(b) ?? 0) * this.barScale;
          r.setAttribute('y', (this.bases[s] - h).toFixed(2));
          r.setAttribute('height', h.toFixed(2));
        }
      });
    } else {
      this.stackDots.forEach((dots, s) => dots.forEach((d, k) => d.setAttribute('visibility', k < landed[s] ? 'visible' : 'hidden')));
    }

    const pad = String(this.count).length;
    if (!ev || f >= 1) {
      this.sampleDots.forEach((d) => d.setAttribute('visibility', 'hidden'));
      this.meanTick.setAttribute('visibility', 'hidden');
      this.flyer.setAttribute('visibility', 'hidden');
      const s = ev ? ev.stack : 0;
      this.readout.textContent = `samples of ${this.sizes[s]}      sample means: ${String(landed[s]).padStart(pad, ' ')}`;
      return;
    }

    // Phases of one sample: values fall (0–0.45), mean marked (0.45–0.6), mean drops to the stack (0.6–1).
    const values = this.samples[ev.stack][ev.k];
    const mean = this.means[ev.stack][ev.k];
    const fall = Math.min(1, f / 0.45);
    this.sampleDots.forEach((d, i) => {
      if (i >= values.length) {
        d.setAttribute('visibility', 'hidden');
        return;
      }
      // Stagger the values so they fall one after another.
      const local = Math.max(0, Math.min(1, fall * 1.6 - (i / values.length) * 0.6));
      const y0 = CURVE_BASE - 4;
      const y = y0 + (STRIP - y0) * local * local;
      d.setAttribute('visibility', local > 0 ? 'visible' : 'hidden');
      d.setAttribute('cx', sx(values[i]).toFixed(2));
      d.setAttribute('cy', y.toFixed(2));
      d.setAttribute('fill-opacity', f > 0.6 ? String(Math.max(0.25, 1 - (f - 0.6) * 2)) : '1');
    });
    const mx = sx(mean);
    this.meanTick.setAttribute('visibility', f >= 0.45 ? 'visible' : 'hidden');
    for (const [k, v] of Object.entries({ x1: mx, x2: mx, y1: STRIP - 9, y2: STRIP + 9 })) this.meanTick.setAttribute(k, v.toFixed(2));

    if (f >= 0.6) {
      const g = (f - 0.6) / 0.4;
      const [tx, ty] = this.landing(ev.stack, ev.k);
      this.flyer.setAttribute('visibility', 'visible');
      this.flyer.setAttribute('cx', (mx + (tx - mx) * g).toFixed(2));
      this.flyer.setAttribute('cy', (STRIP + (ty - STRIP) * g * g).toFixed(2));
    } else {
      this.flyer.setAttribute('visibility', 'hidden');
    }
    this.readout.textContent = `samples of ${this.sizes[ev.stack]}      sample means: ${String(landed[ev.stack]).padStart(pad, ' ')}`;
  }
}

customElements.define('sample-means', SampleMeans);
