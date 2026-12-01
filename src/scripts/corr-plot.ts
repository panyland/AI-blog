// <corr-plot>: a cloud of points whose correlation is animated, for the statistics posts.
//
// The same 200 points are used throughout. Each point is (z1, ρ·z1 + √(1 − ρ²)·z2), where z1 and z2 have been made
// exactly uncorrelated with mean 0 and standard deviation 1, so the cloud's correlation is exactly ρ at every frame
// and the points glide smoothly as ρ changes.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows ρ = 0.6.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const W = 360;
const H = 360;
const R = 3.2; // the view runs from −R to R on both axes
const N = 200;

const STOPS = [0, 0.6, 0.95, 0, -0.6, -0.95, 0];
const MOVE = 1600;
const HOLD = 1000;
const STEP = MOVE + HOLD;
const LOOP = STEP * (STOPS.length - 1);

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const fmt = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−').padStart(5, ' ');

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** Two lists of N numbers with mean 0, standard deviation 1 and correlation exactly 0, the same on every load. */
function basePoints(): [number[], number[]] {
  let seed = 12345;
  const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) + 0.5) / 4294967296;
  const normal = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
  const standardize = (v: number[]) => {
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    const c = v.map((x) => x - m);
    const s = Math.sqrt(c.reduce((a, b) => a + b * b, 0) / v.length);
    return c.map((x) => x / s);
  };
  const a = standardize(Array.from({ length: N }, normal));
  let b = standardize(Array.from({ length: N }, normal));
  // Remove the part of b that moves with a, so the two are exactly uncorrelated.
  const r = a.reduce((acc, x, i) => acc + x * b[i], 0) / N;
  b = standardize(b.map((y, i) => y - r * a[i]));
  return [a, b];
}

class CorrPlot extends HTMLElement {
  private z1: number[] = [];
  private z2: number[] = [];
  private dots: SVGCircleElement[] = [];
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private elapsed = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    [this.z1, this.z2] = basePoints();

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);
    for (let i = -3; i <= 3; i++) {
      const [g] = this.px(i, 0);
      svg.append(el('line', { x1: g, y1: 0, x2: g, y2: H, stroke: GRID }));
      svg.append(el('line', { x1: 0, y1: g, x2: W, y2: g, stroke: GRID }));
    }
    const [ox, oy] = this.px(0, 0);
    svg.append(el('line', { x1: 0, y1: oy, x2: W, y2: oy, stroke: INK }));
    svg.append(el('line', { x1: ox, y1: 0, x2: ox, y2: H, stroke: INK }));
    for (let i = 0; i < N; i++) {
      const dot = el('circle', { r: 3.2, fill: BLUE, 'fill-opacity': 0.6 });
      this.dots.push(dot);
      svg.append(dot);
    }
    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(0.6);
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
    const s = ease(Math.min(1, (t - i * STEP) / MOVE));
    this.draw(STOPS[i] + (STOPS[i + 1] - STOPS[i]) * s);
    this.frame = requestAnimationFrame(this.tick);
  };

  private px(x: number, y: number): [number, number] {
    return [((x + R) / (2 * R)) * W, ((R - y) / (2 * R)) * H];
  }

  private draw(rho: number) {
    const c = Math.sqrt(1 - rho * rho);
    for (let i = 0; i < N; i++) {
      const [x, y] = this.px(this.z1[i], rho * this.z1[i] + c * this.z2[i]);
      this.dots[i].setAttribute('cx', x.toFixed(2));
      this.dots[i].setAttribute('cy', y.toFixed(2));
    }
    this.readout.textContent = `correlation = ${fmt(rho)}`;
  }
}

customElements.define('corr-plot', CorrPlot);
