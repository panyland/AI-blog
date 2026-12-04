// <kmeans-plot>: k-means with k = 4, step by step, for the k-means clustering post.
//
// 200 customers of an online shop (yearly spending against orders per year) and four centres. Each iteration has two
// steps. Assign: every customer takes the colour of its nearest centre, with a short line to it, and the background
// shows which centre is nearest everywhere. Update: each centre slides to the mean of its customers, and the regions
// slide with it. The readout gives
// the iteration, the step and the total squared distance (in standardized units), which can only go down. Distances
// are measured on standardized features, so the regions aren't perpendicular bisectors in the plot's own units.
// The data come from figures/_export.py in that post (kmeans-data.ts).
//
// Attributes:
//   run="main"      which recorded run to play: main, bad or spread
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the final clusters.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { KMEANS } from './kmeans-data.ts';

// Okabe–Ito colours: distinct and colour-blind safe.
const CL = ['#0072B2', '#E69F00', '#CC79A7', '#009E73'];
const W = 480;
const H = 350;
const L = { x0: 56, x1: 468, y0: 14, y1: 300, xmin: 0, xmax: 2500, ymin: 0, ymax: 50 };
const START = 1500;
const ASSIGN = 1500;
const UPDATE = 1300;
const HOLD = 3500;

type Run = (typeof KMEANS.runs)['main'];

