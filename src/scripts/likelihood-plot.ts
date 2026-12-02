// <likelihood-plot>: the likelihood of p updating as yes/no values are drawn one at a time, for the statistics posts.
//
// Images are drawn from a population where a cat has probability 0.58 (the true p, dotted line). The strip on top
// shows the most recent draws, cats in blue and dogs in grey. After each draw the likelihood L(p) = p^k (1 − p)^(n − k)
// is redrawn, scaled so its peak is 1, with the peak (the maximum likelihood estimate k/n) marked in red. The dashed
// curve is the normal curve centred on the peak with standard deviation √(p̂(1 − p̂)/n), the standard error, which the
// likelihood matches more and more closely as n grows. The first draws go slowly, then they speed up.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end state.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const RED = '#c2475a';
const DOG = '#b7bec7';
const W = 480;
const H = 300;
const LEFT = 20;
const RIGHT = 460;
const BASE = 260;
const TOP = 70;
const STRIP = 28;
const RECENT = 40;
const POINTS = 400;

const P_TRUE = 0.58;
const N = 1000;
const SLOW = 1500;
const DECAY = 0.8;
const FAST = 28;
const END = 4000;

const sx = (p: number) => LEFT + p * (RIGHT - LEFT);
const xlogy = (x: number, y: number) => (x === 0 ? 0 : x * Math.log(y));

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

class LikelihoodPlot extends HTMLElement {
  private draws: boolean[] = [];
  private starts: number[] = [];
  private loop = 0;
  private area!: SVGPolygonElement;
  private normal!: SVGPolylineElement;
  private peak!: SVGLineElement;
  private recent: SVGRectElement[] = [];
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private elapsed = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    let seed = 58;
    const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) + 0.5) / 4294967296;
    this.draws = Array.from({ length: N }, () => rand() < P_TRUE);
    let t = 0;
    for (let k = 0; k < N; k++) {
      this.starts.push(t);
      t += Math.max(FAST, SLOW * DECAY ** k);
    }
    this.loop = t + END;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);

    for (let i = 0; i <= 10; i++) {
      const x = sx(i / 10);
      svg.append(el('line', { x1: x, y1: TOP - 10, x2: x, y2: BASE, stroke: GRID }));
      if (i % 2 === 0) {
        const tl = el('text', { x, y: BASE + 18, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
        tl.textContent = (i / 10).toFixed(1);
        svg.append(tl);
      }
    }
    const xl = el('text', { x: (LEFT + RIGHT) / 2, y: BASE + 36, fill: MUTED, 'font-size': 12.5, 'text-anchor': 'middle', 'font-style': 'italic' });
    xl.textContent = 'p';
    svg.append(xl);
    svg.append(el('line', { x1: LEFT, y1: BASE, x2: RIGHT, y2: BASE, stroke: INK }));
    svg.append(el('line', { x1: sx(P_TRUE), y1: TOP - 10, x2: sx(P_TRUE), y2: BASE, stroke: MUTED, 'stroke-dasharray': '2 3' }));

    const size = (RIGHT - LEFT) / RECENT;
    for (let i = 0; i < RECENT; i++) {
      const r = el('rect', { x: (LEFT + i * size + 1).toFixed(2), y: STRIP - size / 2, width: (size - 2).toFixed(2), height: (size - 2).toFixed(2), rx: 2 });
      this.recent.push(r);
      svg.append(r);
    }
    const sl = el('text', { x: LEFT, y: STRIP - size / 2 - 6, fill: MUTED, 'font-size': 12 });
    sl.textContent = 'latest draws: cat (blue) or dog (grey)';
    svg.append(sl);

    this.area = el('polygon', { fill: BLUE, 'fill-opacity': 0.2, stroke: BLUE, 'stroke-width': 2 });
    this.normal = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
    this.peak = el('line', { stroke: RED, 'stroke-width': 2 });
    svg.append(this.area, this.normal, this.peak);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(N);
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
    const t = this.elapsed % this.loop;
    let n = 0;
    while (n < N && this.starts[n] <= t) n++;
    this.draw(n);
    this.frame = requestAnimationFrame(this.tick);
  };

  /** The state after the first n draws. */
  private draw(n: number) {
    let k = 0;
    for (let i = 0; i < n; i++) if (this.draws[i]) k++;

    this.recent.forEach((r, i) => {
      const j = n - RECENT + i;
      r.setAttribute('visibility', j >= 0 ? 'visible' : 'hidden');
      if (j >= 0) r.setAttribute('fill', this.draws[j] ? BLUE : DOG);
    });

    const y = (v: number) => (BASE - v * (BASE - TOP)).toFixed(1);
    const hat = n ? k / n : 0.5;
    // ln L(p) − ln L(p̂), so the peak is exp(0) = 1.
    const top = xlogy(k, hat) + xlogy(n - k, 1 - hat);
    const pts: string[] = [`${sx(0)},${BASE}`];
    const npts: string[] = [];
    const se = Math.sqrt(Math.max(hat * (1 - hat), 1e-9) / Math.max(n, 1));
    for (let i = 0; i <= POINTS; i++) {
      const p = i / POINTS;
      const ll = n ? xlogy(k, p) + xlogy(n - k, 1 - p) - top : 0;
      const v = Number.isFinite(ll) ? Math.exp(ll) : 0;
      pts.push(`${sx(p).toFixed(1)},${y(v)}`);
      npts.push(`${sx(p).toFixed(1)},${y(Math.exp(-(((p - hat) / se) ** 2) / 2))}`);
    }
    pts.push(`${sx(1)},${BASE}`);
    this.area.setAttribute('points', pts.join(' '));
    this.normal.setAttribute('points', npts.join(' '));
    // The normal curve only makes sense once both cats and dogs have been seen.
    this.normal.setAttribute('visibility', k > 0 && k < n ? 'visible' : 'hidden');
    this.peak.setAttribute('visibility', n ? 'visible' : 'hidden');
    const px = sx(hat).toFixed(1);
    for (const [a, v] of Object.entries({ x1: px, x2: px, y1: String(TOP - 10), y2: String(BASE) })) this.peak.setAttribute(a, v);

    const fmt = n ? hat.toFixed(3) : '–';
    this.readout.textContent = `images: ${String(n).padStart(4, ' ')}   cats: ${String(k).padStart(3, ' ')}   peak at p = ${fmt}`;
  }
}

customElements.define('likelihood-plot', LikelihoodPlot);
