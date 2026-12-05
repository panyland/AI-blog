// <residual-boundary-plot>: a plain and a residual 50-layer network training on the toy problem, for the residual
// networks post.
//
// Two maps side by side, each with the 150 training points (blue class 0, orange class 1), the true border
// x2 = 0.8 sin(2 x1) dashed, and the network's predicted class as shading. Left: the plain network. Right: the
// residual network with layer norm. The epochs step through snapshots of one training run of each; the readout
// gives the epoch, and each map's title gives its training accuracy. The data come from figures/_export.py in that
// post (residual-boundary-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the last epoch.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { RB } from './residual-boundary-data.ts';

const W = 640;
const H = 262;
const STEP_MS = 1100;
const PAUSE = 2600;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const PANELS = [
  { x0: 28, x1: 308, title: 'plain' },
  { x0: 348, x1: 628, title: 'residual + layer norm' },
];
const Y0 = 34;
const Y1 = 236;
const [GX, GY] = RB.grid;
const N = RB.epochs.length;

class ResidualBoundaryPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private cells: SVGRectElement[][] = [[], []];
  private titles: SVGTextElement[] = [];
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

    PANELS.forEach((P, p) => {
      const ax = (v: number) => P.x0 + ((v + 2) / 4) * (P.x1 - P.x0);
      const ay = (v: number) => Y1 - ((v + 1.5) / 3) * (Y1 - Y0);
      const cw = (P.x1 - P.x0) / GX;
      const ch = (Y1 - Y0) / GY;
      for (let j = 0; j < GY; j++)
        for (let i = 0; i < GX; i++) {
          const r = el('rect', { x: (P.x0 + i * cw).toFixed(2), y: (Y0 + j * ch).toFixed(2), width: (cw + 0.3).toFixed(2), height: (ch + 0.3).toFixed(2), 'fill-opacity': 0.22 });
          svg.append(r);
          this.cells[p].push(r);
        }
      const curve = Array.from({ length: 101 }, (_, k) => {
        const x = -2 + (4 * k) / 100;
        return `${k ? 'L' : 'M'}${ax(x).toFixed(1)},${ay(0.8 * Math.sin(2 * x)).toFixed(1)}`;
      }).join('');
      svg.append(el('path', { d: curve, fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }));
      const { x: px, y: py, c } = RB.points;
      px.forEach((v, k) => svg.append(el('circle', { cx: ax(v).toFixed(1), cy: ay(py[k]).toFixed(1), r: 2.6, fill: c[k] ? ORANGE : BLUE, stroke: 'white', 'stroke-width': 0.7 })));
      svg.append(el('rect', { x: P.x0, y: Y0, width: P.x1 - P.x0, height: Y1 - Y0, fill: 'none', stroke: INK }));
      text((P.x0 + P.x1) / 2, Y1 + 18, 'x₁', { fill: INK, 'font-size': 13 });
      text(P.x0 - 12, (Y0 + Y1) / 2 + 4, 'x₂', { fill: INK, 'font-size': 13 });
      this.titles.push(text((P.x0 + P.x1) / 2, Y0 - 10, P.title, { fill: INK, 'font-size': 13, 'font-weight': 600 }));
    });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(N - 1);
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
    RB.nets.forEach((net, p) => {
      const g = net.grids[i];
      this.cells[p].forEach((r, k) => r.setAttribute('fill', g[k] === '1' ? ORANGE : BLUE));
      this.titles[p].textContent = `${PANELS[p].title}, training accuracy ${(net.trAcc[i] * 100).toFixed(1)} %`;
    });
    this.readout.textContent = `epoch ${String(RB.epochs[i]).padStart(3, ' ')}`;
  }
}

customElements.define('residual-boundary-plot', ResidualBoundaryPlot);
