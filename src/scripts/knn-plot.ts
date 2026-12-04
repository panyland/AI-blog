// <knn-plot>: k-nearest-neighbour regression of house price on size, for the k-nearest neighbors post.
//
// 60 training houses (dark) and test houses (faint), with the prediction for the current k in red: the average price
// of the k houses closest in size. k steps from 1 up to 60, holds, and starts over; the readout gives k and the
// training and test RMSE. The data come from figures/_export.py in that post (knn-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows k = 8.

import { el, INK, MUTED, RED, animateWhileVisible } from './bowl3d.ts';
import { KNN } from './knn-data.ts';

const W = 480;
const H = 340;
const STEP_MS = 1300;
const PAUSE = 2600;
const N = KNN.ks.length;
const L = { x0: 48, x1: 468, y0: 16, y1: 296, xmin: 40, xmax: 180, ymin: 0, ymax: 500 };
const [G0, G1, GN] = KNN.grid;

const lx = (s: number) => L.x0 + ((s - L.xmin) / (L.xmax - L.xmin)) * (L.x1 - L.x0);
const ly = (v: number) => L.y1 - ((v - L.ymin) / (L.ymax - L.ymin)) * (L.y1 - L.y0);
const curvePath = (vals: number[]) =>
  vals.map((v, i) => `${i ? 'L' : 'M'}${lx(G0 + ((G1 - G0) * i) / (GN - 1)).toFixed(1)},${ly(v).toFixed(1)}`).join('');

class KnnPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private curve!: SVGPathElement;
  private shown = -1;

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

    svg.append(el('line', { x1: L.x0, y1: L.y1, x2: L.x1, y2: L.y1, stroke: INK }), el('line', { x1: L.x0, y1: L.y0, x2: L.x0, y2: L.y1, stroke: INK }));
    for (const v of [40, 80, 120, 160]) text(lx(v), L.y1 + 16, String(v));
    for (const v of [0, 100, 200, 300, 400, 500]) text(L.x0 - 6, ly(v) + 4, String(v), { 'text-anchor': 'end' });
    text((L.x0 + L.x1) / 2, H - 6, 'size (m²)', { fill: INK, 'font-size': 13 });
    text(14, (L.y0 + L.y1) / 2, 'price (k€)', { fill: INK, 'font-size': 13, transform: `rotate(-90 14 ${(L.y0 + L.y1) / 2})` });
    const [st, pt] = KNN.test;
    st.forEach((s, i) => svg.append(el('circle', { cx: lx(s), cy: ly(pt[i]), r: 2, fill: MUTED, 'fill-opacity': 0.35 })));
    this.curve = el('path', { fill: 'none', stroke: RED, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    svg.append(this.curve);
    const [sr, pr] = KNN.train;
    sr.forEach((s, i) => svg.append(el('circle', { cx: lx(s), cy: ly(pr[i]), r: 4.5, fill: INK, stroke: 'white', 'stroke-width': 1 })));

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(KNN.ks.indexOf(8));
      return;
    }
    this.draw(0);
    const loop = N * STEP_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const i = Math.min(N - 1, Math.floor((elapsed % loop) / STEP_MS));
      if (i !== this.shown) this.draw(i);
    });
  }

  private draw(i: number) {
    this.shown = i;
    this.curve.setAttribute('d', curvePath(KNN.curves[i]));
    const k = String(KNN.ks[i]).padEnd(2, ' ');
    this.readout.textContent = `k = ${k}   training error ${KNN.trainErr[i].toFixed(1)}   test error ${KNN.testErr[i].toFixed(1)}`;
  }
}

customElements.define('knn-plot', KnnPlot);
