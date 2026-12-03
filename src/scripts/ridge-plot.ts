// <ridge-plot>: a degree-15 polynomial fitted to the same 20 points with a ridge penalty of decreasing strength, for
// the regularization post.
//
// 20 training points (dark) and test points (faint) around the curve sin(3t) + 0.5t (dashed), with the ridge fit for
// the current λ in red. λ steps from 100 down to 0, holds, and starts over; the readout gives λ and the training and
// test errors. The data come from figures/_export.py in that post (ridge-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows λ = 0.01.

import { el, INK, MUTED, RED, animateWhileVisible } from './bowl3d.ts';
import { RIDGE } from './ridge-data.ts';

const W = 480;
const H = 340;
const STEP_MS = 1300;
const PAUSE = 2600;
const N = RIDGE.lams.length;
const L = { x0: 40, x1: 468, y0: 16, y1: 300, ymin: -2.2, ymax: 2.6 };
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

const lx = (t: number) => L.x0 + ((t + 1) / 2) * (L.x1 - L.x0);
const ly = (v: number) => L.y1 - ((v - L.ymin) / (L.ymax - L.ymin)) * (L.y1 - L.y0);
const curvePath = (vals: number[]) =>
  vals.map((v, i) => `${i ? 'L' : 'M'}${lx(-1 + (2 * i) / (vals.length - 1)).toFixed(1)},${ly(v).toFixed(1)}`).join('');
const fmtLam = (l: number) => (l === 0 || l >= 0.001 ? String(l) : `10${[...String(Math.round(Math.log10(l)))].map((c) => SUP[c]).join('')}`);

class RidgePlot extends HTMLElement {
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
    for (const v of [-1, 0, 1]) text(lx(v), L.y1 + 16, String(v).replace('-', '−'));
    for (const v of [-2, -1, 0, 1, 2]) text(L.x0 - 6, ly(v) + 4, String(v).replace('-', '−'), { 'text-anchor': 'end' });
    text((L.x0 + L.x1) / 2, H - 6, 't', { fill: INK, 'font-size': 14, 'font-style': 'italic' });
    const [tt, yt] = RIDGE.test;
    tt.forEach((t, i) => svg.append(el('circle', { cx: lx(t), cy: ly(yt[i]), r: 2, fill: MUTED, 'fill-opacity': 0.35 })));
    svg.append(el('path', { d: curvePath(RIDGE.truth), fill: 'none', stroke: MUTED, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }));
    const clip = el('clipPath', { id: 'ridge-clip' });
    clip.append(el('rect', { x: L.x0, y: L.y0, width: L.x1 - L.x0, height: L.y1 - L.y0 }));
    svg.append(clip);
    this.curve = el('path', { fill: 'none', stroke: RED, 'stroke-width': 2.5, 'clip-path': 'url(#ridge-clip)' });
    svg.append(this.curve);
    const [tr, yr] = RIDGE.train;
    tr.forEach((t, i) => svg.append(el('circle', { cx: lx(t), cy: ly(yr[i]), r: 4.5, fill: INK, stroke: 'white', 'stroke-width': 1 })));

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(RIDGE.lams.indexOf(0.01));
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
    this.curve.setAttribute('d', curvePath(RIDGE.curves[i]));
    const lam = fmtLam(RIDGE.lams[i]).padEnd(5, ' ');
    this.readout.textContent = `λ = ${lam}   training error ${RIDGE.trainErr[i].toFixed(3)}   test error ${RIDGE.testErr[i].toFixed(3)}`;
  }
}

customElements.define('ridge-plot', RidgePlot);
