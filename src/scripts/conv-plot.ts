// <conv-plot>: a 3×3 filter sliding over a small image, for the convolutional neural networks post.
//
// Left: an 8×8 image of 0s and 1s (a C-like shape). Middle: the vertical-edge filter, and below it the nine products
// of the filter with the patch under the window, and their sum. Right: the 6×6 feature map, filled in one cell per
// position, coloured orange for positive and blue for negative values. The window steps along each row, slowly for
// the first few positions and then faster; the readout gives the position. Everything is computed here.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the full feature map.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const IMG = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 0, 1, 1, 0, 0, 0, 0],
  [0, 0, 1, 1, 0, 0, 0, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 0, 1, 1, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
];
const K = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]];
const OUT = 6;
const MAP = Array.from({ length: OUT }, (_, r) => Array.from({ length: OUT }, (_, c) =>
  K.reduce((s, row, i) => s + row.reduce((t, k, j) => t + k * IMG[r + i][c + j], 0), 0)));

const W = 660;
const H = 300;
const C = 25;
const IN = { x: 20, y: 48 };
const KF = { x: 284, y: 48 };
const PR = { x: 284, y: 170 };
const OM = { x: 470, y: 48 };
const SLOW = 6;
const SLOW_MS = 1100;
const FAST_MS = 260;
const PAUSE = 2600;
const POS = '#d55e00';
const NEG = '#0072b2';
const fmt = (v: number) => (v < 0 ? `−${-v}` : String(v));

class ConvPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private win!: SVGRectElement;
  private outBox!: SVGRectElement;
  private prod: SVGTextElement[] = [];
  private sum!: SVGTextElement;
  private outCells: SVGRectElement[] = [];
  private outText: SVGTextElement[] = [];
  private shown = -2;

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
    const cell = (x: number, y: number, fill: string) => {
      const r = el('rect', { x, y, width: C, height: C, fill, stroke: '#c9cfc5', 'stroke-width': 1 });
      svg.append(r);
      return r;
    };

    text(IN.x + 4 * C, IN.y - 14, 'input image, 8 × 8', { 'font-size': 13 });
    IMG.forEach((row, r) => row.forEach((v, c) => {
      cell(IN.x + c * C, IN.y + r * C, v ? '#5d6570' : '#ffffff');
      text(IN.x + c * C + C / 2, IN.y + r * C + C / 2 + 4, String(v), { fill: v ? '#ffffff' : '#b3b9b0', 'font-size': 11 });
    }));

    text(KF.x + 1.5 * C, KF.y - 14, 'filter, 3 × 3', { 'font-size': 13 });
    K.forEach((row, r) => row.forEach((v, c) => {
      cell(KF.x + c * C, KF.y + r * C, v > 0 ? '#f6dccd' : v < 0 ? '#cfe1ee' : '#ffffff');
      text(KF.x + c * C + C / 2, KF.y + r * C + C / 2 + 4, fmt(v), { 'font-size': 12, fill: v > 0 ? POS : v < 0 ? NEG : MUTED });
    }));

    text(PR.x + 1.5 * C, PR.y - 14, 'patch × filter', { 'font-size': 13 });
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) {
        cell(PR.x + c * C, PR.y + r * C, '#ffffff');
        this.prod.push(text(PR.x + c * C + C / 2, PR.y + r * C + C / 2 + 4, '', { 'font-size': 12 }));
      }
    this.sum = text(PR.x + 1.5 * C, PR.y + 3 * C + 22, '', { 'font-size': 13, 'font-weight': 600 });

    text(OM.x + 3 * C, OM.y - 14, 'feature map, 6 × 6', { 'font-size': 13 });
    for (let r = 0; r < OUT; r++)
      for (let c = 0; c < OUT; c++) {
        this.outCells.push(cell(OM.x + c * C, OM.y + r * C, '#ffffff'));
        this.outText.push(text(OM.x + c * C + C / 2, OM.y + r * C + C / 2 + 4, '', { 'font-size': 11 }));
      }

    svg.append(el('path', { d: `M${KF.x - 30},${KF.y + 1.5 * C} l18,0 m-6,-5 l6,5 l-6,5`, stroke: MUTED, fill: 'none', 'stroke-width': 1.3 }));
    svg.append(el('path', { d: `M${KF.x + 3 * C + 22},${PR.y + 1.5 * C} l${OM.x - KF.x - 3 * C - 40},0 m-6,-5 l6,5 l-6,5`, stroke: MUTED, fill: 'none', 'stroke-width': 1.3 }));
    this.win = el('rect', { width: 3 * C, height: 3 * C, fill: 'none', stroke: POS, 'stroke-width': 3, rx: 2 });
    this.outBox = el('rect', { width: C, height: C, fill: 'none', stroke: POS, 'stroke-width': 3, rx: 2 });
    svg.append(this.win, this.outBox);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    const N = OUT * OUT;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(N - 1);
      return;
    }
    const slowEnd = SLOW * SLOW_MS;
    const loop = slowEnd + (N - SLOW) * FAST_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const t = elapsed % loop;
      const i = t < slowEnd ? Math.floor(t / SLOW_MS) : Math.min(N - 1, SLOW + Math.floor((t - slowEnd) / FAST_MS));
      if (i !== this.shown) this.draw(i);
    });
  }

  private draw(i: number) {
    const restart = i < this.shown;
    this.shown = i;
    const r = Math.floor(i / OUT);
    const c = i % OUT;
    this.win.setAttribute('x', String(IN.x + c * C));
    this.win.setAttribute('y', String(IN.y + r * C));
    this.outBox.setAttribute('x', String(OM.x + c * C));
    this.outBox.setAttribute('y', String(OM.y + r * C));
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) {
        const v = IMG[r + a][c + b] * K[a][b];
        const t = this.prod[a * 3 + b];
        t.textContent = fmt(v);
        t.setAttribute('fill', v > 0 ? POS : v < 0 ? NEG : MUTED);
      }
    this.sum.textContent = `sum = ${fmt(MAP[r][c])}`;
    this.sum.setAttribute('fill', MAP[r][c] > 0 ? POS : MAP[r][c] < 0 ? NEG : INK);
    this.outCells.forEach((cellRect, k) => {
      const done = k <= i && !(restart && k > i);
      const v = MAP[Math.floor(k / OUT)][k % OUT];
      cellRect.setAttribute('fill', !done || v === 0 ? '#ffffff' : v > 0 ? POS : NEG);
      cellRect.setAttribute('fill-opacity', done && v ? String(0.25 + 0.25 * Math.abs(v)) : '1');
      this.outText[k].textContent = done ? fmt(v) : '';
      this.outText[k].setAttribute('fill', done && Math.abs(v) >= 2 ? '#ffffff' : INK);
    });
    this.readout.textContent = `window at row ${r + 1}, column ${c + 1}   →   feature map cell (${r + 1}, ${c + 1}) = ${fmt(MAP[r][c])}`;
  }
}

customElements.define('conv-plot', ConvPlot);
