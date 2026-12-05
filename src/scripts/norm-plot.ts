// <norm-plot>: batch normalization or layer normalization, step by step, for the residual networks post.
//
// A grid of scores: 4 examples of a mini-batch (rows) times 5 neurons of one layer (columns). The neurons work on
// very different scales, and the examples differ in overall size. With mode="batch", the animation takes one
// column at a time (one neuron over the batch): it highlights it, shows that column's mean and standard deviation
// below it, and then turns each number into its standardized value. With mode="layer", it does the same for one
// row at a time (one example over the neurons), with the statistics to the right. The learned scale and shift are
// left at 1 and 0. After all groups, the result holds for a moment and the loop starts again.
//
// Attributes:
//   mode="batch" | "layer"
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the finished result.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const RAW = [
  [11, -1.5, 4, 2, 21],
  [5, -2.4, -3, 4, 9],
  [9, -2.0, 6, 3.5, 18],
  [7, -2.1, -7, 2.5, 12],
];
const R = RAW.length;
const C = RAW[0].length;
const W = 640;
const CW = 72;
const CH = 40;
const GX = 120;
const GY = 46;
const HL = '#f4c430';
const PHASES = [700, 1100, 800, 500]; // highlight, show statistics, move to new values, hold
const STEP = PHASES.reduce((a, b) => a + b, 0);
const END_PAUSE = 3000;

const stats = (v: number[]) => {
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
  return { m, s };
};
const fmt = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2)).replace('-', '−');
const fmtRaw = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace('-', '−');

class NormPlot extends HTMLElement {
  private batch = true;
  private groups = 0;
  private st: { m: number; s: number }[] = [];
  private norm: number[][] = [];
  private nums: SVGTextElement[][] = [];
  private band!: SVGRectElement;
  private statText: SVGTextElement[][] = [];
  private readout!: HTMLDivElement;
  private last = '';

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.batch = this.getAttribute('mode') !== 'layer';
    this.groups = this.batch ? C : R;
    const group = (g: number) => (this.batch ? RAW.map((r) => r[g]) : RAW[g]);
    this.st = Array.from({ length: this.groups }, (_, g) => stats(group(g)));
    this.norm = RAW.map((row, i) => row.map((v, j) => {
      const { m, s } = this.st[this.batch ? j : i];
      return (v - m) / s;
    }));

    const H = this.batch ? 256 : 214;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });
    const text = (x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      svg.append(t);
      return t;
    };

    this.band = el('rect', { fill: HL, 'fill-opacity': 0.45, rx: 4, visibility: 'hidden' });
    svg.append(this.band);
    for (let i = 0; i < R; i++) {
      this.nums.push([]);
      for (let j = 0; j < C; j++) {
        svg.append(el('rect', { x: GX + j * CW, y: GY + i * CH, width: CW, height: CH, fill: 'none', stroke: '#c9ced6' }));
        this.nums[i].push(text(GX + j * CW + CW / 2, GY + i * CH + CH / 2 + 5, '', { fill: INK, 'font-size': 14 }));
      }
      text(GX - 10, GY + i * CH + CH / 2 + 4, `example ${i + 1}`, { 'text-anchor': 'end', fill: INK, 'font-size': 12.5 });
    }
    for (let j = 0; j < C; j++) text(GX + j * CW + CW / 2, GY - 10, `neuron ${j + 1}`, { fill: INK, 'font-size': 12.5 });
    svg.append(el('rect', { x: GX, y: GY, width: C * CW, height: R * CH, fill: 'none', stroke: INK }));

    // which way the statistics are taken
    const by = GY + R * CH;
    if (this.batch) {
      text(GX - 92, GY + (R * CH) / 2 - 2, 'mini-batch', { fill: INK, 'font-size': 12, 'font-weight': 600, transform: `rotate(-90 ${GX - 92} ${GY + (R * CH) / 2})` });
      for (let j = 0; j < C; j++) {
        const x = GX + j * CW + CW / 2;
        this.statText.push([text(x, by + 22, '', { fill: INK }), text(x, by + 40, '', { fill: INK })]);
      }
      text(GX - 10, by + 22, 'mean', { 'text-anchor': 'end' });
      text(GX - 10, by + 40, 'std. dev.', { 'text-anchor': 'end' });
    } else {
      const sx = GX + C * CW + 14;
      text(sx + 46, GY - 10, 'mean   std. dev.', { 'font-size': 12 });
      for (let i = 0; i < R; i++) {
        const y = GY + i * CH + CH / 2 + 4;
        this.statText.push([text(sx + 18, y, '', { fill: INK }), text(sx + 76, y, '', { fill: INK })]);
      }
    }

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(this.groups * STEP);
      return;
    }
    this.draw(0);
    const loop = this.groups * STEP + END_PAUSE;
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % loop));
  }

  private draw(t: number) {
    const g = Math.floor(t / STEP);
    const local = t - g * STEP;
    const done = g >= this.groups;
    // progress of the value change for each group: 1 for finished groups, 0 for future ones
    const prog = (k: number) => {
      if (k < g || done) return 1;
      if (k > g) return 0;
      const a = local - PHASES[0] - PHASES[1];
      if (a <= 0) return 0;
      const u = Math.min(1, a / PHASES[2]);
      return u * u * (3 - 2 * u);
    };
    const key = done ? 'done' : `${g}:${local < PHASES[0] ? 0 : local < PHASES[0] + PHASES[1] ? 1 : 2}:${prog(g).toFixed(2)}`;
    if (key === this.last) return;
    this.last = key;

    for (let i = 0; i < R; i++)
      for (let j = 0; j < C; j++) {
        const p = prog(this.batch ? j : i);
        const v = RAW[i][j] + p * (this.norm[i][j] - RAW[i][j]);
        this.nums[i][j].textContent = p === 0 ? fmtRaw(v) : fmt(v);
        this.nums[i][j].setAttribute('font-weight', p === 1 ? '600' : '400');
      }
    for (let k = 0; k < this.groups; k++) {
      const shown = done || k < g || (k === g && local >= PHASES[0]);
      this.statText[k][0].textContent = shown ? fmt(this.st[k].m) : '';
      this.statText[k][1].textContent = shown ? fmt(this.st[k].s) : '';
    }
    if (done) {
      this.band.setAttribute('visibility', 'hidden');
      this.readout.textContent = this.batch
        ? 'every neuron now has mean 0 and standard deviation 1 over the batch'
        : 'every example now has mean 0 and standard deviation 1 over the layer';
      return;
    }
    const pad = 3;
    if (this.batch) Object.entries({ x: GX + g * CW + pad, y: GY + pad, width: CW - 2 * pad, height: R * CH - 2 * pad }).forEach(([a, v]) => this.band.setAttribute(a, String(v)));
    else Object.entries({ x: GX + pad, y: GY + g * CH + pad, width: C * CW - 2 * pad, height: CH - 2 * pad }).forEach(([a, v]) => this.band.setAttribute(a, String(v)));
    this.band.setAttribute('visibility', 'visible');
    this.readout.textContent = this.batch
      ? `neuron ${g + 1}: subtract its mean over the batch, divide by its standard deviation`
      : `example ${g + 1}: subtract its mean over the layer, divide by its standard deviation`;
  }
}

customElements.define('norm-plot', NormPlot);
