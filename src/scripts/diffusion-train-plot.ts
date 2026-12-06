// <diffusion-train-plot>: training steps of a diffusion network, for the diffusion models post.
//
// One row of five 16x16 pixel panels, read from left to right: a clean training image, plus the noise that is
// added to it (kept as the label), gives the noisy image; the network sees the noisy image and the step and
// predicts the noise; the last panel is the difference between the predicted and the added noise, and the loss
// is the average of its squares. Images are grey (white to black). Noise panels are coloured, blue for negative,
// white for zero and orange for positive, so a perfect prediction leaves the difference panel white.
//
// The animation runs through five such examples, slowly enough to read each panel as it appears. They stand for
// five moments of training, from "before training" to "fully trained": the predicted noise goes from a random
// guess to nearly the added noise, and the difference panel fades. Nothing is trained. The fully trained
// prediction is the best possible one, computed by formula, and the earlier ones are blends of a random guess and
// that best prediction, made by hand in the post's figures/_export.py (src/scripts/diffusion-data.ts). The readout
// gives the loss of the prediction shown.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the last example,
// the fully trained one, as a still.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { DIFFUSION_TRAIN } from './diffusion-data.ts';

const N = 16;
const CELL = 5.5;
const S = N * CELL; // panel size
const W = 660;
const H = 170;
const Y0 = 34;
// left edges of the five panels: clean, added noise, noisy, predicted noise, difference
const X = [20, 134, 248, 416, 560];
const CYCLE = 11000; // ms per example
// when each panel appears within a cycle (fraction of the cycle)
const APPEAR = [0.02, 0.14, 0.28, 0.44, 0.6];

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** Image pixel: byte 0 = white (-1), 255 = black (1). */
const grey = (b: number) => {
  const v = b / 255;
  return `rgb(${Math.round(255 - v * 212)},${Math.round(255 - v * 209)},${Math.round(255 - v * 204)})`;
};
/** Noise value in [-3, 3]: blue for negative, white for zero, orange for positive. */
const tint = (v: number) => {
  const u = Math.min(1, Math.abs(v) / 2.5);
  const [r, g, b] = v < 0 ? [0, 114, 178] : [213, 94, 0];
  return `rgb(${Math.round(255 + (r - 255) * u)},${Math.round(255 + (g - 255) * u)},${Math.round(255 + (b - 255) * u)})`;
};
const noiseValue = (b: number) => (b / 255) * 6 - 3;

const CYCLES = DIFFUSION_TRAIN.map((c) => {
  const noise = Array.from(bytes(c.noise), noiseValue);
  const pred = Array.from(bytes(c.pred), noiseValue);
  return {
    ...c,
    fills: [
      Array.from(bytes(c.clean), grey),
      noise.map(tint),
      Array.from(bytes(c.noisy), grey),
      pred.map(tint),
      pred.map((p, i) => tint(p - noise[i])),
    ],
  };
});

class DiffusionTrainPlot extends HTMLElement {
  private panels: SVGGElement[] = [];
  private cells: SVGRectElement[][] = [];
  private stepLabel!: SVGTextElement;
  private readout!: HTMLDivElement;
  private shown = -1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });
    const text = (parent: SVGElement, x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      parent.append(t);
      return t;
    };

    const names = ['clean image', 'added noise', 'noisy image', 'predicted noise', 'difference'];
    for (let k = 0; k < 5; k++) {
      const g = el('g');
      const cells: SVGRectElement[] = [];
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const c = el('rect', { x: X[k] + j * CELL, y: Y0 + i * CELL, width: CELL + 0.4, height: CELL + 0.4, fill: '#fff' });
          g.append(c);
          cells.push(c);
        }
      g.append(el('rect', { x: X[k], y: Y0, width: S, height: S, fill: 'none', stroke: INK }));
      text(g, X[k] + S / 2, Y0 + S + 18, names[k], { fill: INK, 'font-size': 12.5 });
      svg.append(g);
      this.panels.push(g);
      this.cells.push(cells);
    }
    this.stepLabel = text(this.panels[1], X[1] + S / 2, Y0 + S + 34, '');
    text(this.panels[1], X[1] + S / 2, Y0 - 10, 'the label');
    text(this.panels[4], X[4] + S / 2, Y0 + S + 34, 'mean square = loss');

    // the signs between the panels, shown together with the panel on their right
    const my = Y0 + S / 2;
    text(this.panels[1], (X[0] + S + X[1]) / 2, my + 7, '+', { fill: INK, 'font-size': 20 });
    text(this.panels[2], (X[1] + S + X[2]) / 2, my + 7, '=', { fill: INK, 'font-size': 20 });
    text(this.panels[4], (X[3] + S + X[4]) / 2, my - 4, 'minus', { fill: INK, 'font-size': 11.5 });
    text(this.panels[4], (X[3] + S + X[4]) / 2, my + 11, 'the label', { fill: INK, 'font-size': 11.5 });
    // the network, between the noisy image and the predicted noise
    const nx = X[2] + S + 8;
    const nw = X[3] - 8 - nx;
    const net = this.panels[3];
    net.append(el('rect', { x: nx + 2, y: my - 17, width: nw - 14, height: 34, rx: 4, fill: '#f4f6f1', stroke: INK }));
    text(net, nx + 2 + (nw - 14) / 2, my + 4, 'network', { fill: INK, 'font-size': 11.5 });
    net.append(el('path', { d: `M${nx + nw + 4},${my} l-9,-5 v10 z`, fill: INK }));
    net.append(el('line', { x1: nx - 6, y1: my, x2: nx + 2, y2: my, stroke: INK, 'stroke-width': 1.4 }));
    net.append(el('line', { x1: nx + nw - 12, y1: my, x2: nx + nw - 4, y2: my, stroke: INK, 'stroke-width': 1.4 }));

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(CYCLES.length - 1, 1);
      return;
    }
    this.draw(0, 0);
    animateWhileVisible(this, (elapsed) => {
      const k = Math.floor(elapsed / CYCLE) % CYCLES.length;
      this.draw(k, (elapsed % CYCLE) / CYCLE);
    });
  }

  private draw(k: number, phase: number) {
    const c = CYCLES[k];
    if (k !== this.shown) {
      this.shown = k;
      for (let p = 0; p < 5; p++) c.fills[p].forEach((f, i) => this.cells[p][i].setAttribute('fill', f));
      this.stepLabel.textContent = `step ${c.t}`;
    }
    for (let p = 0; p < 5; p++) {
      const o = Math.min(1, Math.max(0, (phase - APPEAR[p]) / 0.05));
      this.panels[p].setAttribute('opacity', o.toFixed(2));
    }
    const loss = phase >= APPEAR[4] ? `Loss: ${c.loss.toFixed(2)}` : ' ';
    this.readout.textContent = `${c.stage}\n${loss}`;
  }
}

customElements.define('diffusion-train-plot', DiffusionTrainPlot);
