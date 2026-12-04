// <lr-plot>: three training runs of the same network with different learning rates, for the training neural
// networks post.
//
// Training loss against epoch for plain SGD on the toy problem with η = 0.001, 0.3 and 100, on a logarithmic loss
// axis so that the diverging run with η = 100 stays in view. The three curves are drawn epoch by epoch at the same pace. Each curve's tag gives its validation accuracy, and the readout the epoch. The data come from
// figures/_export.py in that post (lr-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the finished curves.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { LR } from './lr-data.ts';

const W = 520;
const H = 320;
const FRAME_MS = 70;
const PAUSE = 3200;
const COLS = ['#0072b2', '#d55e00', '#a0478f'];
const L = { x0: 52, x1: 400, y0: 18, y1: 276, xmax: LR.xmax, ymin: LR.ymin, ymax: LR.ymax };
const RUNS = LR.runs;
const N = RUNS[0].loss.length;

const lx = (e: number) => L.x0 + (e / L.xmax) * (L.x1 - L.x0);
const ly = (v: number) => L.y1 - ((Math.log10(v) - Math.log10(L.ymin)) / (Math.log10(L.ymax) - Math.log10(L.ymin))) * (L.y1 - L.y0);

class LrPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private paths: SVGPathElement[] = [];
  private tags: SVGTextElement[] = [];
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
      return t;
    };

    const clip = el('clipPath', { id: 'lr-clip' });
    clip.append(el('rect', { x: L.x0, y: L.y0 - 2, width: L.x1 - L.x0 + 2, height: L.y1 - L.y0 + 2 }));
    svg.append(clip);
    svg.append(el('line', { x1: L.x0, y1: L.y1, x2: L.x1, y2: L.y1, stroke: INK }), el('line', { x1: L.x0, y1: L.y0, x2: L.x0, y2: L.y1, stroke: INK }));
    for (const e of [0, 50, 100, 150, 200]) text(lx(e), L.y1 + 16, String(e));
    for (const v of [0.1, 1, 10, 100, 1000]) text(L.x0 - 6, ly(v) + 4, String(v), { 'text-anchor': 'end' });
    text((L.x0 + L.x1) / 2, H - 6, 'epoch', { fill: INK, 'font-size': 13 });
    text(14, (L.y0 + L.y1) / 2, 'training loss (log scale)', { fill: INK, 'font-size': 13, transform: `rotate(-90 14 ${(L.y0 + L.y1) / 2})` });

    const g = el('g', { 'clip-path': 'url(#lr-clip)' });
    svg.append(g);
    RUNS.forEach((r, k) => {
      const p = el('path', { fill: 'none', stroke: COLS[k], 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
      g.append(p);
      this.paths.push(p);
      this.tags.push(text(0, 0, `η = ${r.lr}`, { fill: COLS[k], 'text-anchor': 'start', 'font-size': 13, 'font-weight': 600, visibility: 'hidden' }));
    });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(N - 1);
      return;
    }
    this.draw(0);
    const loop = (N - 1) * FRAME_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const e = Math.min(N - 1, Math.floor((elapsed % loop) / FRAME_MS));
      if (e !== this.shown) this.draw(e);
    });
  }

  private draw(e: number) {
    this.shown = e;
    RUNS.forEach((r, k) => {
      const pts = r.loss.slice(0, e + 1).map((v, i) => [lx(i * LR.stride), v === null ? L.y0 - 40 : Math.max(L.y0 - 40, ly(v))]);
      this.paths[k].setAttribute('d', pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(''));
      const tag = this.tags[k];
      const v = r.loss[e];
      if (e === 0) {
        tag.setAttribute('visibility', 'hidden');
        return;
      }
      tag.setAttribute('visibility', 'visible');
      if (v === null || v > L.ymax) {
        tag.setAttribute('x', String(L.x0 + 30));
        tag.setAttribute('y', String(L.y0 + 12));
        tag.textContent = `η = ${r.lr}: loss ${v === null ? 'NaN' : v.toFixed(1)}, off the chart · ${(r.acc[e] * 100).toFixed(1)} %`;
      } else {
        tag.setAttribute('x', String(lx(e * LR.stride) + 6));
        tag.setAttribute('y', String(ly(v) + 4 + (k === 0 ? -8 : k === 1 ? 12 : 0)));
        tag.textContent = `η = ${r.lr} · ${(r.acc[e] * 100).toFixed(1)} %`;
      }
    });
    this.readout.textContent = `epoch ${String(e * LR.stride).padStart(3, ' ')}   (percentages: validation accuracy)`;
  }
}

customElements.define('lr-plot', LrPlot);
