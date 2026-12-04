// <channels-plot>: a convolution over an input with 3 channels and 2 filters, for the convolutional neural networks
// post.
//
// Top left: the three 5×5 channels of the input side by side, with the 3×3 window on the same spot in each. Below
// each channel: the matching 3×3 slice of the current filter, and the sum of its nine products with the patch. The
// line below adds the three channel sums and the bias. Right: the 3×3×2 output, one 3×3 map per filter, filled in
// one cell per position. Filter 1 slides over all nine positions, then filter 2. The readout names the filter and
// the position. Everything is computed here.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the full output.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const X = [
  [[1, 0, 2, 1, 0], [0, 1, 1, 2, 1], [2, 1, 0, 1, 0], [1, 2, 1, 0, 2], [0, 1, 2, 1, 1]],
  [[0, 1, 1, 0, 2], [1, 0, 2, 1, 0], [1, 1, 1, 0, 1], [2, 0, 1, 1, 0], [1, 2, 0, 1, 1]],
  [[2, 1, 0, 1, 1], [1, 2, 1, 0, 0], [0, 1, 2, 1, 2], [1, 0, 1, 2, 1], [2, 1, 0, 0, 1]],
];
const F = [
  { w: [[[1, 0, -1], [1, 0, -1], [1, 0, -1]], [[0, 1, 0], [1, -1, 1], [0, 1, 0]], [[-1, -1, -1], [0, 0, 0], [1, 1, 1]]], b: 0 },
  { w: [[[0, 0, 0], [0, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, 1, 0], [0, 0, 0]]], b: 1 },
];
const part = (f: number, ch: number, r: number, c: number) =>
  F[f].w[ch].reduce((s, row, i) => s + row.reduce((t, k, j) => t + k * X[ch][r + i][c + j], 0), 0);
const OUTV = F.map((_, f) => Array.from({ length: 9 }, (_, p) => {
  const r = Math.floor(p / 3), c = p % 3;
  return [0, 1, 2].reduce((s, ch) => s + part(f, ch, r, c), F[f].b);
}));

const W = 700;
const H = 330;
const CI = 20;
const CO = 28;
const INX = [20, 145, 270];
const INY = 52;
const FY = 206;
const OX = [462, 582];
const OY = 78;
const SLOW = 3;
const SLOW_MS = 1500;
const FAST_MS = 650;
const PAUSE = 2600;
const POS = '#d55e00';
const NEG = '#0072b2';
const fmt = (v: number) => (v < 0 ? `−${-v}` : String(v));
const paren = (v: number) => (v < 0 ? `(−${-v})` : String(v));

class ChannelsPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private wins: SVGRectElement[] = [];
  private fText: SVGTextElement[][] = [];
  private fCells: SVGRectElement[][] = [];
  private fTitle: SVGTextElement[] = [];
  private partText: SVGTextElement[] = [];
  private total!: SVGTextElement;
  private oCells: SVGRectElement[][] = [];
  private oText: SVGTextElement[][] = [];
  private oBox!: SVGRectElement;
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
      const t = el('text', { x, y, fill: INK, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      svg.append(t);
      return t;
    };
    const cell = (x: number, y: number, s: number, fill = '#ffffff') => {
      const r = el('rect', { x, y, width: s, height: s, fill, stroke: '#c9cfc5', 'stroke-width': 1 });
      svg.append(r);
      return r;
    };

    text(INX[1] + 2.5 * CI, 16, 'input, 5 × 5 × 3', { 'font-size': 14, 'font-weight': 600 });
    X.forEach((ch, k) => {
      text(INX[k] + 2.5 * CI, INY - 8, `channel ${k + 1}`, { 'font-size': 12, fill: MUTED });
      ch.forEach((row, r) => row.forEach((v, c) => {
        cell(INX[k] + c * CI, INY + r * CI, CI, ['#ffffff', '#e4e8e1', '#c3cabf'][v]);
        text(INX[k] + c * CI + CI / 2, INY + r * CI + CI / 2 + 4, String(v), { 'font-size': 11 });
      }));
      const w = el('rect', { width: 3 * CI, height: 3 * CI, fill: 'none', stroke: POS, 'stroke-width': 2.5, rx: 2 });
      this.wins.push(w);
    });

    [0, 1, 2].forEach((k) => {
      const fx = INX[k] + CI;
      this.fTitle.push(text(fx + 1.5 * CI, FY - 8, '', { 'font-size': 12, fill: MUTED }));
      const cells: SVGRectElement[] = [];
      const texts: SVGTextElement[] = [];
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++) {
          cells.push(cell(fx + c * CI, FY + r * CI, CI));
          texts.push(text(fx + c * CI + CI / 2, FY + r * CI + CI / 2 + 4, '', { 'font-size': 11 }));
        }
      this.fCells.push(cells);
      this.fText.push(texts);
      this.partText.push(text(fx + 1.5 * CI, FY + 3 * CI + 18, '', { 'font-size': 13, 'font-weight': 600 }));
      svg.append(el('path', { d: `M${fx + 1.5 * CI},${INY + 5 * CI + 6} l0,${FY - INY - 5 * CI - 28}`, stroke: '#c9cfc5', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }));
    });
    this.total = text(INX[1] + 2.5 * CI, H - 12, '', { 'font-size': 14, 'font-weight': 600 });

    text((OX[0] + OX[1] + 3 * CO) / 2, 16, 'output, 3 × 3 × 2', { 'font-size': 14, 'font-weight': 600 });
    OX.forEach((ox, f) => {
      text(ox + 1.5 * CO, OY - 8, `map ${f + 1} (filter ${f + 1})`, { 'font-size': 12, fill: MUTED });
      const cells: SVGRectElement[] = [];
      const texts: SVGTextElement[] = [];
      for (let p = 0; p < 9; p++) {
        cells.push(cell(ox + (p % 3) * CO, OY + Math.floor(p / 3) * CO, CO));
        texts.push(text(ox + (p % 3) * CO + CO / 2, OY + Math.floor(p / 3) * CO + CO / 2 + 4, '', { 'font-size': 12 }));
      }
      this.oCells.push(cells);
      this.oText.push(texts);
    });
    text((OX[0] + OX[1] + 3 * CO) / 2, OY + 3 * CO + 34, 'one map per filter,', { 'font-size': 12, fill: MUTED });
    text((OX[0] + OX[1] + 3 * CO) / 2, OY + 3 * CO + 50, 'so 2 filters give 2 channels', { 'font-size': 12, fill: MUTED });
    for (const w of this.wins) svg.append(w);
    this.oBox = el('rect', { width: CO, height: CO, fill: 'none', stroke: POS, 'stroke-width': 3, rx: 2 });
    svg.append(this.oBox);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(17);
      return;
    }
    const N = 18;
    const slowEnd = SLOW * SLOW_MS;
    const loop = slowEnd + (N - SLOW) * FAST_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const t = elapsed % loop;
      const i = t < slowEnd ? Math.floor(t / SLOW_MS) : Math.min(N - 1, SLOW + Math.floor((t - slowEnd) / FAST_MS));
      if (i !== this.shown) this.draw(i);
    });
  }

  private draw(i: number) {
    this.shown = i;
    const f = Math.floor(i / 9);
    const p = i % 9;
    const r = Math.floor(p / 3), c = p % 3;
    this.wins.forEach((w, k) => { w.setAttribute('x', String(INX[k] + c * CI)); w.setAttribute('y', String(INY + r * CI)); });
    const parts = [0, 1, 2].map((k) => part(f, k, r, c));
    [0, 1, 2].forEach((k) => {
      this.fTitle[k].textContent = `filter ${f + 1}, channel ${k + 1}`;
      F[f].w[k].flat().forEach((v, j) => {
        this.fText[k][j].textContent = fmt(v);
        this.fText[k][j].setAttribute('fill', v > 0 ? POS : v < 0 ? NEG : MUTED);
        this.fCells[k][j].setAttribute('fill', v > 0 ? '#f6dccd' : v < 0 ? '#cfe1ee' : '#ffffff');
      });
      this.partText[k].textContent = `= ${fmt(parts[k])}`;
    });
    const v = OUTV[f][p];
    this.total.textContent = `${paren(parts[0])} + ${paren(parts[1])} + ${paren(parts[2])} + bias ${F[f].b} = ${fmt(v)}`;
    this.oCells.forEach((cells, g) => cells.forEach((cellRect, q) => {
      const done = g < f || (g === f && q <= p);
      const val = OUTV[g][q];
      cellRect.setAttribute('fill', done && val ? (val > 0 ? POS : NEG) : '#ffffff');
      cellRect.setAttribute('fill-opacity', done && val ? String(Math.min(0.9, 0.15 + 0.1 * Math.abs(val))) : '1');
      this.oText[g][q].textContent = done ? fmt(val) : '';
    }));
    this.oBox.setAttribute('x', String(OX[f] + c * CO));
    this.oBox.setAttribute('y', String(OY + r * CO));
    this.readout.textContent = `filter ${f + 1} of 2, window at row ${r + 1}, column ${c + 1}`;
  }
}

customElements.define('channels-plot', ChannelsPlot);
