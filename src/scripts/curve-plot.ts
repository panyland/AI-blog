// <curve-plot>: an animated graph of a function y = f(x), for the calculus posts.
//
// Modes:
//   mode="secant"   the line through (a, f(a)) and (a + h, f(a + h)) as h shrinks towards 0, so the
//                   secant turns into the tangent; the run h and rise are drawn, and the slope is shown live
//   mode="slide"    the tangent line slides along the curve from x = from to x = to and back, with its slope
//   mode="zoom"     the view zooms in on (a, f(a)) until the curve looks like a straight line
//   mode="strips"   the area under the curve from x = from to x = to, filled with n rectangles (each as
//                   tall as the curve at its left edge), as n doubles from 2 up to the given n
//
// Attributes:
//   fn="x*x"        the function, as a JavaScript expression in x (Math functions may be used: Math.exp(x))
//   df="2*x"        its derivative, for the tangent (optional: estimated numerically if left out)
//   view="x0,x1,y0,y1"  visible region (default -1,4,-1,10)
//   at="3"          the point a (secant, zoom)
//   h="2"           the starting h (secant)
//   from="0" to="4" the range the tangent slides over (slide)
//   zoom="20"       how far to zoom in (zoom)
//   n="64"          the most rectangles (strips)
//   heading="..."   a small title above the figure
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end state.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const RED = '#c2475a';
const GREEN = '#5b8c5a';
const W = 480;
const H = 320;

const REST = 700;
const FORWARD = 2200;
const HOLD = 1600;
const BACK = 1300;
const LOOP = REST + FORWARD + HOLD + BACK;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const nums = (s: string | null) => (s ?? '').split(',').map((v) => Number(v.trim()));
const fmt = (v: number, digits = 2) => {
  const r = Number(v.toFixed(digits));
  return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
};

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

class CurvePlot extends HTMLElement {
  private f: (x: number) => number = (x) => x;
  private df: (x: number) => number = (x) => (this.f(x + 1e-5) - this.f(x - 1e-5)) / 2e-5;
  private mode = 'secant';
  private baseView = [-1, 4, -1, 10];
  private view = [-1, 4, -1, 10];
  private svg!: SVGSVGElement;
  private layer!: SVGGElement;
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.f = new Function('x', `return ${this.getAttribute('fn') ?? 'x'};`) as (x: number) => number;
    if (this.hasAttribute('df')) this.df = new Function('x', `return ${this.getAttribute('df')};`) as (x: number) => number;
    this.mode = this.getAttribute('mode') ?? 'secant';
    if (this.hasAttribute('view')) this.baseView = nums(this.getAttribute('view'));
    this.view = [...this.baseView];

