// <rate-chain>: an animated figure of the chain rule as stretch factors that multiply.
//
// One number line per variable, stacked top to bottom. A dot moves along the top line, and on every line
// below, the dot's image moves as many times further as the product of the rates so far. The distance
// covered on each line is shaded and counted, so "×3, then ×2, is ×6" can be watched.
//
// Attributes:
//   rates="3,2"                       how much each link stretches (one per link, top to bottom)
//   names="x,u,y"                     the variable on each line (one more than rates)
//   links="u = g(x),y = f(u)"         what each link is, shown between the lines
//   label="..."                       accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end state.

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const MARKER = '#f4c430';
const COLORS = ['#2b2e33', '#3a6ea5', '#c2475a', '#5b8c5a'];
const W = 600;
const ROW = 92;
const LEFT = 60;
const RIGHT = 120; // room for the "moved" counters

const REST = 600;
const MOVE = 2600;
const HOLD = 1600;
const BACK = 900;
const LOOP = REST + MOVE + HOLD + BACK;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const fmt = (v: number) => (Math.round(v * 10) / 10).toString();

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

class RateChain extends HTMLElement {
  private factors: number[] = []; // total stretch from the top line to each line
  private rows: { trail: SVGLineElement; dot: SVGCircleElement; count: SVGTextElement; y: number }[] = [];
  private scale = 1; // pixels per unit
  private frame = 0;
  private started = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const rates = (this.getAttribute('rates') ?? '3,2').split(',').map(Number);
    const names = (this.getAttribute('names') ?? 'x,u,y').split(',').map((s) => s.trim());
    const links = (this.getAttribute('links') ?? '').split(',').map((s) => s.trim());
    this.factors = rates.reduce((acc, r) => [...acc, acc[acc.length - 1] * r], [1]);
    const total = this.factors[this.factors.length - 1];
    const units = Math.ceil(total) + 0.5;
    this.scale = (W - LEFT - RIGHT) / units;
    const H = ROW * this.factors.length + 40;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    svg.style.maxWidth = `${W}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);

    this.factors.forEach((factor, i) => {
      const y = 40 + i * ROW;
      const color = COLORS[i % COLORS.length];
      // The number line, with a tick at every whole number.
      svg.append(el('line', { x1: LEFT, y1: y, x2: W - RIGHT + 10, y2: y, stroke: INK, 'stroke-width': 1.2 }));
      for (let k = 0; k <= units; k++) {
        const x = LEFT + k * this.scale;
        svg.append(el('line', { x1: x, y1: y - 5, x2: x, y2: y + 5, stroke: INK, 'stroke-width': 1 }));
        const t = el('text', { x, y: y + 20, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle' });
        t.textContent = String(k);
        svg.append(t);
      }
      const name = el('text', { x: LEFT - 16, y: y + 6, fill: color, 'font-size': 20, 'font-style': 'italic', 'text-anchor': 'end' });
      name.textContent = names[i] ?? '';
      svg.append(name);

      const trail = el('line', { x1: LEFT, y1: y, x2: LEFT, y2: y, stroke: MARKER, 'stroke-width': 10, 'stroke-opacity': 0.75 });
      const dot = el('circle', { cx: LEFT, cy: y, r: 7, fill: color });
      const count = el('text', { x: W - RIGHT + 24, y: y + 6, fill: color, 'font-size': 15 });
      svg.insertBefore(trail, svg.firstChild);
      svg.append(dot, count);
      this.rows.push({ trail, dot, count, y });

      // Between this line and the next: which function links them, and how much it stretches.
      if (i < rates.length) {
        const link = el('text', { x: W - RIGHT + 24, y: y + ROW / 2 + 5, fill: INK, 'font-size': 14 });
        link.textContent = `${links[i] ?? ''}  ×${fmt(rates[i])}`.trim();
        svg.append(link);
        const arrow = el('text', { x: LEFT - 22, y: y + ROW / 2 + 6, fill: MUTED, 'font-size': 18, 'text-anchor': 'middle' });
        arrow.textContent = '↓';
        svg.append(arrow);
      }
    });
    const summary = el('text', { x: W / 2, y: H - 8, fill: INK, 'font-size': 15, 'text-anchor': 'middle' });
    summary.textContent = `in total: ${rates.map(fmt).join(' × ')} = ${fmt(total)} times as far`;
    svg.append(summary);
    this.append(svg);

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
    // The forward move is at constant speed, so "N times as fast" is literally what you see.
    if (t > REST && t <= REST + MOVE) s = (t - REST) / MOVE;
    else if (t > REST + MOVE && t <= REST + MOVE + HOLD) s = 1;
    else if (t > REST + MOVE + HOLD) s = 1 - ease((t - REST - MOVE - HOLD) / BACK);
    this.draw(s);
    this.frame = requestAnimationFrame(this.tick);
  };

  /** The top dot has moved a distance s (from 0 to 1). */
  private draw(s: number) {
    this.rows.forEach((row, i) => {
      const moved = s * this.factors[i];
      const x = LEFT + moved * this.scale;
      row.trail.setAttribute('x2', String(x));
      row.dot.setAttribute('cx', String(x));
      row.count.textContent = `moved ${moved.toFixed(1)}`;
    });
  }
}

customElements.define('rate-chain', RateChain);
