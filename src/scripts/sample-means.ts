// <sample-means>: samples drawn from a population, their means stacking up, for the statistics posts.
//
// The population is a lopsided mixture of two normals (not itself normal). Each sample of n values falls from the
// population curve onto a strip, its mean is marked, and the mean drops onto a dot stack. The first stack collects
// the means of samples of 4, the second the means of samples of 16, so the second ends up about half as wide.
// The first few samples go slowly, then they speed up. The dashed line is the population mean.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows both full stacks.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const RED = '#c2475a';
const W = 480;
const H = 470;

const X0 = 0;
const X1 = 10;
const LEFT = 20;
const RIGHT = 460;
const BIN = 0.15;
const DOT = 6.4; // vertical spacing of stacked dots

const CURVE_BASE = 95; // baseline of the population curve
const CURVE_TOP = 25;
const STRIP = 128; // y of the sample strip
const STACKS = [{ n: 4, base: 285 }, { n: 16, base: 435 }];
const MEANS = 80; // sample means per stack

// Population: 0.7 · N(3, 1) + 0.3 · N(6.5, 1.2).
const MIX = [{ w: 0.7, m: 3, s: 1 }, { w: 0.3, m: 6.5, s: 1.2 }];
const MU = MIX.reduce((a, c) => a + c.w * c.m, 0);
const pdf = (x: number) =>
  MIX.reduce((a, c) => a + (c.w / (c.s * Math.sqrt(2 * Math.PI))) * Math.exp(-(((x - c.m) / c.s) ** 2) / 2), 0);

// Timing: sample k takes max(FAST, SLOW · DECAY^k) ms; a pause between the stacks and at the end.
const SLOW = 2600;
const DECAY = 0.62;
const FAST = 110;
const GAP = 1200;
const END = 3500;

const sx = (x: number) => LEFT + ((x - X0) / (X1 - X0)) * (RIGHT - LEFT);

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** The same samples on every load. */
function makeSamples(): number[][][] {
  let seed = 2024;
  const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) + 0.5) / 4294967296;
  const normal = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
  const draw = () => {
    for (;;) {
      const c = rand() < MIX[0].w ? MIX[0] : MIX[1];
      const x = c.m + c.s * normal();
      if (x > X0 + 0.1 && x < X1 - 0.1) return x;
    }
  };
  return STACKS.map(({ n }) => Array.from({ length: MEANS }, () => Array.from({ length: n }, draw)));
}

interface Event { stack: number; k: number; start: number; dur: number }

