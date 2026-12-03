// <bias-variance-plot>: polynomials of growing degree, each fitted to many different training sets, for the
// bias-variance post.
//
// 10 fits of the current degree, each to its own random training set of 20 points (faint red), their average over
// 500 sets (blue) and the true curve sin(3t) + 0.5t (dashed). The readout gives bias² and variance. The degree steps
// from 1 to 15, holds, and starts over. The data come from figures/_export.py in that post (bias-variance-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows degree 15.

import { el, INK, MUTED, RED, BLUE, animateWhileVisible } from './bowl3d.ts';
import { BV } from './bias-variance-data.ts';

const W = 480;
const H = 340;
const STEP_MS = 1100;
const PAUSE = 2600;
const N = BV.mean.length;
const L = { x0: 40, x1: 468, y0: 16, y1: 300, ymin: -2.2, ymax: 2.6 };

const lx = (t: number) => L.x0 + ((t + 1) / 2) * (L.x1 - L.x0);
const ly = (v: number) => L.y1 - ((v - L.ymin) / (L.ymax - L.ymin)) * (L.y1 - L.y0);
const curvePath = (vals: number[]) =>
  vals.map((v, i) => `${i ? 'L' : 'M'}${lx(-1 + (2 * i) / (vals.length - 1)).toFixed(1)},${ly(v).toFixed(1)}`).join('');

class BiasVariancePlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private fits!: SVGGElement;
  private mean!: SVGPathElement;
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

    svg.append(el('line', { x1: L.x0, y1: L.y1, x2: L.x1, y2: L.y1, stroke: INK }), el('line', { x1: L.x0, y1: L.y0, x2: L.x0, y2: L.y1, stroke: INK }));
    for (const v of [-1, 0, 1]) text(lx(v), L.y1 + 16, String(v).replace('-', '−'));
    for (const v of [-2, -1, 0, 1, 2]) text(L.x0 - 6, ly(v) + 4, String(v).replace('-', '−'), { 'text-anchor': 'end' });
    text((L.x0 + L.x1) / 2, H - 6, 't', { fill: INK, 'font-size': 14, 'font-style': 'italic' });
    const clip = el('clipPath', { id: 'bv-clip' });
    clip.append(el('rect', { x: L.x0, y: L.y0, width: L.x1 - L.x0, height: L.y1 - L.y0 }));
    svg.append(clip);
    this.fits = el('g', { 'clip-path': 'url(#bv-clip)' });
    this.mean = el('path', { fill: 'none', stroke: BLUE, 'stroke-width': 3, 'clip-path': 'url(#bv-clip)' });
    svg.append(this.fits);
    svg.append(el('path', { d: curvePath(BV.truth), fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));
    svg.append(this.mean);
    text(L.x0 + 8, L.y0 + 10, 'one fit per training set', { fill: RED, 'text-anchor': 'start' });
    text(L.x0 + 8, L.y0 + 26, 'average fit', { fill: BLUE, 'text-anchor': 'start' });
    text(L.x0 + 8, L.y0 + 42, 'true curve', { fill: INK, 'text-anchor': 'start' });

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
    this.fits.replaceChildren(
      ...BV.fits[d - 1].map((c) => el('path', { d: curvePath(c), fill: 'none', stroke: RED, 'stroke-width': 1.4, 'stroke-opacity': 0.5 })),
    );
    this.mean.setAttribute('d', curvePath(BV.mean[d - 1]));
    this.readout.textContent = `degree ${String(d).padStart(2, ' ')}   bias² ${BV.bias2[d - 1].toFixed(3)}   variance ${BV.var[d - 1].toFixed(3)}`;
  }
}

customElements.define('bias-variance-plot', BiasVariancePlot);
