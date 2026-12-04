// <overfit-boundary-plot>: a big network overfitting the toy problem, for the training neural networks post.
//
// Left: the 150 training points (blue class 0, orange class 1), the true border x2 = 0.8 sin(2 x1) dashed, and the
// network's predicted class as shading. Right: the training and validation loss against epoch, drawn up to the
// current epoch, with the lowest validation loss marked once it has passed. The epochs step through snapshots of
// one training run; the readout gives the epoch and the training and validation accuracy. The data come from
// figures/_export.py in that post (overfit-boundary-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the last epoch.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { OB } from './overfit-boundary-data.ts';

const W = 640;
const H = 270;
const STEP_MS = 1300;
const PAUSE = 2600;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const A = { x0: 30, x1: 310, y0: 14, y1: 224, xmin: -2, xmax: 2, ymin: -1.5, ymax: 1.5 };
const B = { x0: 380, x1: 620, y0: 14, y1: 224, xmax: 1500, ymax: 1.5 };
const [GX, GY] = OB.grid;
const N = OB.epochs.length;

const ax = (v: number) => A.x0 + ((v - A.xmin) / (A.xmax - A.xmin)) * (A.x1 - A.x0);
const ay = (v: number) => A.y1 - ((v - A.ymin) / (A.ymax - A.ymin)) * (A.y1 - A.y0);
const bx = (e: number) => B.x0 + (e / B.xmax) * (B.x1 - B.x0);
const by = (v: number) => B.y1 - (Math.min(v, B.ymax) / B.ymax) * (B.y1 - B.y0);

class OverfitBoundaryPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private cells: SVGRectElement[] = [];
  private tr!: SVGPathElement;
  private va!: SVGPathElement;
  private best!: SVGGElement;
  private shown = -1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });
    const text = (x: number, y: number, s: string, attrs: Record<string, string | number> = {}, parent: Element = svg) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      parent.append(t);
      return t;
    };

    const cw = (A.x1 - A.x0) / GX;
    const ch = (A.y1 - A.y0) / GY;
    for (let j = 0; j < GY; j++)
      for (let i = 0; i < GX; i++) {
        const r = el('rect', { x: (A.x0 + i * cw).toFixed(2), y: (A.y0 + j * ch).toFixed(2), width: (cw + 0.3).toFixed(2), height: (ch + 0.3).toFixed(2), 'fill-opacity': 0.22 });
        svg.append(r);
        this.cells.push(r);
      }
    const curve = Array.from({ length: 101 }, (_, k) => {
      const x = -2 + (4 * k) / 100;
      return `${k ? 'L' : 'M'}${ax(x).toFixed(1)},${ay(0.8 * Math.sin(2 * x)).toFixed(1)}`;
    }).join('');
    svg.append(el('path', { d: curve, fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }));
    const { x: px, y: py, c } = OB.points;
    px.forEach((v, k) => svg.append(el('circle', { cx: ax(v).toFixed(1), cy: ay(py[k]).toFixed(1), r: 3, fill: c[k] ? ORANGE : BLUE, stroke: 'white', 'stroke-width': 0.7 })));
    svg.append(el('rect', { x: A.x0, y: A.y0, width: A.x1 - A.x0, height: A.y1 - A.y0, fill: 'none', stroke: INK }));
    text((A.x0 + A.x1) / 2, A.y1 + 18, 'x₁', { fill: INK, 'font-size': 13 });
    text(A.x0 - 14, (A.y0 + A.y1) / 2 + 4, 'x₂', { fill: INK, 'font-size': 13 });

    svg.append(el('line', { x1: B.x0, y1: B.y1, x2: B.x1, y2: B.y1, stroke: INK }), el('line', { x1: B.x0, y1: B.y0, x2: B.x0, y2: B.y1, stroke: INK }));
    for (const e of [0, 500, 1000, 1500]) text(bx(e), B.y1 + 15, String(e));
    for (const v of [0, 0.5, 1, 1.5]) text(B.x0 - 6, by(v) + 4, String(v), { 'text-anchor': 'end' });
    text((B.x0 + B.x1) / 2, B.y1 + 32, 'epoch', { fill: INK, 'font-size': 13 });
    text(B.x0 - 34, (B.y0 + B.y1) / 2, 'loss', { fill: INK, 'font-size': 13, transform: `rotate(-90 ${B.x0 - 34} ${(B.y0 + B.y1) / 2})` });
    this.tr = el('path', { fill: 'none', stroke: BLUE, 'stroke-width': 2 });
    this.va = el('path', { fill: 'none', stroke: ORANGE, 'stroke-width': 2 });
    svg.append(this.tr, this.va);
    text(B.x0 + 14, B.y0 + 12, 'validation', { fill: ORANGE, 'text-anchor': 'start', 'font-weight': 600 });
    text(B.x0 + 14, B.y0 + 28, 'training', { fill: BLUE, 'text-anchor': 'start', 'font-weight': 600 });
    this.best = el('g', { visibility: 'hidden' });
    const bv = OB.vaLoss[Math.round(OB.best / OB.lossStride)];
    this.best.append(el('circle', { cx: bx(OB.best), cy: by(bv), r: 4, fill: ORANGE }));
    text(bx(OB.best) + 8, by(bv) + 18, `lowest, epoch ${OB.best}`, { 'text-anchor': 'start', fill: INK, 'font-size': 11 }, this.best);
    svg.append(this.best);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(N - 1);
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
    const g = OB.grids[i];
    this.cells.forEach((r, k) => r.setAttribute('fill', g[k] === '1' ? ORANGE : BLUE));
    const e = OB.epochs[i];
    const upto = Math.floor(e / OB.lossStride) + 1;
    const path = (vals: number[]) => vals.slice(0, upto).map((v, k) => `${k ? 'L' : 'M'}${bx(k * OB.lossStride).toFixed(1)},${by(v).toFixed(1)}`).join('');
    this.tr.setAttribute('d', path(OB.trLoss));
    this.va.setAttribute('d', path(OB.vaLoss));
    this.best.setAttribute('visibility', e >= OB.best ? 'visible' : 'hidden');
    this.readout.textContent = `epoch ${String(e).padStart(4, ' ')}   training accuracy ${(OB.trAcc[i] * 100).toFixed(1)} %   validation accuracy ${(OB.vaAcc[i] * 100).toFixed(1)} %`;
  }
}

customElements.define('overfit-boundary-plot', OverfitBoundaryPlot);
