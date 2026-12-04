// <boost-plot>: gradient boosting with small trees, for the random forests and boosting post.
//
// Top: 120 days of electricity demand against outdoor temperature (dark) with test days (faint), and the boosted
// prediction after m trees in red (the previous frame's prediction faint). Bottom: the residuals that tree m was fitted
// to, what the first m − 1 trees still got wrong, with tree m's step-shaped fit in blue. Each tree is added at a
// learning rate of 0.1. m steps from 1 to 1000, holds, and starts over; the readout gives m and the training and test
// RMSE. The data come from figures/_export.py in that post (boost-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows m = 47.

import { el, INK, MUTED, RED, BLUE, animateWhileVisible } from './bowl3d.ts';
import { BOOST } from './boost-data.ts';

const W = 480;
const H = 470;
const STEP_MS = 1400;
const PAUSE = 2600;
const N = BOOST.frames.length;
const X = { x0: 52, x1: 468, min: -15, max: 35 };
const TOP = { y0: 14, y1: 230, min: 30, max: 190 };
const BOT = { y0: 284, y1: 430, min: -50, max: 100 };
const [G0, G1, GN] = BOOST.grid;

const lx = (t: number) => X.x0 + ((t - X.min) / (X.max - X.min)) * (X.x1 - X.x0);
const ty = (v: number) => TOP.y1 - ((v - TOP.min) / (TOP.max - TOP.min)) * (TOP.y1 - TOP.y0);
const byy = (v: number) => BOT.y1 - ((v - BOT.min) / (BOT.max - BOT.min)) * (BOT.y1 - BOT.y0);
const path = (vals: number[], fy: (v: number) => number) =>
  vals.map((v, i) => `${i ? 'L' : 'M'}${lx(G0 + ((G1 - G0) * i) / (GN - 1)).toFixed(1)},${fy(v).toFixed(1)}`).join('');

class BoostPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private prev!: SVGPathElement;
  private curve!: SVGPathElement;
  private fit!: SVGPathElement;
  private resid: SVGCircleElement[] = [];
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
      const t = el('text', { x, y, fill: MUTED, 'font-size': 11, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      svg.append(t);
    };
    const minus = (v: number) => String(v).replace('-', '−');

    // Top panel: demand.
    svg.append(el('line', { x1: X.x0, y1: TOP.y1, x2: X.x1, y2: TOP.y1, stroke: INK }), el('line', { x1: X.x0, y1: TOP.y0, x2: X.x0, y2: TOP.y1, stroke: INK }));
    for (const v of [50, 100, 150]) text(X.x0 - 6, ty(v) + 4, String(v), { 'text-anchor': 'end' });
    for (const v of [-10, 0, 10, 20, 30]) text(lx(v), TOP.y1 + 14, `${minus(v)} °C`);
    text(14, (TOP.y0 + TOP.y1) / 2, 'demand (GWh)', { fill: INK, 'font-size': 12, transform: `rotate(-90 14 ${(TOP.y0 + TOP.y1) / 2})` });
    const [tt, dt] = BOOST.test;
    tt.forEach((t, i) => svg.append(el('circle', { cx: lx(t), cy: ty(dt[i]), r: 1.8, fill: MUTED, 'fill-opacity': 0.3 })));
    const [tr, dr] = BOOST.train;
    tr.forEach((t, i) => svg.append(el('circle', { cx: lx(t), cy: ty(dr[i]), r: 3.4, fill: INK, stroke: 'white', 'stroke-width': 0.8 })));
    this.prev = el('path', { fill: 'none', stroke: RED, 'stroke-width': 2, 'stroke-opacity': 0.3 });
    this.curve = el('path', { fill: 'none', stroke: RED, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    svg.append(this.prev, this.curve);

    // Bottom panel: residuals and the new tree.
    text(X.x0, BOT.y0 - 10, 'what is still wrong (residuals), and the new tree fitted to it', { fill: INK, 'font-size': 12, 'text-anchor': 'start' });
    svg.append(el('line', { x1: X.x0, y1: byy(0), x2: X.x1, y2: byy(0), stroke: MUTED, 'stroke-dasharray': '3 3' }));
    svg.append(el('line', { x1: X.x0, y1: BOT.y0, x2: X.x0, y2: BOT.y1, stroke: INK }));
    for (const v of [-50, 0, 50, 100]) text(X.x0 - 6, byy(v) + 4, minus(v), { 'text-anchor': 'end' });
    text(14, (BOT.y0 + BOT.y1) / 2, 'residual (GWh)', { fill: INK, 'font-size': 12, transform: `rotate(-90 14 ${(BOT.y0 + BOT.y1) / 2})` });
    text((X.x0 + X.x1) / 2, H - 8, 'outdoor temperature', { fill: INK, 'font-size': 12 });
    for (const v of [-10, 0, 10, 20, 30]) text(lx(v), BOT.y1 + 14, `${minus(v)} °C`);
    this.resid = tr.map((t) => {
      const c = el('circle', { cx: lx(t), cy: byy(0), r: 3, fill: INK, 'fill-opacity': 0.75 });
      svg.append(c);
      return c;
    });
    this.fit = el('path', { fill: 'none', stroke: BLUE, 'stroke-width': 2.5 });
    svg.append(this.fit);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(BOOST.frames.findIndex((f) => f.m === 47));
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
    const f = BOOST.frames[i];
    const before = i === 0 ? new Array(GN).fill(BOOST.start) : BOOST.frames[i - 1].pred;
    this.prev.setAttribute('d', path(before, ty));
    this.curve.setAttribute('d', path(f.pred, ty));
    this.fit.setAttribute('d', path(f.fit, byy));
    f.resid.forEach((r, j) => this.resid[j].setAttribute('cy', byy(Math.max(BOT.min, Math.min(BOT.max, r))).toFixed(1)));
    const m = String(f.m).padEnd(4, ' ');
    this.readout.textContent = `trees ${m}  training error ${f.trainErr.toFixed(1).padStart(4, ' ')}   test error ${f.testErr.toFixed(1).padStart(4, ' ')}`;
  }
}

customElements.define('boost-plot', BoostPlot);
