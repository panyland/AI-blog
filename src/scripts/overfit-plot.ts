// <overfit-plot>: polynomials of growing degree fitted to the same 20 points, for the overfitting post.
//
// Left: 20 training points (dark) and test points (faint) around the curve sin(3t) + 0.5t, with the least-squares
// polynomial of the current degree in red. Right: training error (dark) and test error (red) against the degree, on a
// log scale, filled in one degree at a time, with the noise variance 0.09 as a dashed floor. The degree steps from 1
// to 15, holds, and starts over. The data and fits come from figures/_export.py in that post (overfit-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows degree 15 with all errors.

import { el, INK, MUTED, RED, animateWhileVisible } from './bowl3d.ts';
import { OVERFIT } from './overfit-data.ts';

const W = 640;
const H = 340;
const STEP_MS = 1100;
const PAUSE = 2600;
const N = OVERFIT.curves.length;
const L = { x0: 40, x1: 372, y0: 16, y1: 300, ymin: -2.2, ymax: 2.6 };
const R = { x0: 432, x1: 628, y0: 16, y1: 300, emin: 0.008, emax: 4 };

const lx = (t: number) => L.x0 + ((t + 1) / 2) * (L.x1 - L.x0);
const ly = (v: number) => L.y1 - ((v - L.ymin) / (L.ymax - L.ymin)) * (L.y1 - L.y0);
const rx = (d: number) => R.x0 + ((d - 1) / (N - 1)) * (R.x1 - R.x0);
const ry = (e: number) => R.y1 - (Math.log(e / R.emin) / Math.log(R.emax / R.emin)) * (R.y1 - R.y0);
const pathOf = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');

class OverfitPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private curve!: SVGPathElement;
  private trainLine!: SVGPathElement;
  private testLine!: SVGPathElement;
  private dots!: SVGGElement;
  private shown = 0;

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
    };

    // Left panel: axes, test points, true curve, training points, fitted curve.
    svg.append(el('line', { x1: L.x0, y1: L.y1, x2: L.x1, y2: L.y1, stroke: INK }), el('line', { x1: L.x0, y1: L.y0, x2: L.x0, y2: L.y1, stroke: INK }));
    for (const v of [-1, 0, 1]) text(lx(v), L.y1 + 16, String(v).replace('-', '−'));
    for (const v of [-2, -1, 0, 1, 2]) text(L.x0 - 6, ly(v) + 4, String(v).replace('-', '−'), { 'text-anchor': 'end' });
    text((L.x0 + L.x1) / 2, H - 6, 't', { fill: INK, 'font-size': 14, 'font-style': 'italic' });
    const [tt, yt] = OVERFIT.test;
    tt.forEach((t, i) => svg.append(el('circle', { cx: lx(t), cy: ly(yt[i]), r: 2, fill: MUTED, 'fill-opacity': 0.35 })));
    const grid = OVERFIT.truth.map((_, i) => -1 + (2 * i) / (OVERFIT.truth.length - 1));
    svg.append(el('path', { d: pathOf(grid.map((t, i) => [lx(t), ly(OVERFIT.truth[i])])), fill: 'none', stroke: MUTED, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }));
    const clip = el('clipPath', { id: 'overfit-clip' });
    clip.append(el('rect', { x: L.x0, y: L.y0, width: L.x1 - L.x0, height: L.y1 - L.y0 }));
    svg.append(clip);
    this.curve = el('path', { fill: 'none', stroke: RED, 'stroke-width': 2.5, 'clip-path': 'url(#overfit-clip)' });
    svg.append(this.curve);
    const [tr, yr] = OVERFIT.train;
    tr.forEach((t, i) => svg.append(el('circle', { cx: lx(t), cy: ly(yr[i]), r: 4.5, fill: INK, stroke: 'white', 'stroke-width': 1 })));

    // Right panel: error against degree, log scale.
    svg.append(el('line', { x1: R.x0, y1: R.y1, x2: R.x1, y2: R.y1, stroke: INK }), el('line', { x1: R.x0, y1: R.y0, x2: R.x0, y2: R.y1, stroke: INK }));
    for (const d of [1, 5, 10, 15]) text(rx(d), R.y1 + 16, String(d));
    for (const e of [0.01, 0.03, 0.1, 0.3, 1, 3]) text(R.x0 - 6, ry(e) + 4, String(e), { 'text-anchor': 'end' });
    text((R.x0 + R.x1) / 2, H - 6, 'degree', { fill: INK, 'font-size': 13 });
    svg.append(el('line', { x1: R.x0, y1: ry(0.09), x2: R.x1, y2: ry(0.09), stroke: MUTED, 'stroke-dasharray': '4 4' }));
    text(R.x1, ry(0.09) + 14, 'noise 0.09', { 'text-anchor': 'end', 'font-size': 11 });
    text(R.x0 + 8, R.y0 + 10, 'test error', { fill: RED, 'text-anchor': 'start' });
    text(R.x0 + 8, R.y0 + 26, 'training error', { fill: INK, 'text-anchor': 'start' });
    this.trainLine = el('path', { fill: 'none', stroke: INK, 'stroke-width': 2 });
    this.testLine = el('path', { fill: 'none', stroke: RED, 'stroke-width': 2 });
    this.dots = el('g');
    svg.append(this.trainLine, this.testLine, this.dots);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(N);
      return;
    }
    this.draw(1);
    const loop = N * STEP_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const d = Math.min(N, Math.floor((elapsed % loop) / STEP_MS) + 1);
      if (d !== this.shown) this.draw(d);
    });
  }

  private draw(d: number) {
    this.shown = d;
    const grid = OVERFIT.curves[d - 1].map((_, i, a) => -1 + (2 * i) / (a.length - 1));
    this.curve.setAttribute('d', pathOf(grid.map((t, i) => [lx(t), ly(OVERFIT.curves[d - 1][i])])));
    const upto = (errs: number[]) => errs.slice(0, d).map((e, i) => [rx(i + 1), ry(Math.min(e, R.emax))] as [number, number]);
    this.trainLine.setAttribute('d', pathOf(upto(OVERFIT.trainErr)));
    this.testLine.setAttribute('d', pathOf(upto(OVERFIT.testErr)));
    this.dots.replaceChildren(
      ...upto(OVERFIT.trainErr).map(([x, y]) => el('circle', { cx: x, cy: y, r: 3, fill: INK })),
      ...upto(OVERFIT.testErr).map(([x, y]) => el('circle', { cx: x, cy: y, r: 3, fill: RED })),
    );
    const tr = OVERFIT.trainErr[d - 1].toFixed(3), te = OVERFIT.testErr[d - 1].toFixed(3);
    this.readout.textContent = `degree ${String(d).padStart(2, ' ')} (${d + 1} parameters)   training error ${tr}   test error ${te}`;
  }
}

customElements.define('overfit-plot', OverfitPlot);
