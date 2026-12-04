// <tree-plot>: a decision tree learning its splits by entropy, for the decision trees post.
//
// Top left: 120 loan applicants (income against the share of income going to debt), blue if they repaid and red if
// they defaulted, with the regions of the tree so far. For each split, in breadth-first order, a line sweeps across
// the region being split, first along income and then along debt, while the panels below and to the right trace the
// weighted entropy after splitting at each threshold. The lowest point wins, the region splits and the tree at the
// bottom grows a node. The data come from figures/_export.py in that post (tree-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the finished tree.

import { el, INK, MUTED, RED, BLUE, YELLOW, animateWhileVisible } from './bowl3d.ts';
import { TREE } from './tree-data.ts';

type Split = (typeof TREE.splits)[number];

const W = 640;
const H = 604;
const SWEEP = 1900;
const CHOOSE = 1600;
const PER = 2 * SWEEP + CHOOSE;
const HOLD = 4500;
const S = TREE.splits.length;

const P = { x0: 56, x1: 356, y0: 12, y1: 252, imin: 15, imax: 95, dmin: 0, dmax: 60 };
const R = { x0: 368, x1: 462 }; // debt curve panel, entropy 0..1 left to right
const B = { y0: 264, y1: 358 }; // income curve panel, entropy 1..0 top to bottom
const T = { y0: 428, dy: 52 };

const px = (inc: number) => P.x0 + ((inc - P.imin) / (P.imax - P.imin)) * (P.x1 - P.x0);
const py = (debt: number) => P.y1 - ((debt - P.dmin) / (P.dmax - P.dmin)) * (P.y1 - P.y0);
// Entropy panels are zoomed per split, from just below the best split to the entropy before it.
let LO = 0;
let HI = 1;
const bx = (h: number) => R.x0 + ((h - LO) / (HI - LO)) * (R.x1 - R.x0);
const by = (h: number) => B.y1 - ((h - LO) / (HI - LO)) * (B.y1 - B.y0);
const fmtT = (f: number, t: number) => (f === 0 ? `income < ${Math.round(t)}k` : `debt < ${Math.round(t)} %`);
const nodeX = (path: string) => {
  let x = W / 2;
  let off = 160;
  for (const c of path) {
    x += c === 'L' ? -off : off;
    off /= 2;
  }
  return x;
};

class TreePlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private dyn!: SVGGElement;
  private key = '';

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

    // Axes of the plane and the two entropy panels.
    svg.append(el('line', { x1: P.x0, y1: P.y1, x2: P.x1, y2: P.y1, stroke: INK }), el('line', { x1: P.x0, y1: P.y0, x2: P.x0, y2: P.y1, stroke: INK }));
    for (const v of [20, 40, 60, 80]) text(px(v), B.y1 + 14, `${v}k`);
    for (const v of [0, 20, 40, 60]) text(P.x0 - 6, py(v) + 4, `${v} %`, { 'text-anchor': 'end' });
    text((P.x0 + P.x1) / 2, B.y1 + 30, 'income (k€ per year)', { fill: INK, 'font-size': 12 });
    text(12, (P.y0 + P.y1) / 2, 'debt payments (% of income)', { fill: INK, 'font-size': 12, transform: `rotate(-90 12 ${(P.y0 + P.y1) / 2})` });
    svg.append(el('line', { x1: P.x0, y1: B.y1, x2: P.x1, y2: B.y1, stroke: MUTED, 'stroke-width': 0.8 }));
    svg.append(el('line', { x1: R.x0, y1: P.y0, x2: R.x0, y2: P.y1, stroke: MUTED, 'stroke-width': 0.8 }));

    // Legend.
    const lg = (y: number, fill: string, s: string) => {
      svg.append(el('circle', { cx: 482, cy: y - 4, r: 4, fill }));
      text(492, y, s, { 'text-anchor': 'start', fill: INK });
    };
    lg(24, BLUE, 'repaid');
    lg(42, RED, 'defaulted');
    svg.append(el('line', { x1: 476, y1: 58, x2: 488, y2: 58, stroke: INK, 'stroke-width': 2 }));
    text(492, 62, 'entropy after split', { 'text-anchor': 'start', fill: INK });
    svg.append(el('line', { x1: 476, y1: 76, x2: 488, y2: 76, stroke: MUTED, 'stroke-dasharray': '3 3' }));
    text(492, 80, 'entropy before', { 'text-anchor': 'start', fill: INK });

    this.dyn = el('g');
    svg.append(this.dyn);
    const [xi, xd, lab] = TREE.points;
    xi.forEach((v, i) =>
      svg.append(el('circle', { cx: px(v), cy: py(xd[i]), r: 3.4, fill: lab[i] ? RED : BLUE, stroke: 'white', 'stroke-width': 0.8 })),
    );

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(S * PER);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % (S * PER + HOLD)));
  }

  private draw(t: number) {
    const s = Math.floor(t / PER);
    const local = t - s * PER;
    const phase = s >= S ? 'done' : local < SWEEP ? 'inc' : local < 2 * SWEEP ? 'debt' : 'choose';
    const u = phase === 'inc' ? local / SWEEP : phase === 'debt' ? (local - SWEEP) / SWEEP : 1;
    const key = `${s}|${phase}|${Math.round(u * 120)}`;
    if (key === this.key) return;
    this.key = key;

    const done = TREE.splits.slice(0, Math.min(s, S) + (phase === 'choose' ? 1 : 0));
    const cur: Split | undefined = s < S ? TREE.splits[s] : undefined;
    const g = this.dyn;
    g.replaceChildren();
    const add = <E extends SVGElement>(e: E) => (g.append(e), e);
    const txt = (x: number, y: number, str: string, attrs: Record<string, string | number> = {}) => {
      const e = add(el('text', { x, y, fill: INK, 'font-size': 11, 'text-anchor': 'middle', ...attrs }));
      e.textContent = str;
    };

    // Leaves of the current tree: start from the root region and apply every committed split.
    type Leaf = { path: string; b: number[][]; n: number; bad: number };
    let leaves: Leaf[] = [{ path: '', b: [[P.imin, P.imax], [P.dmin, P.dmax]], n: TREE.points[2].length, bad: TREE.points[2].reduce((a, v) => a + v, 0) }];
    for (const sp of done) {
      const i = leaves.findIndex((l) => l.path === sp.path);
      const lf = leaves[i];
      const bl = lf.b.map((r) => [...r]);
      const br = lf.b.map((r) => [...r]);
      bl[sp.feature][1] = sp.t;
      br[sp.feature][0] = sp.t;
      leaves.splice(i, 1, { path: sp.path + 'L', b: bl, n: sp.left[0], bad: sp.left[1] }, { path: sp.path + 'R', b: br, n: sp.right[0], bad: sp.right[1] });
    }
    for (const l of leaves) {
      add(el('rect', {
        x: px(l.b[0][0]), y: py(l.b[1][1]), width: px(l.b[0][1]) - px(l.b[0][0]), height: py(l.b[1][0]) - py(l.b[1][1]),
        fill: l.bad * 2 > l.n ? RED : BLUE, 'fill-opacity': 0.1,
      }));
    }
    for (const sp of done) {
      const [bi, bd] = sp.bounds;
      if (sp.feature === 0) add(el('line', { x1: px(sp.t), y1: py(bd[0]), x2: px(sp.t), y2: py(bd[1]), stroke: INK, 'stroke-width': 1.6 }));
      else add(el('line', { x1: px(bi[0]), y1: py(sp.t), x2: px(bi[1]), y2: py(sp.t), stroke: INK, 'stroke-width': 1.6 }));
    }

    // The region being split, the sweep line and the entropy curves.
    let msg = '';
    if (cur) {
      const [bi, bd] = cur.bounds;
      const lo = Math.min(...cur.inc[1], ...cur.debt[1]);
      HI = cur.hBefore + 0.03;
      LO = Math.max(0, lo - 0.15 * (cur.hBefore - lo));
      for (const h of [cur.hBefore, lo]) {
        txt(P.x0 - 6, by(h) + 4, `${h.toFixed(2)} bits`, { 'text-anchor': 'end', fill: MUTED, 'font-size': 10 });
      }
      txt(bx(cur.hBefore), P.y1 + 14, cur.hBefore.toFixed(2), { fill: MUTED, 'font-size': 10 });
      txt(bx(lo), P.y1 + 14, lo.toFixed(2), { fill: MUTED, 'font-size': 10 });
      add(el('rect', { x: px(bi[0]), y: py(bd[1]), width: px(bi[1]) - px(bi[0]), height: py(bd[0]) - py(bd[1]), fill: 'none', stroke: YELLOW, 'stroke-width': 2.5 }));
      add(el('line', { x1: px(bi[0]), y1: by(cur.hBefore), x2: px(bi[1]), y2: by(cur.hBefore), stroke: MUTED, 'stroke-dasharray': '3 3' }));
      add(el('line', { x1: bx(cur.hBefore), y1: py(bd[0]), x2: bx(cur.hBefore), y2: py(bd[1]), stroke: MUTED, 'stroke-dasharray': '3 3' }));
      const curve = (f: 0 | 1, upto: number, faded: boolean) => {
        const [ts, hs] = f === 0 ? cur.inc : cur.debt;
        const pts = ts.map((v, i) => [v, hs[i]] as const).filter(([v]) => v <= upto);
        if (!pts.length) return;
        const d = pts.map(([v, h], i) => (f === 0 ? `${i ? 'L' : 'M'}${px(v).toFixed(1)},${by(h).toFixed(1)}` : `${i ? 'L' : 'M'}${bx(h).toFixed(1)},${py(v).toFixed(1)}`)).join('');
        add(el('path', { d, fill: 'none', stroke: INK, 'stroke-width': 1.8, 'stroke-opacity': faded ? 0.35 : 1 }));
      };
      const lastAt = (f: 0 | 1, x: number) => {
        const [ts, hs] = f === 0 ? cur.inc : cur.debt;
        let j = -1;
        ts.forEach((v, i) => (v <= x ? (j = i) : 0));
        return j < 0 ? null : { t: ts[j], h: hs[j] };
      };
      if (phase === 'inc') {
        const x = bi[0] + u * (bi[1] - bi[0]);
        curve(0, x, false);
        add(el('line', { x1: px(x), y1: py(bd[0]), x2: px(x), y2: py(bd[1]), stroke: YELLOW, 'stroke-width': 2 }));
        const c = lastAt(0, x);
        msg = c ? `trying income < ${Math.round(c.t)}k   entropy ${cur.hBefore.toFixed(2)} → ${c.h.toFixed(2)} bits` : 'trying income';
      } else if (phase === 'debt') {
        curve(0, Infinity, true);
        const x = bd[0] + u * (bd[1] - bd[0]);
        curve(1, x, false);
        add(el('line', { x1: px(bi[0]), y1: py(x), x2: px(bi[1]), y2: py(x), stroke: YELLOW, 'stroke-width': 2 }));
        const c = lastAt(1, x);
        msg = c ? `trying debt < ${Math.round(c.t)} %   entropy ${cur.hBefore.toFixed(2)} → ${c.h.toFixed(2)} bits` : 'trying debt';
      } else {
        curve(0, Infinity, cur.feature !== 0);
        curve(1, Infinity, cur.feature !== 1);
        const [cx, cy] = cur.feature === 0 ? [px(cur.t), by(cur.hAfter)] : [bx(cur.hAfter), py(cur.t)];
        add(el('circle', { cx, cy, r: 5, fill: YELLOW, stroke: INK, 'stroke-width': 1.2 }));
        msg = `best: ${fmtT(cur.feature, cur.t)}   entropy ${cur.hBefore.toFixed(2)} → ${cur.hAfter.toFixed(2)} bits, a gain of ${(cur.hBefore - cur.hAfter).toFixed(2)}`;
      }
    }
    this.readout.textContent = cur
      ? `split ${s + 1} of ${S}   ${msg}`
      : `depth-3 tree   training accuracy ${(TREE.trainAcc * 100).toFixed(1)} %   test accuracy ${(TREE.testAcc * 100).toFixed(1)} %`;

    // The tree: internal nodes show their question, leaves their counts.
    const ny = (path: string) => T.y0 + path.length * T.dy;
    for (const sp of done) {
      for (const c of ['L', 'R']) {
        const p2 = sp.path + c;
        add(el('line', { x1: nodeX(sp.path), y1: ny(sp.path) + 10, x2: nodeX(p2), y2: ny(p2) - 10, stroke: MUTED }));
        txt((nodeX(sp.path) + nodeX(p2)) / 2 + (c === 'L' ? -16 : 16), (ny(sp.path) + ny(p2)) / 2 - 2, c === 'L' ? 'yes' : 'no', { fill: MUTED, 'font-size': 10 });
      }
    }
    for (const sp of done) {
      const x = nodeX(sp.path);
      const y = ny(sp.path);
      add(el('rect', { x: x - 46, y: y - 11, width: 92, height: 21, rx: 4, fill: 'white', stroke: INK }));
      txt(x, y + 4, fmtT(sp.feature, sp.t) + '?');
    }
    for (const l of leaves) {
      const x = nodeX(l.path);
      const y = ny(l.path);
      const active = cur && cur.path === l.path;
      add(el('rect', { x: x - 30, y: y - 11, width: 60, height: 21, rx: 4, fill: l.bad * 2 > l.n ? RED : BLUE, 'fill-opacity': 0.12, stroke: active ? YELLOW : MUTED, 'stroke-width': active ? 2.5 : 1 }));
      const e = add(el('text', { x, y: y + 4, 'font-size': 11, 'text-anchor': 'middle' }));
      const a = el('tspan', { fill: BLUE });
      a.textContent = String(l.n - l.bad);
      const m = el('tspan', { fill: MUTED });
      m.textContent = ' | ';
      const r = el('tspan', { fill: RED });
      r.textContent = String(l.bad);
      e.append(a, m, r);
    }
  }
}

customElements.define('tree-plot', TreePlot);
