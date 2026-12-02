// <ci-plot>: 95 % confidence intervals from repeated samples, stacking up, for the statistics posts.
//
// Each sample is 100 images from a population where a cat has probability 0.58 (the true p, dashed line). Its cat
// share p̂ and the interval p̂ ± 1.96 · √(p̂(1 − p̂)/100) are drawn as a dot on a horizontal line, one row per sample,
// filling from the bottom up. Intervals that miss the true p are red, the rest blue. The readout keeps count.
// The first samples go slowly, then they speed up.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows all 100 intervals.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#e3e8df';
const BLUE = '#3a6ea5';
const RED = '#c2475a';
const W = 480;
const H = 360;
const LEFT = 20;
const RIGHT = 460;
const BASE = 330;
const ROW = 3.1;
const X0 = 0.3;
const X1 = 0.9;

const P_TRUE = 0.58;
const SIZE = 100;
const COUNT = 100;
const SLOW = 1400;
const DECAY = 0.72;
const FAST = 120;
const GROW = 0.5; // share of each step spent growing the interval out from its dot
const END = 4000;

const sx = (p: number) => LEFT + ((p - X0) / (X1 - X0)) * (RIGHT - LEFT);

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

interface Interval { hat: number; lo: number; hi: number; miss: boolean }

class CiPlot extends HTMLElement {
  private intervals: Interval[] = [];
  private starts: number[] = [];
  private durs: number[] = [];
  private loop = 0;
  private lines: SVGLineElement[] = [];
  private dots: SVGCircleElement[] = [];
  private readout!: HTMLDivElement;
  private frame = 0;
  private started = 0;
  private elapsed = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    let seed = 13;
    const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) + 0.5) / 4294967296;
    for (let i = 0; i < COUNT; i++) {
      let k = 0;
      for (let j = 0; j < SIZE; j++) if (rand() < P_TRUE) k++;
      const hat = k / SIZE;
      const half = 1.96 * Math.sqrt((hat * (1 - hat)) / SIZE);
      this.intervals.push({ hat, lo: hat - half, hi: hat + half, miss: P_TRUE < hat - half || P_TRUE > hat + half });
    }
    let t = 0;
    for (let i = 0; i < COUNT; i++) {
      const d = Math.max(FAST, SLOW * DECAY ** i);
      this.starts.push(t);
      this.durs.push(d);
      t += d;
    }
    this.loop = t + END;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);
    const topY = BASE - COUNT * ROW - 6;
    for (let i = 3; i <= 9; i++) {
      const x = sx(i / 10);
      svg.append(el('line', { x1: x, y1: topY, x2: x, y2: BASE, stroke: GRID }));
      const tl = el('text', { x, y: BASE + 18, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
      tl.textContent = (i / 10).toFixed(1);
      svg.append(tl);
    }
    svg.append(el('line', { x1: LEFT, y1: BASE, x2: RIGHT, y2: BASE, stroke: INK }));
    for (let i = 0; i < COUNT; i++) {
      const y = (BASE - 4 - i * ROW).toFixed(2);
      const line = el('line', { y1: y, y2: y, 'stroke-width': 1.8, 'stroke-linecap': 'round' });
      const dot = el('circle', { cy: y, r: 1.6 });
      this.lines.push(line);
      this.dots.push(dot);
      svg.append(line, dot);
    }
    svg.append(el('line', { x1: sx(P_TRUE), y1: topY, x2: sx(P_TRUE), y2: BASE, stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }));
    const tp = el('text', { x: sx(P_TRUE) + 5, y: topY + 8, fill: INK, 'font-size': 12 });
    tp.textContent = 'true p = 0.58';
    svg.append(tp);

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
    let shown = 0;
    let missed = 0;
    this.intervals.forEach((iv, i) => {
      const line = this.lines[i];
      const dot = this.dots[i];
      const f = (t - this.starts[i]) / this.durs[i];
      if (f < 0) {
        line.setAttribute('visibility', 'hidden');
        dot.setAttribute('visibility', 'hidden');
        return;
      }
      const g = Math.min(1, f / GROW);
      const color = g >= 1 && iv.miss ? RED : BLUE;
      line.setAttribute('visibility', 'visible');
      dot.setAttribute('visibility', 'visible');
      line.setAttribute('x1', sx(iv.hat - (iv.hat - iv.lo) * g).toFixed(2));
      line.setAttribute('x2', sx(iv.hat + (iv.hi - iv.hat) * g).toFixed(2));
      line.setAttribute('stroke', color);
      dot.setAttribute('cx', sx(iv.hat).toFixed(2));
      dot.setAttribute('fill', color);
      if (g >= 1) {
        shown++;
        if (iv.miss) missed++;
      }
    });
    const share = shown ? `${((100 * missed) / shown).toFixed(1)} %` : '–';
    this.readout.textContent = `intervals: ${String(shown).padStart(3, ' ')}   missed the true p: ${String(missed).padStart(2, ' ')} (${share})`;
  }
}

customElements.define('ci-plot', CiPlot);