const lx = (v: number) => L.x0 + ((v - L.xmin) / (L.xmax - L.xmin)) * (L.x1 - L.x0);
const ly = (v: number) => L.y1 - ((v - L.ymin) / (L.ymax - L.ymin)) * (L.y1 - L.y0);
const tint = (hex: string, a: number) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${c.map((v) => Math.round(255 + (v - 255) * a)).join(',')})`;
};
const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));
const [MU, SD] = [KMEANS.mu, KMEANS.sd];
// The region where centre k is nearest: the plot rectangle clipped by one half-plane per other centre. Distances are
// standardized, so the clipping is done in standardized units and the corners are mapped back.
const toS = ([x, y]: number[]) => [(x - MU[0]) / SD[0], (y - MU[1]) / SD[1]];
const fromS = ([x, y]: number[]) => [x * SD[0] + MU[0], y * SD[1] + MU[1]];
const region = (C: number[][], k: number) => {
  let poly = [[L.xmin, L.ymin], [L.xmax, L.ymin], [L.xmax, L.ymax], [L.xmin, L.ymax]].map(toS);
  const ck = toS(C[k]);
  C.forEach((c, j) => {
    if (j === k || poly.length === 0) return;
    const cj = toS(c);
    // Keep points closer to ck than to cj: n·p <= m, with n = cj − ck and m = (|cj|² − |ck|²) / 2.
    const n = [cj[0] - ck[0], cj[1] - ck[1]];
    const m = (cj[0] ** 2 + cj[1] ** 2 - ck[0] ** 2 - ck[1] ** 2) / 2;
    const f = (p: number[]) => n[0] * p[0] + n[1] * p[1] - m;
    const out: number[][] = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const fp = f(p);
      const fq = f(q);
      if (fp <= 0) out.push(p);
      if (fp * fq < 0) {
        const t = fp / (fp - fq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    });
    poly = out;
  });
  return poly.map(fromS);
};

class KmeansPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private regions: SVGPolygonElement[] = [];
  private dots: SVGCircleElement[] = [];
  private links!: SVGGElement;
  private centres: SVGGElement[] = [];
  private run!: Run;
  private compact = false;
  private total = 0;
  private key = '';
  private bgKey = '';

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const name = (this.getAttribute('run') ?? 'main') as keyof typeof KMEANS.runs;
    this.run = KMEANS.runs[name];
    this.compact = name !== 'main';
    // Paired runs share one loop length, so the two side by side start over together.
    const steps = name === 'main' ? this.run.length : Math.max(KMEANS.runs.bad.length, KMEANS.runs.spread.length);
    this.total = START + steps * (ASSIGN + UPDATE) + HOLD;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });
    const text = (x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      svg.append(t);
    };

    for (let k = 0; k < 4; k++) {
      const poly = el('polygon', { fill: tint(CL[k], 0.16), stroke: 'white', 'stroke-width': 1.5 });
      svg.append(poly);
      this.regions.push(poly);
    }
    svg.append(el('line', { x1: L.x0, y1: L.y1, x2: L.x1, y2: L.y1, stroke: INK }), el('line', { x1: L.x0, y1: L.y0, x2: L.x0, y2: L.y1, stroke: INK }));
    for (const v of [0, 500, 1000, 1500, 2000, 2500]) text(lx(v), L.y1 + 15, `${v}`);
    for (const v of [0, 10, 20, 30, 40, 50]) text(L.x0 - 6, ly(v) + 4, String(v), { 'text-anchor': 'end' });
    text((L.x0 + L.x1) / 2, H - 6, 'yearly spending (€)', { fill: INK, 'font-size': 13 });
    text(16, (L.y0 + L.y1) / 2, 'orders per year', { fill: INK, 'font-size': 13, transform: `rotate(-90 16 ${(L.y0 + L.y1) / 2})` });

    this.links = el('g');
    svg.append(this.links);
    const [xs, ys] = KMEANS.points;
    xs.forEach((v, i) => {
      const d = el('circle', { cx: lx(v), cy: ly(ys[i]), r: 3.4, fill: MUTED, stroke: 'white', 'stroke-width': 0.7 });
      svg.append(d);
      this.dots.push(d);
    });
    for (let k = 0; k < 4; k++) {
      const g = el('g');
      g.append(
        el('circle', { r: 9, fill: CL[k], stroke: INK, 'stroke-width': 1.6 }),
        el('path', { d: 'M-4,-4L4,4M-4,4L4,-4', stroke: 'white', 'stroke-width': 2 }),
      );
      svg.append(g);
      this.centres.push(g);
    }

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(START + this.run.length * (ASSIGN + UPDATE));
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % this.total));
  }

  private draw(t: number) {
    const n = this.run.length;
    let phase: 'start' | 'assign' | 'update' | 'done';
    let i = 0;
    let u = 0;
    if (t < START) {
      phase = 'start';
      u = t / START;
    } else {
      const s = t - START;
      i = Math.floor(s / (ASSIGN + UPDATE));
      const local = s - i * (ASSIGN + UPDATE);
      if (i >= n) {
        phase = 'done';
        i = n - 1;
      } else if (local < ASSIGN) {
        phase = 'assign';
        u = local / ASSIGN;
      } else {
        phase = 'update';
        u = (local - ASSIGN) / UPDATE;
      }
      // The last step only confirms that nothing changed.
      if (i === n - 1 && phase === 'update') phase = 'done';
    }
    const key = `${phase}|${i}|${Math.round(u * 60)}`;
    if (key === this.key) return;
    this.key = key;

    const step = this.run[i];
    const next = this.run[Math.min(i + 1, n - 1)];
    const C = phase === 'update' ? step.c.map((c, k) => [0, 1].map((d) => c[d] + (next.c[k][d] - c[d]) * ease(u))) : step.c;
    const assigned = phase !== 'start';

    // Background: the region where each centre is nearest right now. While the centres move, the regions move with
    // them, and some customers end up in another centre's region until the next assign step recolours them.
    const bgC = assigned ? C : null;
    const bgKey = bgC ? JSON.stringify(bgC) : 'none';
    if (bgKey !== this.bgKey) {
      this.bgKey = bgKey;
      this.regions.forEach((poly, k) => {
        const pts = bgC ? region(bgC, k) : [];
        poly.setAttribute('points', pts.map(([x, y]) => `${lx(x).toFixed(1)},${ly(y).toFixed(1)}`).join(' '));
      });
    }

    // Points take their centre's colour; during the assign step, lines show who joins which centre.
    const [xs, ys] = KMEANS.points;
    this.dots.forEach((d, j) => d.setAttribute('fill', assigned ? CL[step.a[j]] : MUTED));
    this.links.replaceChildren();
    if (phase === 'assign') {
      const op = u < 0.7 ? 0.5 : 0.5 * (1 - (u - 0.7) / 0.3);
      xs.forEach((v, j) => {
        const c = step.c[step.a[j]];
        this.links.append(el('line', { x1: lx(v), y1: ly(ys[j]), x2: lx(c[0]), y2: ly(c[1]), stroke: CL[step.a[j]], 'stroke-width': 0.9, 'stroke-opacity': op }));
      });
    }
    this.centres.forEach((g, k) => {
      g.setAttribute('transform', `translate(${lx(C[k][0]).toFixed(1)},${ly(C[k][1]).toFixed(1)})`);
      g.setAttribute('opacity', phase === 'start' ? String(Math.min(1, u * 2)) : '1');
    });

    const it = `iteration ${i + 1}`;
    if (this.compact) {
      const J = phase === 'update' ? step.tUpdate : step.tAssign;
      this.readout.textContent = phase === 'start' ? 'start' : phase === 'done' ? `converged   J = ${J.toFixed(1)}` : `iteration ${i + 1}   J = ${J.toFixed(1)}`;
      return;
    }
    this.readout.textContent =
      phase === 'start'
        ? 'four starting centres'
        : phase === 'assign'
          ? `${it}   assign to nearest centre   total squared distance ${step.tAssign.toFixed(1)}`
          : phase === 'update'
            ? `${it}   move centres to the mean   total squared distance ${step.tUpdate.toFixed(1)}`
            : `converged after ${n - 1} iterations   total squared distance ${step.tAssign.toFixed(1)}`;
  }
}

customElements.define('kmeans-plot', KmeansPlot);
