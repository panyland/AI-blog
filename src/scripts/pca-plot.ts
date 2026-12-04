// <pca-plot>: the direction that keeps the most variance, for the principal component analysis post.
//
// 100 students' maths and physics scores and a line through their mean that turns from 0° to 180°. Each student drops
// onto the line (grey segments, red feet). The bar on the right splits the total variance into the part kept along
// the line, the variance of the feet, and the part lost, the mean squared length of the segments; the two always add
// up to the same total. After the sweep, the line turns back to the first principal component, where the kept part is
// largest, and the second component is drawn across it. The data come from figures/_export.py in that post
// (pca-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the first component.

import { el, INK, MUTED, RED, YELLOW, animateWhileVisible } from './bowl3d.ts';
import { PCA } from './pca-data.ts';

const W = 480;
const H = 360;
const P = { x0: 52, x1: 352, y0: 14, y1: 314, min: 20, max: 100 };
const BAR = { x: 374, w: 34, y0: 40, y1: 300 };
const SWEEP = 11000;
const SETTLE = 1600;
const HOLD = 4000;
const TOTAL = SWEEP + SETTLE + HOLD;

const sx = (v: number) => P.x0 + ((v - P.min) / (P.max - P.min)) * (P.x1 - P.x0);
const sy = (v: number) => P.y1 - ((v - P.min) / (P.max - P.min)) * (P.y1 - P.y0);
const [[a, b], [, c]] = PCA.cov;
const TOT = a + c;
const kept = (deg: number) => {
  const t = (deg * Math.PI) / 180;
  const [u, v] = [Math.cos(t), Math.sin(t)];
  return a * u * u + 2 * b * u * v + c * v * v;
};
const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));

class PcaPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private line!: SVGLineElement;
  private pc2!: SVGLineElement;
  private pcLabels!: SVGGElement;
  private segs: SVGLineElement[] = [];
  private feet: SVGCircleElement[] = [];
  private barKept!: SVGRectElement;
  private barLost!: SVGRectElement;
  private keptText!: SVGTextElement;
  private lostText!: SVGTextElement;
  private key = '';

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });
    const text = (x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      svg.append(t);
      return t;
    };

    svg.append(el('line', { x1: P.x0, y1: P.y1, x2: P.x1, y2: P.y1, stroke: INK }), el('line', { x1: P.x0, y1: P.y0, x2: P.x0, y2: P.y1, stroke: INK }));
    for (const v of [20, 40, 60, 80, 100]) {
      text(sx(v), P.y1 + 15, String(v));
      text(P.x0 - 6, sy(v) + 4, String(v), { 'text-anchor': 'end' });
    }
    text((P.x0 + P.x1) / 2, H - 6, 'maths score', { fill: INK, 'font-size': 13 });
    text(16, (P.y0 + P.y1) / 2, 'physics score', { fill: INK, 'font-size': 13, transform: `rotate(-90 16 ${(P.y0 + P.y1) / 2})` });

    const clip = el('clipPath', { id: 'pca-clip' });
    clip.append(el('rect', { x: P.x0, y: P.y0, width: P.x1 - P.x0, height: P.y1 - P.y0 }));
    svg.append(clip);
    const g = el('g', { 'clip-path': 'url(#pca-clip)' });
    svg.append(g);
    this.pc2 = el('line', { stroke: MUTED, 'stroke-width': 1.5, 'stroke-dasharray': '5 4', visibility: 'hidden' });
    g.append(this.pc2);
    const [xs, ys] = PCA.points;
    xs.forEach(() => {
      const s = el('line', { stroke: MUTED, 'stroke-width': 0.9, 'stroke-opacity': 0.6 });
      g.append(s);
      this.segs.push(s);
    });
    this.line = el('line', { stroke: INK, 'stroke-width': 2 });
    g.append(this.line);
    xs.forEach((x, i) => g.append(el('circle', { cx: sx(x), cy: sy(ys[i]), r: 3.4, fill: INK, stroke: 'white', 'stroke-width': 0.7 })));
    xs.forEach(() => {
      const f = el('circle', { r: 2.4, fill: RED });
      g.append(f);
      this.feet.push(f);
    });
    this.pcLabels = el('g', { visibility: 'hidden' });
    svg.append(this.pcLabels);

    // The bar: kept (yellow, bottom) and lost (grey, top) shares of the total variance.
    text(BAR.x + BAR.w / 2, BAR.y0 - 22, 'variance', { fill: INK });
    text(BAR.x + BAR.w / 2, BAR.y0 - 8, `total ${TOT.toFixed(0)}`, { 'font-size': 11 });
    this.barLost = el('rect', { x: BAR.x, width: BAR.w, fill: MUTED, 'fill-opacity': 0.35 });
    this.barKept = el('rect', { x: BAR.x, width: BAR.w, fill: YELLOW, 'fill-opacity': 0.85 });
    svg.append(this.barLost, this.barKept, el('rect', { x: BAR.x, y: BAR.y0, width: BAR.w, height: BAR.y1 - BAR.y0, fill: 'none', stroke: INK }));
    this.lostText = text(BAR.x + BAR.w + 6, 0, '', { 'text-anchor': 'start', 'font-size': 11 });
    this.keptText = text(BAR.x + BAR.w + 6, 0, '', { 'text-anchor': 'start', 'font-size': 11, fill: INK });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(TOTAL - 1);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % TOTAL));
  }

  private draw(t: number) {
    let deg: number;
    let settled = false;
    if (t < SWEEP) deg = (180 * t) / SWEEP;
    else if (t < SWEEP + SETTLE) deg = 180 + (PCA.pc1 - 180) * ease((t - SWEEP) / SETTLE);
    else {
      deg = PCA.pc1;
      settled = true;
    }
    const key = `${deg.toFixed(1)}|${settled}`;
    if (key === this.key) return;
    this.key = key;

    const th = (deg * Math.PI) / 180;
    const [u, v] = [Math.cos(th), Math.sin(th)];
    const [mx, my] = PCA.mu;
    const far = 200;
    Object.entries({ x1: sx(mx - far * u), y1: sy(my - far * v), x2: sx(mx + far * u), y2: sy(my + far * v) }).forEach(([k, val]) => this.line.setAttribute(k, val.toFixed(1)));
    const [xs, ys] = PCA.points;
    xs.forEach((x, i) => {
      const s = (x - mx) * u + (ys[i] - my) * v;
      const fx = mx + s * u;
      const fy = my + s * v;
      Object.entries({ x1: sx(x), y1: sy(ys[i]), x2: sx(fx), y2: sy(fy) }).forEach(([k, val]) => this.segs[i].setAttribute(k, val.toFixed(1)));
      this.feet[i].setAttribute('cx', sx(fx).toFixed(1));
      this.feet[i].setAttribute('cy', sy(fy).toFixed(1));
    });

    const k = kept(deg);
    const share = k / TOT;
    const yMid = BAR.y1 - share * (BAR.y1 - BAR.y0);
    this.barKept.setAttribute('y', yMid.toFixed(1));
    this.barKept.setAttribute('height', (BAR.y1 - yMid).toFixed(1));
    this.barLost.setAttribute('y', String(BAR.y0));
    this.barLost.setAttribute('height', (yMid - BAR.y0).toFixed(1));
    this.keptText.setAttribute('y', ((yMid + BAR.y1) / 2 + 4).toFixed(1));
    this.keptText.textContent = `kept ${Math.round(share * 100)} %`;
    this.lostText.setAttribute('y', Math.min(yMid - 4, (BAR.y0 + yMid) / 2 + 4).toFixed(1));
    this.lostText.textContent = `lost ${Math.round((1 - share) * 100)} %`;

    this.pc2.setAttribute('visibility', settled ? 'visible' : 'hidden');
    this.pcLabels.setAttribute('visibility', settled ? 'visible' : 'hidden');
    if (settled) {
      Object.entries({ x1: sx(mx + far * v), y1: sy(my - far * u), x2: sx(mx - far * v), y2: sy(my + far * u) }).forEach(([key2, val]) => this.pc2.setAttribute(key2, val.toFixed(1)));
      if (!this.pcLabels.childNodes.length) {
        const lab = (x: number, y: number, s: string) => {
          const e = el('text', { x, y, fill: INK, 'font-size': 13, 'font-weight': 600, 'text-anchor': 'middle' });
          e.textContent = s;
          this.pcLabels.append(e);
        };
        lab(sx(mx + 38 * u) + 4, sy(my + 38 * v) - 8, 'PC1');
        lab(sx(mx - 22 * v) - 12, sy(my + 22 * u) + 4, 'PC2');
      }
    }
    const shown = ((deg % 180) + 180) % 180;
    this.readout.textContent = settled
      ? `first principal component at ${shown.toFixed(0)}°   keeps ${k.toFixed(0)} of ${TOT.toFixed(0)}, ${Math.round(share * 100)} %`
      : `line at ${shown.toFixed(0).padStart(3, ' ')}°   variance kept ${k.toFixed(0).padStart(3, ' ')}   lost ${(TOT - k).toFixed(0).padStart(3, ' ')}`;
  }
}

customElements.define('pca-plot', PcaPlot);