class SampleMeans extends HTMLElement {
  private samples: number[][][] = [];
  private means: number[][] = [];
  private heights: number[][] = []; // stack height (in dots) of each mean when it lands
  private events: Event[] = [];
  private loop = 0;
  private stackDots: SVGCircleElement[][] = [];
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
    this.samples = makeSamples();
    this.means = this.samples.map((st) => st.map((s) => s.reduce((a, b) => a + b, 0) / s.length));
    this.heights = this.means.map((ms) => {
      const counts = new Map<number, number>();
      return ms.map((m) => {
        const b = Math.floor(m / BIN);
        const h = counts.get(b) ?? 0;
        counts.set(b, h + 1);
        return h;
      });
    });
    let t = 0;
    STACKS.forEach((_, stack) => {
      for (let k = 0; k < MEANS; k++) {
        const dur = Math.max(FAST, SLOW * DECAY ** k);
        this.events.push({ stack, k, start: t, dur });
        t += dur;
      }
      t += stack === STACKS.length - 1 ? END : GAP;
    });
    this.loop = t;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);

    for (let x = X0; x <= X1; x++) {
      svg.append(el('line', { x1: sx(x), y1: 10, x2: sx(x), y2: STACKS[1].base, stroke: GRID }));
      const tl = el('text', { x: sx(x), y: STACKS[1].base + 18, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
      tl.textContent = String(x);
      svg.append(tl);
    }

    // Population curve.
    const peak = Math.max(...Array.from({ length: 201 }, (_, i) => pdf(X0 + (i / 200) * (X1 - X0))));
    const pts: string[] = [`${sx(X0)},${CURVE_BASE}`];
    for (let i = 0; i <= 200; i++) {
      const x = X0 + (i / 200) * (X1 - X0);
      pts.push(`${sx(x).toFixed(1)},${(CURVE_BASE - (pdf(x) / peak) * (CURVE_BASE - CURVE_TOP)).toFixed(1)}`);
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
    for (const { n, base } of STACKS) {
      svg.append(el('line', { x1: LEFT, y1: base, x2: RIGHT, y2: base, stroke: INK }));
      label(`means of samples of ${n}`, base - 120);
    }
    svg.append(el('line', { x1: LEFT, y1: CURVE_BASE, x2: RIGHT, y2: CURVE_BASE, stroke: INK }));
    svg.append(el('line', { x1: LEFT, y1: STRIP, x2: RIGHT, y2: STRIP, stroke: GRID, 'stroke-width': 1 }));
    svg.append(el('line', {
      x1: sx(MU), y1: CURVE_TOP - 12, x2: sx(MU), y2: STACKS[1].base, stroke: MUTED, 'stroke-dasharray': '4 3',
    }));

    this.stackDots = STACKS.map(({ base }, s) =>
      this.means[s].map((m, k) => {
        const cx = sx((Math.floor(m / BIN) + 0.5) * BIN);
        const cy = base - DOT / 2 - this.heights[s][k] * DOT;
        const dot = el('circle', { cx: cx.toFixed(2), cy: cy.toFixed(2), r: 3, fill: RED });
        svg.append(dot);
        return dot;
      }));
    const maxN = Math.max(...STACKS.map((s) => s.n));
    for (let i = 0; i < maxN; i++) {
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

  private draw(t: number) {
    // The event running at time t, or the last one that started before it (during a pause).
    let cur = -1;
    for (let i = 0; i < this.events.length && this.events[i].start <= t; i++) cur = i;
    const ev = cur >= 0 ? this.events[cur] : undefined;
    const f = ev ? Math.min(1, (t - ev.start) / ev.dur) : 0;
    const done = (s: number, k: number) => !!ev && (s < ev.stack || (s === ev.stack && (k < ev.k || (k === ev.k && f >= 1))));

    this.stackDots.forEach((dots, s) => dots.forEach((d, k) => d.setAttribute('visibility', done(s, k) ? 'visible' : 'hidden')));

    const hide = () => {
      this.sampleDots.forEach((d) => d.setAttribute('visibility', 'hidden'));
      this.meanTick.setAttribute('visibility', 'hidden');
      this.flyer.setAttribute('visibility', 'hidden');
    };
    if (!ev || f >= 1) {
      hide();
      const s = ev ? ev.stack : 0;
      const count = ev ? ev.k + (f >= 1 ? 1 : 0) : 0;
      this.readout.textContent = `samples of ${STACKS[s].n}      sample means: ${String(count).padStart(2, ' ')}`;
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
      const base = STACKS[ev.stack].base;
      const tx = sx((Math.floor(mean / BIN) + 0.5) * BIN);
      const ty = base - DOT / 2 - this.heights[ev.stack][ev.k] * DOT;
      this.flyer.setAttribute('visibility', 'visible');
      this.flyer.setAttribute('cx', (mx + (tx - mx) * g).toFixed(2));
      this.flyer.setAttribute('cy', (STRIP + (ty - STRIP) * g * g).toFixed(2));
    } else {
      this.flyer.setAttribute('visibility', 'hidden');
    }
    this.readout.textContent = `samples of ${STACKS[ev.stack].n}      sample means: ${String(ev.k).padStart(2, ' ')}`;
  }
}

customElements.define('sample-means', SampleMeans);
