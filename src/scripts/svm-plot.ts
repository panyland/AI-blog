// <svm-plot>: a linear support vector machine with a soft margin of changing strength, for the support vector machines
// post.
//
// 400 training tumours (worst radius against worst concave points), blue if benign and red if malignant, with the
// boundary (solid), the edges of the margin (dashed, the street shaded) and the support vectors circled. C steps from
// 0.003 up to 100, holds, and starts over; the readout gives C, the number of support vectors and the test accuracy.
// The data come from figures/_export.py in that post (svm-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows C = 1.

import { el, INK, MUTED, RED, BLUE, YELLOW, animateWhileVisible } from './bowl3d.ts';
import { SVM } from './svm-data.ts';

const W = 480;
const H = 350;
const STEP_MS = 1500;
const PAUSE = 2600;
const N = SVM.frames.length;
const L = { x0: 52, x1: 468, y0: 14, y1: 300, xmin: 7, xmax: 37, ymin: 0, ymax: 0.3 };

const lx = (v: number) => L.x0 + ((v - L.xmin) / (L.xmax - L.xmin)) * (L.x1 - L.x0);
const ly = (v: number) => L.y1 - ((v - L.ymin) / (L.ymax - L.ymin)) * (L.y1 - L.y0);

class SvmPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private street!: SVGPolygonElement;
  private lines: SVGLineElement[] = [];
  private rings: SVGCircleElement[] = [];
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
    };

    const clip = el('clipPath', { id: 'svm-clip' });
    clip.append(el('rect', { x: L.x0, y: L.y0, width: L.x1 - L.x0, height: L.y1 - L.y0 }));
    svg.append(clip);
    const g = el('g', { 'clip-path': 'url(#svm-clip)' });
    svg.append(g);
    this.street = el('polygon', { fill: YELLOW, 'fill-opacity': 0.18 });
    g.append(this.street);
    for (const dash of ['5 4', 'none', '5 4']) {
      const l = el('line', { stroke: INK, 'stroke-width': dash === 'none' ? 2 : 1.3, 'stroke-dasharray': dash });
      g.append(l);
      this.lines.push(l);
    }

    svg.append(el('line', { x1: L.x0, y1: L.y1, x2: L.x1, y2: L.y1, stroke: INK }), el('line', { x1: L.x0, y1: L.y0, x2: L.x0, y2: L.y1, stroke: INK }));
    for (const v of [10, 15, 20, 25, 30, 35]) text(lx(v), L.y1 + 15, String(v));
    for (const v of [0, 0.1, 0.2, 0.3]) text(L.x0 - 6, ly(v) + 4, String(v), { 'text-anchor': 'end' });
    text((L.x0 + L.x1) / 2, H - 6, 'worst radius', { fill: INK, 'font-size': 12 });
    text(14, (L.y0 + L.y1) / 2, 'worst concave points', { fill: INK, 'font-size': 12, transform: `rotate(-90 14 ${(L.y0 + L.y1) / 2})` });

    const [xs, ys, lab] = SVM.points;
    xs.forEach((v, i) => {
      svg.append(el('circle', { cx: lx(v), cy: ly(ys[i]), r: 3, fill: lab[i] ? RED : BLUE, 'fill-opacity': 0.85, stroke: 'white', 'stroke-width': 0.6 }));
      const ring = el('circle', { cx: lx(v), cy: ly(ys[i]), r: 5.6, fill: 'none', stroke: INK, 'stroke-width': 1.2, visibility: 'hidden' });
      this.rings.push(ring);
    });
    for (const r of this.rings) svg.append(r);
    const lg = (y: number, fill: string, s: string) => {
      svg.append(el('circle', { cx: L.x1 - 96, cy: y - 4, r: 3.5, fill }));
      text(L.x1 - 88, y, s, { 'text-anchor': 'start', fill: INK });
    };
    lg(L.y1 - 40, BLUE, 'benign');
    lg(L.y1 - 24, RED, 'malignant');
    svg.append(el('circle', { cx: L.x1 - 96, cy: L.y1 - 12, r: 5.6, fill: 'none', stroke: INK, 'stroke-width': 1.2 }));
    text(L.x1 - 88, L.y1 - 8, 'support vector', { 'text-anchor': 'start', fill: INK });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(SVM.frames.findIndex((f) => f.C === 1));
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
    const f = SVM.frames[i];
    f.lines.forEach((seg, j) => {
      if (!seg) return;
      const [[a, b], [c, d]] = seg;
      Object.entries({ x1: lx(a), y1: ly(b), x2: lx(c), y2: ly(d) }).forEach(([k, v]) => this.lines[j].setAttribute(k, v.toFixed(1)));
    });
    const [m1, , m2] = f.lines;
    if (m1 && m2) this.street.setAttribute('points', [m1[0], m1[1], m2[1], m2[0]].map(([a, b]) => `${lx(a).toFixed(1)},${ly(b).toFixed(1)}`).join(' '));
    const sv = new Set(f.sv);
    this.rings.forEach((r, j) => r.setAttribute('visibility', sv.has(j) ? 'visible' : 'hidden'));
    const c = String(f.C).padEnd(5, ' ');
    this.readout.textContent = `C = ${c}   support vectors ${String(f.sv.length).padStart(3, ' ')}   test accuracy ${(f.testAcc * 100).toFixed(1)} %`;
  }
}

customElements.define('svm-plot', SvmPlot);
