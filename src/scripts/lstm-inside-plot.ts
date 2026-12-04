// <lstm-inside-plot>: one memory cell of a trained LSTM holding the first symbol, for the recurrent neural networks
// post.
//
// Four sequences that differ only in their first symbol (A, B, C or D) and share the same 20 steps of noise. Top:
// the value of one cell of the cell state over time, one line per sequence. Bottom: that cell's forget gate and
// input gate, averaged over the four sequences. The lines are drawn step by step; the readout gives the step and
// the gate values. The data are a real run of the trained LSTM from figures/_export.py in that post (rnn-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows all steps.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { RNN } from './rnn-data.ts';

const D = RNN.inside;
const T = D.c[0].length;
const W = 600;
const TAG_GAP = 14;
const H = 360;
const COLS = ['#0072b2', '#d55e00', '#a0478f', '#2b2e33'];
const SYM = ['A', 'B', 'C', 'D'];
const A = { x0: 60, x1: 540, y0: 24, y1: 184 };
const B = { y0: 230, y1: 310 };
const STEP_MS = 450;
const PAUSE = 3000;
const cmin = Math.min(...D.c.flat()) - 0.2;
const cmax = Math.max(...D.c.flat()) + 0.2;
const mean = (rows: number[][], t: number) => rows.reduce((s, r) => s + r[t], 0) / rows.length;

const px = (t: number) => A.x0 + (t / (T - 1)) * (A.x1 - A.x0);
const cy = (v: number) => A.y1 - ((v - cmin) / (cmax - cmin)) * (A.y1 - A.y0);
const gy = (v: number) => B.y1 - v * (B.y1 - B.y0);

class LstmInsidePlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private lines: SVGPathElement[] = [];
  private tags: SVGTextElement[] = [];
  private fLine!: SVGPathElement;
  private iLine!: SVGPathElement;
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
      return t;
    };

    text(A.x0, A.y0 - 8, 'one cell of the cell state', { 'text-anchor': 'start', fill: INK, 'font-size': 13, 'font-weight': 600 });
    svg.append(el('line', { x1: A.x0, x2: A.x1, y1: cy(0), y2: cy(0), stroke: '#c9cfc5', 'stroke-dasharray': '3 3' }));
    svg.append(el('line', { x1: A.x0, x2: A.x0, y1: A.y0, y2: A.y1, stroke: INK }));
    text(A.x0 - 6, cy(0) + 4, '0', { 'text-anchor': 'end' });
    D.c.forEach((_, s) => {
      const p = el('path', { fill: 'none', stroke: COLS[s], 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
      svg.append(p);
      this.lines.push(p);
      this.tags.push(text(0, 0, SYM[s], { 'text-anchor': 'start', fill: COLS[s], 'font-size': 12, 'font-weight': 600 }));
    });

    text(A.x0, B.y0 - 10, 'its gates, between 0 and 1', { 'text-anchor': 'start', fill: INK, 'font-size': 13, 'font-weight': 600 });
    svg.append(el('line', { x1: A.x0, x2: A.x1, y1: B.y1, y2: B.y1, stroke: INK }), el('line', { x1: A.x0, x2: A.x0, y1: B.y0, y2: B.y1, stroke: INK }));
    for (const v of [0, 1]) text(A.x0 - 6, gy(v) + 4, String(v), { 'text-anchor': 'end' });
    this.fLine = el('path', { fill: 'none', stroke: '#0072b2', 'stroke-width': 2.2 });
    this.iLine = el('path', { fill: 'none', stroke: '#d55e00', 'stroke-width': 2.2, 'stroke-dasharray': '5 3' });
    svg.append(this.fLine, this.iLine);
    text(A.x1 + 4, gy(mean(D.f, T - 1)) + 4, 'forget', { 'text-anchor': 'start', fill: '#0072b2', 'font-size': 12, 'font-weight': 600 });
    text(A.x1 + 4, gy(mean(D.i, T - 1)) + 16, 'input', { 'text-anchor': 'start', fill: '#d55e00', 'font-size': 12, 'font-weight': 600 });
    for (const t of [0, 5, 10, 15, 20]) text(px(t), B.y1 + 16, String(t));
    text((A.x0 + A.x1) / 2, H - 8, 'time step (symbol at step 0, then noise)', { fill: INK, 'font-size': 12 });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(T - 1);
      return;
    }
    const loop = T * STEP_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const t = Math.min(T - 1, Math.floor((elapsed % loop) / STEP_MS));
      if (t !== this.shown) this.draw(t);
    });
  }

  private draw(t: number) {
    this.shown = t;
    const path = (vals: number[], y: (v: number) => number) =>
      vals.slice(0, t + 1).map((v, k) => `${k ? 'L' : 'M'}${px(k).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const ys = D.c.map((vals) => cy(vals[t]) + 4);
    const order = ys.map((_, s) => s).sort((a, b) => ys[a] - ys[b]);
    for (let k = 1; k < order.length; k++) ys[order[k]] = Math.max(ys[order[k]], ys[order[k - 1]] + TAG_GAP);
    D.c.forEach((vals, s) => {
      this.lines[s].setAttribute('d', path(vals, cy));
      this.tags[s].setAttribute('x', String(px(t) + 6));
      this.tags[s].setAttribute('y', String(ys[s]));
      this.tags[s].setAttribute('visibility', t === T - 1 ? 'visible' : 'hidden');
    });
    const f = D.f[0].map((_, k) => mean(D.f, k));
    const i = D.i[0].map((_, k) => mean(D.i, k));
    this.fLine.setAttribute('d', path(f, gy));
    this.iLine.setAttribute('d', path(i, gy));
    this.readout.textContent = `step ${String(t).padStart(2, ' ')} (${t === 0 ? 'symbol' : 'noise'})   forget gate ${f[t].toFixed(2)}   input gate ${i[t].toFixed(2)}`;
  }
}

customElements.define('lstm-inside-plot', LstmInsidePlot);
