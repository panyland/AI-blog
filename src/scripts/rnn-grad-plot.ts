// <rnn-grad-plot>: how much gradient reaches each time step, for the recurrent neural networks post.
//
// One or two rows of bars over the 51 steps of a sequence with a delay of 50: the size of the gradient of the loss with
// respect to the hidden state of a trained vanilla RNN (top) and with respect to the cell state of a trained LSTM
// (bottom, only with rows="both"), both relative to the last step, on a logarithmic axis. The bars appear from right to left, as the
// backward pass travels back through time; the readout gives the step and the two sizes. The data come from
// figures/_export.py in that post (rnn-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//   rows="rnn"      only the vanilla RNN row (default); rows="both" adds the LSTM row
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows all bars.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { RNN } from './rnn-data.ts';

const W = 640;
const ALL_ROWS = [
  { name: 'vanilla RNN, hidden state', vals: RNN.grad.rnn, colour: '#0072b2', y0: 24 },
  { name: 'LSTM, cell state', vals: RNN.grad.lstm, colour: '#d55e00', y0: 176 },
];
const N = ALL_ROWS[0].vals.length;
const L = { x0: 80, x1: 620, h: 110, lo: -12, hi: 2 };
const STEP_MS = 90;
const PAUSE = 3000;

const bx = (t: number) => L.x0 + (t / N) * (L.x1 - L.x0);
const fmtPow = (e: number) => (e === 0 ? '1' : `10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`);

class RnnGradPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private bars: SVGRectElement[][] = [];
  private shown = -1;
  private rows = ALL_ROWS;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.rows = this.getAttribute('rows') === 'both' ? ALL_ROWS : ALL_ROWS.slice(0, 1);
    const H = this.rows.length === 2 ? 330 : 178;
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
    const bw = (L.x1 - L.x0) / N - 1.5;
    for (const row of this.rows) {
      const yb = row.y0 + L.h;
      const ly = (v: number) => yb - ((Math.log10(Math.max(v, 1e-12)) - L.lo) / (L.hi - L.lo)) * L.h;
      text(L.x0, row.y0 - 8, row.name, { 'text-anchor': 'start', fill: row.colour, 'font-size': 13, 'font-weight': 600 });
      for (const e of [0, -4, -8, -12]) {
        const y = yb - ((e - L.lo) / (L.hi - L.lo)) * L.h;
        svg.append(el('line', { x1: L.x0, x2: L.x1, y1: y, y2: y, stroke: '#e3e8df' }));
        text(L.x0 - 6, y + 4, fmtPow(e), { 'text-anchor': 'end' });
      }
      svg.append(el('line', { x1: L.x0, x2: L.x1, y1: yb, y2: yb, stroke: INK }));
      const last = row.vals[N - 1];
      this.bars.push(row.vals.map((v, t) => {
        const y = ly(v / last);
        const r = el('rect', { x: bx(t) + 0.75, y, width: bw, height: Math.max(0, yb - y), fill: row.colour, visibility: 'hidden' });
        svg.append(r);
        return r;
      }));
    }
    for (const t of [0, 10, 20, 30, 40, 50]) text(bx(t) + bw / 2, H - 22, String(t));
    text((L.x0 + L.x1) / 2, H - 6, 'time step (the symbol is at step 0, the answer after step 50)', { fill: INK, 'font-size': 12 });
    text(16, H / 2 - 10, 'gradient size,', { fill: INK, 'font-size': 12, transform: `rotate(-90 16 ${H / 2 - 10})` });
    text(32, H / 2 - 10, 'relative to step 50', { fill: INK, 'font-size': 12, transform: `rotate(-90 32 ${H / 2 - 10})` });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(N - 1);
      return;
    }
    const loop = N * STEP_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const k = Math.min(N - 1, Math.floor((elapsed % loop) / STEP_MS));
      if (k !== this.shown) this.draw(k);
    });
  }

  /** Shows the bars for the last k + 1 steps. */
  private draw(k: number) {
    this.shown = k;
    const t0 = N - 1 - k;
    this.bars.forEach((row) => row.forEach((r, t) => r.setAttribute('visibility', t >= t0 ? 'visible' : 'hidden')));
    const rel = this.rows.map((row) => row.vals[t0] / row.vals[N - 1]);
    const f = (v: number) => (v >= 0.01 ? v.toFixed(2) : v.toExponential(0).replace('e-', ' × 10⁻').replace(/\d+$/, (d) => d.replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])));
    this.readout.textContent = `back at step ${String(t0).padStart(2, ' ')}   RNN ${f(rel[0])}` + (rel.length > 1 ? `   LSTM ${f(rel[1])}` : '');
  }
}

customElements.define('rnn-grad-plot', RnnGradPlot);
