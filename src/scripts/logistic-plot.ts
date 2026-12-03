// <logistic-plot>: logistic regression learning to tell spam from normal email, for the linear models post.
//
// 60 emails (the same as the post's figures, from figures/_spam.py) are plotted by number of links and share of
// capital letters, red for spam and blue for normal. Gradient descent on the cross-entropy starts from a bad guess.
// The background shows the predicted probability of spam (red above 0.5, blue below), and the black line is the
// decision boundary, where the probability is exactly 0.5. The readout shows the step, the cross-entropy and how
// many emails are on the right side of the line. The features are standardized inside, so plain gradient descent
// works well; the line is drawn in the original units.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the trained model.

import { el, INK, MUTED, RED, BLUE, animateWhileVisible } from './bowl3d.ts';

const DATA: [number, number, number][] = [[2, 4, 0], [2, 15, 0], [3, 7, 0], [2, 5, 0], [2, 11, 0], [0, 10, 0], [1, 12, 0], [2, 3, 0], [5, 20, 0], [2, 8, 0], [0, 3, 0], [4, 14, 0], [2, 9, 0], [3, 13, 0], [4, 9, 0], [3, 11, 0], [2, 12, 0], [4, 7, 0], [0, 14, 0], [3, 9, 0], [2, 7, 0], [2, 11, 0], [3, 13, 0], [5, 10, 0], [2, 7, 0], [0, 14, 0], [2, 2, 0], [2, 6, 0], [1, 11, 0], [1, 4, 0], [0, 11, 0], [3, 11, 0], [6, 23, 1], [3, 13, 1], [3, 14, 1], [6, 20, 1], [3, 3, 1], [2, 37, 1], [9, 14, 1], [2, 14, 1], [3, 23, 1], [5, 18, 1], [3, 7, 1], [5, 22, 1], [5, 23, 1], [6, 15, 1], [0, 16, 1], [5, 21, 1], [1, 13, 1], [7, 21, 1], [2, 19, 1], [3, 14, 1], [7, 10, 1], [2, 17, 1], [5, 13, 1], [3, 24, 1], [3, 19, 1], [3, 23, 1], [2, 19, 1], [7, 20, 1]];
const STEPS = 160;
const ETA = 0.15;
const STEP_MS = 60;
const PAUSE = 3000;
const START: [number, number, number] = [1.5, -1.5, 0.3]; // in standardized units: a line that has it backwards

const W = 640;
const H = 420;
const PAD = { l: 56, r: 16, t: 14, b: 46 };
const XMAX = 10;
const YMAX = 40;
const GX = 40;
const GY = 28;

const mean = (k: 0 | 1) => DATA.reduce((s, d) => s + d[k], 0) / DATA.length;
const sd = (k: 0 | 1, m: number) => Math.sqrt(DATA.reduce((s, d) => s + (d[k] - m) ** 2, 0) / DATA.length);
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

class LogisticPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private cells: SVGRectElement[] = [];
  private boundary!: SVGLineElement;
  private params: [number, number, number][] = [];
  private shown = -1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';

    // Gradient descent in standardized units, converted to weights on the raw features: z = b + w1 links + w2 caps.
    const m1 = mean(0), m2 = mean(1), s1 = sd(0, m1), s2 = sd(1, m2);
    let v = [...START];
    for (let k = 0; k <= STEPS; k++) {
      this.params.push([v[0] - (v[1] * m1) / s1 - (v[2] * m2) / s2, v[1] / s1, v[2] / s2]);
      const g = [0, 0, 0];
      for (const [a, c, y] of DATA) {
        const za = (a - m1) / s1, zc = (c - m2) / s2;
        const e = sigmoid(v[0] + v[1] * za + v[2] * zc) - y;
        g[0] += e; g[1] += e * za; g[2] += e * zc;
      }
      v = v.map((x, i) => x - (ETA * g[i]) / DATA.length);
    }

    const sx = (x: number) => PAD.l + (x / XMAX) * (W - PAD.l - PAD.r);
    const sy = (y: number) => H - PAD.b - (y / YMAX) * (H - PAD.t - PAD.b);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });

    const cw = (W - PAD.l - PAD.r) / GX, ch = (H - PAD.t - PAD.b) / GY;
    for (let j = 0; j < GY; j++)
      for (let i = 0; i < GX; i++) {
        const r = el('rect', { x: PAD.l + i * cw, y: PAD.t + j * ch, width: cw, height: ch, 'shape-rendering': 'crispEdges' });
        r.dataset.x = String(((i + 0.5) / GX) * XMAX);
        r.dataset.y = String((1 - (j + 0.5) / GY) * YMAX);
        this.cells.push(r);
        svg.append(r);
      }

    const axes = el('g', { stroke: INK, 'stroke-width': 1 });
    axes.append(el('line', { x1: PAD.l, y1: H - PAD.b, x2: W - PAD.r, y2: H - PAD.b }), el('line', { x1: PAD.l, y1: PAD.t, x2: PAD.l, y2: H - PAD.b }));
    svg.append(axes);
    const text = (x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 13, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      svg.append(t);
    };
    for (let x = 0; x <= XMAX; x += 2) text(sx(x), H - PAD.b + 18, String(x));
    for (let y = 0; y <= YMAX; y += 10) text(PAD.l - 8, sy(y) + 4, String(y), { 'text-anchor': 'end' });
    text((PAD.l + W - PAD.r) / 2, H - 6, 'number of links', { fill: INK, 'font-size': 14 });
    text(16, (PAD.t + H - PAD.b) / 2, 'capital letters (%)', { fill: INK, 'font-size': 14, transform: `rotate(-90 16 ${(PAD.t + H - PAD.b) / 2})` });

    const clip = el('clipPath', { id: 'logistic-clip' });
    clip.append(el('rect', { x: PAD.l, y: PAD.t, width: W - PAD.l - PAD.r, height: H - PAD.t - PAD.b }));
    svg.append(clip);
    this.boundary = el('line', { stroke: INK, 'stroke-width': 2.5, 'clip-path': 'url(#logistic-clip)' });
    svg.append(this.boundary);

    // Emails with the same values are nudged apart a little so they all show.
    const seen = new Map<string, number>();
    for (const [a, c, y] of DATA) {
      const key = `${a},${c}`;
      const k = seen.get(key) ?? 0;
      seen.set(key, k + 1);
      svg.append(el('circle', { cx: sx(a) + k * 6, cy: sy(c), r: 5, fill: y ? RED : BLUE, stroke: 'white', 'stroke-width': 1.2 }));
    }

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);
    this.sx = sx;
    this.sy = sy;

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(STEPS);
      return;
    }
    this.draw(0);
    const loop = (STEPS + 1) * STEP_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const t = elapsed % loop;
      const k = Math.min(STEPS, Math.floor(t / STEP_MS));
      if (k !== this.shown) this.draw(k);
    });
  }

  private sx = (x: number) => x;
  private sy = (y: number) => y;

  private draw(k: number) {
    this.shown = k;
    const [b, w1, w2] = this.params[k];
    for (const r of this.cells) {
      const p = sigmoid(b + w1 * Number(r.dataset.x) + w2 * Number(r.dataset.y));
      r.setAttribute('fill', p > 0.5 ? RED : BLUE);
      r.setAttribute('fill-opacity', String(0.32 * Math.abs(2 * p - 1)));
    }
    // Boundary b + w1 x + w2 y = 0, drawn across the whole plot.
    let pts: [number, number][];
    if (Math.abs(w2) > 1e-6) pts = [[-1, -(b - w1) / w2], [XMAX + 1, -(b + w1 * (XMAX + 1)) / w2]];
    else pts = [[-b / w1, -10], [-b / w1, YMAX + 10]];
    this.boundary.setAttribute('x1', String(this.sx(pts[0][0])));
    this.boundary.setAttribute('y1', String(this.sy(pts[0][1])));
    this.boundary.setAttribute('x2', String(this.sx(pts[1][0])));
    this.boundary.setAttribute('y2', String(this.sy(pts[1][1])));

    let loss = 0, right = 0;
    for (const [a, c, y] of DATA) {
      const p = sigmoid(b + w1 * a + w2 * c);
      loss -= y ? Math.log(p) : Math.log(1 - p);
      if (p > 0.5 === (y === 1)) right++;
    }
    this.readout.textContent = `step ${String(k).padStart(3, ' ')}   cross-entropy ${(loss / DATA.length).toFixed(3)}   right side of the line: ${right} of ${DATA.length}`;
  }
}

customElements.define('logistic-plot', LogisticPlot);