    if (this.hasAttribute('heading')) {
      const heading = document.createElement('div');
      heading.className = 'lm-heading';
      heading.textContent = this.getAttribute('heading');
      this.append(heading);
    }
    this.svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    this.svg.setAttribute('role', 'img');
    this.svg.style.maxWidth = `${W}px`;
    this.svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) this.svg.setAttribute('aria-label', this.getAttribute('label')!);
    this.layer = el('g');
    // The live numbers sit above the graph, where they can't collide with the curve or the axes.
    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.svg.append(this.layer);
    this.append(this.readout, this.svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(1);
      return;
    }
    this.draw(0);
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible && !this.frame) {
        this.started = performance.now();
        this.frame = requestAnimationFrame(this.tick);
      }
    }, { threshold: 0.4 }).observe(this);
  }

  private tick = (now: number) => {
    if (!this.visible) {
      this.frame = 0;
      return;
    }
    const t = (now - this.started) % LOOP;
    let s = 0;
    if (t > REST && t <= REST + FORWARD) s = ease((t - REST) / FORWARD);
    else if (t > REST + FORWARD && t <= REST + FORWARD + HOLD) s = 1;
    else if (t > REST + FORWARD + HOLD) s = 1 - ease((t - REST - FORWARD - HOLD) / BACK);
    this.draw(s);
    this.frame = requestAnimationFrame(this.tick);
  };

  private px(x: number, y: number): [number, number] {
    const [x0, x1, y0, y1] = this.view;
    return [((x - x0) / (x1 - x0)) * W, ((y1 - y) / (y1 - y0)) * H];
  }

  /** A straight line through (x, y) with this slope, across the whole view. */
  private line(x: number, y: number, slope: number, attrs: Record<string, string | number>) {
    const [x0, x1] = this.view;
    const [ax, ay] = this.px(x0, y + slope * (x0 - x));
    const [bx, by] = this.px(x1, y + slope * (x1 - x));
    this.layer.append(el('line', { x1: ax, y1: ay, x2: bx, y2: by, ...attrs }));
  }

  private dot(x: number, y: number, color: string) {
    const [cx, cy] = this.px(x, y);
    this.layer.append(el('circle', { cx, cy, r: 5, fill: color }));
  }

  private draw(s: number) {
    const a = Number(this.getAttribute('at') ?? 0);
    if (this.mode === 'zoom') {
      // Shrink the view around (a, f(a)) geometrically, so the zoom feels steady.
      const factor = Number(this.getAttribute('zoom') ?? 20) ** s;
      const [x0, x1, y0, y1] = this.baseView;
      const fa = this.f(a);
      this.view = [a + (x0 - a) / factor, a + (x1 - a) / factor, fa + (y0 - fa) / factor, fa + (y1 - fa) / factor];
    }
    this.layer.replaceChildren();
    this.drawAxes(this.mode !== 'zoom');
    if (this.mode === 'zoom') this.line(a, this.f(a), this.df(a), { stroke: RED, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });

    let area = 0;
    let strips = 0;
    if (this.mode === 'strips') {
      const from = Number(this.getAttribute('from') ?? 0);
      const to = Number(this.getAttribute('to') ?? 1);
      // Double the count in steps, so each stage is visible for a moment.
      const steps = Math.log2(Number(this.getAttribute('n') ?? 64));
      strips = 2 ** Math.round(1 + s * (steps - 1));
      const w = (to - from) / strips;
      for (let i = 0; i < strips; i++) {
        const x = from + i * w;
        const hgt = this.f(x);
        area += hgt * w;
        const [ax, ay] = this.px(x, hgt);
        const [bx, by] = this.px(x + w, 0);
        this.layer.append(el('rect', { x: ax, y: Math.min(ay, by), width: bx - ax, height: Math.abs(by - ay),
          fill: '#f4c430', 'fill-opacity': 0.5, stroke: '#c9a21f', 'stroke-width': strips > 64 ? 0 : strips > 32 ? 0.4 : 1 }));
      }
    }

    // The curve, sampled densely enough to look smooth.
    const [x0, x1] = this.view;
    let d = '';
    for (let i = 0; i <= 300; i++) {
      const x = x0 + ((x1 - x0) * i) / 300;
      const [px, py] = this.px(x, this.f(x));
      d += `${i ? 'L' : 'M'}${px.toFixed(1)},${Math.max(-1e4, Math.min(1e4, py)).toFixed(1)}`;
    }
    this.layer.append(el('path', { d, stroke: BLUE, 'stroke-width': 3, fill: 'none' }));

    if (this.mode === 'secant') {
      const h = Number(this.getAttribute('h') ?? 2) * (1 - s) + 0.001 * s;
      const fa = this.f(a);
      const fb = this.f(a + h);
      const slope = (fb - fa) / h;
      this.line(a, fa, slope, { stroke: RED, 'stroke-width': 2 });
      const [pax, pay] = this.px(a, fa);
      const [pbx] = this.px(a + h, fa);
      const [, pby] = this.px(a + h, fb);
      const leg = { stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' };
      this.layer.append(el('line', { x1: pax, y1: pay, x2: pbx, y2: pay, ...leg }));
      this.layer.append(el('line', { x1: pbx, y1: pay, x2: pbx, y2: pby, ...leg }));
      this.dot(a, fa, INK);
      this.dot(a + h, fb, RED);
      this.readout.textContent = `h = ${fmt(h, h < 0.01 ? 3 : 2)}    slope = ${fmt(slope, h < 0.01 ? 3 : 2)}`;
    } else if (this.mode === 'strips') {
      this.readout.textContent = `${strips} strips    total area = ${area.toFixed(4)}`;
    } else if (this.mode === 'slide') {
      const from = Number(this.getAttribute('from') ?? x0);
      const to = Number(this.getAttribute('to') ?? x1);
      const x = from + (to - from) * s;
      const slope = this.df(x);
      const color = Math.abs(slope) < 0.05 ? INK : slope > 0 ? GREEN : RED;
      this.line(x, this.f(x), slope, { stroke: color, 'stroke-width': 2 });
      this.dot(x, this.f(x), color);
      this.readout.textContent = `x = ${fmt(x, 1)}    slope = ${fmt(slope, 1)}`;
      this.readout.style.color = color;
    } else {
      this.dot(a, this.f(a), INK);
      this.readout.textContent = `zoom ×${fmt(Number(this.getAttribute('zoom') ?? 20) ** s, 0)}`;
    }
  }

  private drawAxes(ticks: boolean) {
    const [x0, x1, y0, y1] = this.view;
    const tick = (x: number, y: number, text: string, anchor: string) => {
      const node = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': anchor });
      node.textContent = text;
      this.layer.append(node);
    };
    if (ticks) {
      for (let i = Math.ceil(x0); i <= Math.floor(x1); i++) {
        const [px] = this.px(i, 0);
        this.layer.append(el('line', { x1: px, y1: 0, x2: px, y2: H, stroke: GRID }));
      }
      const step = y1 - y0 > 12 ? 2 : 1;
      for (let i = Math.ceil(y0 / step) * step; i <= y1; i += step) {
        const [, py] = this.px(0, i);
        this.layer.append(el('line', { x1: 0, y1: py, x2: W, y2: py, stroke: GRID }));
      }
    }
    const [ox, oy] = this.px(0, 0);
    if (oy >= 0 && oy <= H) this.layer.append(el('line', { x1: 0, y1: oy, x2: W, y2: oy, stroke: INK }));
    if (ox >= 0 && ox <= W) this.layer.append(el('line', { x1: ox, y1: 0, x2: ox, y2: H, stroke: INK }));
    if (!ticks) return;
    const ty = Math.min(Math.max(oy + 15, 15), H - 4);
    for (let i = Math.ceil(x0); i <= Math.floor(x1); i++) if (i !== 0) tick(this.px(i, 0)[0], ty, fmt(i), 'middle');
    const step = y1 - y0 > 12 ? 2 : 1;
    const tx = Math.min(Math.max(ox - 6, 24), W);
    for (let i = Math.ceil(y0 / step) * step; i <= y1; i += step) if (i !== 0) tick(tx, this.px(0, i)[1] + 4, fmt(i), 'end');
  }
}

customElements.define('curve-plot', CurvePlot);
