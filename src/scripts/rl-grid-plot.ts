// <rl-grid-plot>: one REINFORCE run on the 5 x 5 grid world, for the reinforcement learning post.
//
// Left: the grid, with the start (S), the goal (+1, blue) and the pit (-1, orange). In every other cell, four arrows
// show the policy: each arrow's length grows with the probability of that move, so a cell with four short equal
// arrows is undecided and a cell with one long arrow has made up its mind. Over the grid, the episode sampled from
// that policy is drawn step by step in purple (with a little jitter, so repeated moves stay visible).
// Right: the return of every episode (faint dots) and the average of the last 20 (blue line), revealed up to the
// current episode, with the best possible return dashed. The animation steps through snapshots of the run
// (episodes 1, 5, 10, ..., 500); between snapshots the arrows move smoothly to the new policy. The data come from
// figures/_export.py in that post (rl-grid-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the last snapshot.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { RLG } from './rl-grid-data.ts';

const W = 640;
const H = 300;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const PURPLE = '#a0478f';
const HL = '#f4c430';
const CELL = 46;
const GX0 = 30;
const GY0 = 40;
const CX0 = 360;
const CX1 = 620;
const CY0 = 40;
const CY1 = 240;
const YMIN = -0.8;
const YMAX = 0.8;
const EPISODES = RLG.ret.length;
const TWEEN = 450;
const DRAW = 1500;
const HOLD = 900;
const STEP = TWEEN + DRAW + HOLD;
const END_PAUSE = 2500;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left as (dx, dy) on screen
const N = RLG.snaps.length;

const cx = (c: number) => GX0 + (c + 0.5) * CELL;
const cy = (r: number) => GY0 + (r + 0.5) * CELL;
const ex = (e: number) => CX0 + ((e - 1) / (EPISODES - 1)) * (CX1 - CX0);
const ey = (v: number) => CY1 - ((v - YMIN) / (YMAX - YMIN)) * (CY1 - CY0);
const same = (a: number[], r: number, c: number) => a[0] === r && a[1] === c;
const fmt = (v: number) => v.toFixed(2).replace('-', '−');

class RlGridPlot extends HTMLElement {
  private arrows: { line: SVGPathElement; head: SVGPathElement; r: number; c: number; a: number }[] = [];
  private path!: SVGPolylineElement;
  private avg!: SVGPolylineElement;
  private dots: SVGCircleElement[] = [];
  private marker!: SVGLineElement;
  private readout!: HTMLDivElement;
  private pts: string[][] = [];
  private last = '';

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

