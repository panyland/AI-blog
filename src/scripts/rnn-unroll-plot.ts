// <rnn-unroll-plot>: a recurrent network reading a sequence one step at a time, for the recurrent neural networks
// post.
//
// One column per time step. At the bottom, the input x_t as a strip of 8 cells (the one-hot symbol at step 0, noise
// after that); in the middle, the RNN cell, the same weights in every column; at the top, the hidden state h_t as a
// strip of 16 cells, coloured by value. An arrow carries h from each column to the next. The columns appear one by
// one, and after the last step the output layer turns the final h into probabilities for A, B, C and D. The sizes
// of every vector and weight matrix are labelled on the left. The data are a real run of the trained network from
// figures/_export.py in that post (rnn-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the whole sequence.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { RNN } from './rnn-data.ts';

const U = RNN.unroll;
const T = U.x.length;
const W = 720;
const H = 330;
const X0 = 170;
const COL = 74;
const CELL = 9;
const Y_H = 30;
const Y_BOX = 196;
const Y_X = 246;
const STEP_MS = 1300;
const PAUSE = 3200;
const POS = '#d55e00';
const NEG = '#0072b2';
const SYM = ['A', 'B', 'C', 'D'];

const colour = (v: number, scale: number) => {
  const a = Math.min(1, Math.abs(v) / scale);
  return { fill: v >= 0 ? POS : NEG, opacity: a.toFixed(2) };
};

class RnnUnrollPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private cols: SVGGElement[] = [];
  private out!: SVGGElement;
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
      const t = el('text', { x, y, fill: INK, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      parent.append(t);
      return t;
    };

    const left = (y: number, a: string, b: string) => {
      text(10, y, a, { 'text-anchor': 'start', 'font-size': 13, 'font-weight': 600 });
      text(10, y + 16, b, { 'text-anchor': 'start', 'font-size': 11, fill: MUTED });
    };
    left(Y_H + 60, 'hidden state hₜ', '16 numbers');
    left(Y_BOX - 4, 'RNN cell', 'Wₓ: 16 × 8, Wₕ: 16 × 16');
    text(10, Y_BOX + 28, 'the same at every step', { 'text-anchor': 'start', 'font-size': 11, fill: MUTED });
    left(Y_X + 30, 'input xₜ', '8 numbers');

    for (let t = 0; t < T; t++) {
      const g = el('g', { opacity: 0 });
      const cx = X0 + t * COL;
      U.h[t].forEach((v, k) => {
        const c = colour(v, 1);
        g.append(el('rect', { x: cx - CELL / 2, y: Y_H + k * CELL, width: CELL, height: CELL, fill: c.fill, 'fill-opacity': c.opacity, stroke: '#c9cfc5', 'stroke-width': 0.6 }));
      });
      g.append(el('line', { x1: cx, y1: Y_BOX - 16, x2: cx, y2: Y_H + 16 * CELL + 4, stroke: INK, 'stroke-width': 1.2, 'marker-end': 'url(#rnn-arrow)' }));
      g.append(el('rect', { x: cx - 22, y: Y_BOX - 16, width: 44, height: 32, rx: 6, fill: '#dce6f2', stroke: INK, 'stroke-width': 1.2 }));
      text(cx, Y_BOX + 4, 'tanh', { 'font-size': 11 }, g);
      g.append(el('line', { x1: cx, y1: Y_X - 4, x2: cx, y2: Y_BOX + 18, stroke: INK, 'stroke-width': 1.2, 'marker-end': 'url(#rnn-arrow)' }));
      U.x[t].forEach((v, k) => {
        const c = colour(v, t === 0 ? 1 : 2);
        g.append(el('rect', { x: cx - CELL / 2, y: Y_X + k * CELL, width: CELL, height: CELL, fill: c.fill, 'fill-opacity': c.opacity, stroke: '#c9cfc5', 'stroke-width': 0.6 }));
      });
      text(cx, H - 2, t === 0 ? `t = 0: ${SYM[U.first]}` : `t = ${t}: noise`, { 'font-size': 11, fill: MUTED }, g);
      if (t > 0) g.append(el('line', { x1: cx - COL + 22, y1: Y_BOX, x2: cx - 24, y2: Y_BOX, stroke: INK, 'stroke-width': 1.4, 'marker-end': 'url(#rnn-arrow)' }));
      if (t > 0) text(cx - COL / 2, Y_BOX - 6, `h${'₀₁₂₃₄₅₆₇₈₉'[t - 1]}`, { 'font-size': 10, fill: MUTED }, g);
      svg.append(g);
      this.cols.push(g);
    }
    const defs = el('defs');
    const mk = el('marker', { id: 'rnn-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' });
    mk.append(el('path', { d: 'M0,0 L10,5 L0,10 z', fill: INK }));
    defs.append(mk);
    svg.append(defs);

    this.out = el('g', { opacity: 0 });
    const ox = X0 + (T - 1) * COL + 50;
    this.out.append(el('line', { x1: ox - 30, y1: Y_H + 8 * CELL, x2: ox - 4, y2: Y_H + 8 * CELL, stroke: INK, 'stroke-width': 1.4, 'marker-end': 'url(#rnn-arrow)' }));
    text(ox + 52, Y_H - 10, 'output, 4 numbers', { 'font-size': 12, 'font-weight': 600 }, this.out);
    U.prob.forEach((v, k) => {
      const y = Y_H + 20 + k * 26;
      text(ox + 8, y + 4, SYM[k], { 'font-size': 12 }, this.out);
      this.out.append(el('rect', { x: ox + 18, y: y - 8, width: Math.max(1, v * 60), height: 14, fill: k === U.first ? POS : '#c9cfc5' }));
      text(ox + 22 + Math.max(1, v * 60), y + 4, `${(v * 100).toFixed(0)} %`, { 'font-size': 11, 'text-anchor': 'start', fill: MUTED }, this.out);
    });
    text(ox + 52, Y_H + 132, 'softmax of Wᵧ hₜ', { 'font-size': 11, fill: MUTED }, this.out);
    text(ox + 52, Y_H + 146, 'Wᵧ: 4 × 16', { 'font-size': 11, fill: MUTED }, this.out);
    svg.append(this.out);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(T);
      return;
    }
    const loop = (T + 1) * STEP_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const i = Math.min(T, Math.floor((elapsed % loop) / STEP_MS));
      if (i !== this.shown) this.draw(i);
    });
  }

  private draw(i: number) {
    this.shown = i;
    this.cols.forEach((g, t) => g.setAttribute('opacity', t <= i ? '1' : '0'));
    this.out.setAttribute('opacity', i >= T ? '1' : '0');
    this.readout.textContent = i >= T
      ? `after the last step: the network says ${SYM[U.prob.indexOf(Math.max(...U.prob))]}`
      : i === 0 ? `step 0: reads the symbol ${SYM[U.first]}` : `step ${i}: reads noise, updates h from h${'₀₁₂₃₄₅₆₇₈₉'[i - 1]} and xₜ`;
  }
}

customElements.define('rnn-unroll-plot', RnnUnrollPlot);