    // grid
    text(GX0 + 2.5 * CELL, GY0 - 14, 'policy and one episode', { fill: INK, 'font-size': 13, 'font-weight': 600 });
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 5; c++) {
        const fill = same(RLG.goal, r, c) ? BLUE : same(RLG.pit, r, c) ? ORANGE : 'none';
        svg.append(el('rect', { x: GX0 + c * CELL, y: GY0 + r * CELL, width: CELL, height: CELL, fill, 'fill-opacity': 0.25, stroke: MUTED, 'stroke-width': 0.8 }));
      }
    svg.append(el('rect', { x: GX0, y: GY0, width: 5 * CELL, height: 5 * CELL, fill: 'none', stroke: INK, 'stroke-width': 1.3 }));
    text(cx(RLG.goal[1]), cy(RLG.goal[0]) + 5, '+1', { fill: BLUE, 'font-size': 15, 'font-weight': 700 });
    text(cx(RLG.pit[1]), cy(RLG.pit[0]) + 5, '−1', { fill: ORANGE, 'font-size': 15, 'font-weight': 700 });
    text(GX0 + RLG.start[1] * CELL + 8, GY0 + RLG.start[0] * CELL + 14, 'S', { fill: INK, 'font-size': 12, 'font-weight': 700 });
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 5; c++) {
        if (same(RLG.goal, r, c) || same(RLG.pit, r, c)) continue;
        for (let a = 0; a < 4; a++) {
          const line = el('path', { stroke: INK, 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' });
          const head = el('path', { fill: INK });
          svg.append(line, head);
          this.arrows.push({ line, head, r, c, a });
        }
      }
    this.path = el('polyline', { fill: 'none', stroke: PURPLE, 'stroke-width': 2.4, 'stroke-opacity': 0.8, 'stroke-linejoin': 'round' });
    svg.append(this.path);
    // jittered cell centres; a path that ends in the goal or the pit stops short of the cell's centre and label
    this.pts = RLG.snaps.map((s) => {
      const xy = s.path.map((p, k) => [cx(p[1]) + (k ? 5 * Math.sin(k * 2.3) : 0), cy(p[0]) + (k ? 5 * Math.cos(k * 1.7) : 0)]);
      const n = xy.length - 1;
      if (s.end !== 'timeout' && n > 0) xy[n] = [xy[n - 1][0] + 0.55 * (xy[n][0] - xy[n - 1][0]), xy[n - 1][1] + 0.55 * (xy[n][1] - xy[n - 1][1])];
      return xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`);
    });

    // learning curve
    text((CX0 + CX1) / 2, CY0 - 14, 'return per episode', { fill: INK, 'font-size': 13, 'font-weight': 600 });
    for (const [v, s] of [[-0.5, '−0.5'], [0, '0'], [0.5, '0.5']] as const) {
      svg.append(el('line', { x1: CX0, x2: CX1, y1: ey(v), y2: ey(v), stroke: '#e3e8df' }));
      text(CX0 - 6, ey(v) + 4, s, { 'text-anchor': 'end' });
    }
    for (const e of [1, 100, 200, 300, 400, 500]) text(ex(e), CY1 + 16, String(e));
    text((CX0 + CX1) / 2, CY1 + 32, 'episode', { fill: INK });
    svg.append(el('line', { x1: CX0, x2: CX1, y1: ey(RLG.best), y2: ey(RLG.best), stroke: INK, 'stroke-dasharray': '5 4', 'stroke-width': 1 }));
    text(CX0 + 6, ey(RLG.best) - 6, `best possible ${fmt(RLG.best)}`, { 'text-anchor': 'start', 'font-size': 11 });
    svg.append(el('line', { x1: CX0, x2: CX0, y1: CY0, y2: CY1, stroke: INK }));
    svg.append(el('line', { x1: CX0, x2: CX1, y1: CY1, y2: CY1, stroke: INK }));
    this.marker = el('line', { y1: CY0, y2: CY1, stroke: HL, 'stroke-width': 3 });
    svg.append(this.marker);
    RLG.ret.forEach((v, i) => {
      const d = el('circle', { cx: ex(i + 1).toFixed(1), cy: ey(v).toFixed(1), r: 1.6, fill: MUTED, 'fill-opacity': 0.4 });
      svg.append(d);
      this.dots.push(d);
    });
    this.avg = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2.2 });
    svg.append(this.avg);
    svg.append(el('circle', { cx: CX0 + 8, cy: H - 16, r: 2, fill: MUTED, 'fill-opacity': 0.6 }));
    text(CX0 + 16, H - 12, 'one episode', { 'text-anchor': 'start', 'font-size': 11 });
    svg.append(el('line', { x1: CX0 + 100, x2: CX0 + 120, y1: H - 16, y2: H - 16, stroke: BLUE, 'stroke-width': 2.2 }));
    text(CX0 + 126, H - 12, 'average of the last 20', { 'text-anchor': 'start', 'font-size': 11 });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(N - 1, 1, 1);
      return;
    }
    this.draw(0, 1, 0);
    const loop = N * STEP + END_PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const t = elapsed % loop;
      const i = Math.min(N - 1, Math.floor(t / STEP));
      const local = t - i * STEP;
      const tween = i === 0 ? 1 : Math.min(1, local / TWEEN);
      const drawn = t >= N * STEP ? 1 : Math.max(0, Math.min(1, (local - TWEEN) / DRAW));
      const key = `${i}:${tween.toFixed(2)}:${drawn.toFixed(2)}`;
      if (key !== this.last) this.draw(i, tween, drawn);
      this.last = key;
    });
  }

  private draw(i: number, tween: number, drawn: number) {
    const snap = RLG.snaps[i];
    const prev = RLG.snaps[Math.max(0, i - 1)];
    const ease = tween * tween * (3 - 2 * tween);
    for (const A of this.arrows) {
      const p = prev.probs[A.r][A.c][A.a] + (snap.probs[A.r][A.c][A.a] - prev.probs[A.r][A.c][A.a]) * ease;
      const [dx, dy] = DIRS[A.a];
      const x0 = cx(A.c) + dx * 3;
      const y0 = cy(A.r) + dy * 3;
      const len = 3 + 15 * p;
      const x1 = x0 + dx * len;
      const y1 = y0 + dy * len;
      const hs = 2.5 + 2.5 * p;
      A.line.setAttribute('d', `M${x0.toFixed(1)},${y0.toFixed(1)}L${x1.toFixed(1)},${y1.toFixed(1)}`);
      A.head.setAttribute('d', `M${(x1 + dx * hs).toFixed(1)},${(y1 + dy * hs).toFixed(1)}L${(x1 - dy * hs).toFixed(1)},${(y1 + dx * hs).toFixed(1)}L${(x1 + dy * hs).toFixed(1)},${(y1 - dx * hs).toFixed(1)}Z`);
      const op = (0.25 + 0.75 * p).toFixed(2);
      A.line.setAttribute('stroke-opacity', op);
      A.head.setAttribute('fill-opacity', op);
    }
    const pts = this.pts[i];
    const k = Math.max(1, Math.round(drawn * (pts.length - 1)));
    this.path.setAttribute('points', pts.slice(0, k + 1).join(' '));

    const upto = drawn >= 1 ? snap.ep : snap.ep - 1;
    this.dots.forEach((d, j) => d.setAttribute('visibility', j < upto ? 'visible' : 'hidden'));
    this.avg.setAttribute('points', RLG.avg.slice(0, Math.max(1, upto)).map((v, j) => `${ex(j + 1).toFixed(1)},${ey(v).toFixed(1)}`).join(' '));
    this.marker.setAttribute('x1', ex(snap.ep).toFixed(1));
    this.marker.setAttribute('x2', ex(snap.ep).toFixed(1));

    const steps = snap.path.length - 1;
    const what = snap.end === 'goal' ? `reaches the goal in ${steps} steps` : snap.end === 'pit' ? `falls into the pit after ${steps} steps` : `stops after ${steps} steps without an end`;
    this.readout.textContent = drawn >= 1 ? `episode ${snap.ep}: ${what}, return ${fmt(snap.ret)}` : `episode ${snap.ep}`;
  }
}

customElements.define('rl-grid-plot', RlGridPlot);
