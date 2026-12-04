// <boost-tree-plot>: gradient boosting on the loan applicants, tree by tree, for the random forests and boosting post.
//
// Top left: the 120 applicants from the decision trees post, blue if they repaid and red if they defaulted, over a
// background shaded by the ensemble's predicted probability of default. Each dot's size is its residual, the label
// minus the predicted probability, so applicants the ensemble already gets right shrink. The first two trees are grown
// with the full split search of the decision trees animation, but on the residuals: a line sweeps across each region
// while the side panels trace the squared error of the residuals after splitting there. Each finished tree adds its
// leaf corrections (log-odds, already multiplied by the learning rate) to the sum, the background and the residuals
// update, and the chain at the bottom grows. Trees 3 to 50 are then shown quickly. The data come from
// figures/_export_loans.py in that post (boost-tree-data.ts).
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the ensemble after 5 trees.

import { el, INK, MUTED, RED, BLUE, YELLOW, animateWhileVisible } from './bowl3d.ts';
import { BTREE } from './boost-tree-data.ts';

type Tree = (typeof BTREE.trees)[number];
type Search = (typeof BTREE.searches)[number][number];

const W = 640;
const H = 640;
const P = { x0: 56, x1: 356, y0: 12, y1: 252, imin: 15, imax: 95, dmin: 0, dmax: 60 };
const R = { x0: 368, x1: 462 };
const B = { y0: 264, y1: 358 };
const CH = { y: 446 };
const TR = { y0: 512, dy: 52 };

const px = (inc: number) => P.x0 + ((inc - P.imin) / (P.imax - P.imin)) * (P.x1 - P.x0);
const py = (debt: number) => P.y1 - ((debt - P.dmin) / (P.dmax - P.dmin)) * (P.y1 - P.y0);
let LO = 0;
let HI = 1;
const bx = (h: number) => R.x0 + ((h - LO) / (HI - LO)) * (R.x1 - R.x0);
const by = (h: number) => B.y1 - ((h - LO) / (HI - LO)) * (B.y1 - B.y0);
const fmtT = (f: number, t: number) => (f === 0 ? `income < ${Math.round(t)}k` : `debt < ${Math.round(t)} %`);
const fmtV = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
const nodeX = (path: string) => {
  let x = W / 2;
  let off = 150;
  for (const c of path) {
    x += c === 'L' ? -off : off;
    off /= 2;
  }
  return x;
};
const fi = (m: number) => BTREE.frames.findIndex((f) => f.m === m);
// A colour mixed with white, so the background cells can be opaque and overlap without seams.
const tint = (hex: string, a: number) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${c.map((v) => Math.round(255 + (v - 255) * a)).join(',')})`;
};
const radius = (r: number) => 1.6 + 6.5 * Math.abs(r);

// What one moment of the animation shows.
type View = {
  bg: number; // frame index for the background
  resA: number; // frame index for the dot sizes, blended into resB by u
  resB: number;
  tree: number; // index of the tree in the diagram, -1 for none
  splits: number; // how many of its splits are drawn
  leaves: boolean; // whether its leaf corrections are shown
  chain: number; // trees already added to the sum
  building: boolean; // whether tree `tree` is still being built (dashed in the chain)
  search?: { s: Search; phase: 'inc' | 'debt' | 'choose' };
  msg: string;
};
type Step = { dur: number; view: View };

function timeline(): Step[] {
  const steps: Step[] = [];
  for (let k = 0; k < 2; k++) {
    const sp = k === 0 ? 1 : 0.65;
    const base = { bg: fi(k), resA: fi(k), resB: fi(k), tree: k, splits: 0, leaves: false, chain: k, building: true };
    steps.push({
      dur: 2600 * sp,
      view: {
        ...base,
        msg:
          k === 0
            ? `start: everyone gets the base rate ${(1 / (1 + Math.exp(-BTREE.start))).toFixed(2)}, dot size = residual`
            : 'tree 2 is fitted to the new residuals',
      },
    });
    BTREE.searches[k].forEach((s, j) => {
      const sw = (j === 0 ? 1700 : 1100) * sp;
      steps.push({ dur: sw, view: { ...base, splits: j, search: { s, phase: 'inc' }, msg: '' } });
      steps.push({ dur: sw, view: { ...base, splits: j, search: { s, phase: 'debt' }, msg: '' } });
      steps.push({ dur: 1300 * sp, view: { ...base, splits: j + 1, search: { s, phase: 'choose' }, msg: '' } });
    });
    const full = { ...base, splits: BTREE.trees[k].splits.length };
    steps.push({ dur: 2600 * sp, view: { ...full, leaves: true, msg: 'each leaf holds a correction to the log-odds of default' } });
    steps.push({
      dur: 2600 * sp,
      view: { ...full, leaves: true, bg: fi(k + 1), resB: fi(k + 1), chain: k + 1, building: false, msg: `tree ${k + 1} added` },
    });
  }
  for (const f of BTREE.frames.filter((f) => f.m >= 3)) {
    const i = fi(f.m);
    steps.push({
      dur: f.m === 50 ? 5000 : 1100,
      view: { bg: i, resA: i, resB: i, tree: f.m - 1, splits: 3, leaves: true, chain: f.m, building: false, msg: '' },
    });
  }
  return steps;
}

class BoostTreePlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private dyn!: SVGGElement;
  private cells: SVGRectElement[] = [];
  private dots: SVGCircleElement[] = [];
  private bgShown = -1;
  private key = '';
  private steps = timeline();
  private total = this.steps.reduce((a, s) => a + s.dur, 0);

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

    // Background cells for the predicted probability.
    const [i0, di, ni] = BTREE.grid.inc;
    const [d0, dd, nd] = BTREE.grid.debt;
    for (let r = 0; r < nd; r++) {
      for (let c = 0; c < ni; c++) {
        const inc = i0 + c * di;
        const debt = d0 + r * dd;
        const cell = el('rect', { x: px(inc - di / 2), y: py(debt + dd / 2), width: px(inc + di / 2) - px(inc - di / 2) + 0.6, height: py(debt - dd / 2) - py(debt + dd / 2) + 0.6 });
        svg.append(cell);
        this.cells.push(cell);
      }
    }

    svg.append(el('line', { x1: P.x0, y1: P.y1, x2: P.x1, y2: P.y1, stroke: INK }), el('line', { x1: P.x0, y1: P.y0, x2: P.x0, y2: P.y1, stroke: INK }));
    for (const v of [20, 40, 60, 80]) text(px(v), B.y1 + 14, `${v}k`);
    for (const v of [0, 20, 40, 60]) text(P.x0 - 6, py(v) + 4, `${v} %`, { 'text-anchor': 'end' });
    text((P.x0 + P.x1) / 2, B.y1 + 30, 'income (k€ per year)', { fill: INK, 'font-size': 12 });
    text(12, (P.y0 + P.y1) / 2, 'debt payments (% of income)', { fill: INK, 'font-size': 12, transform: `rotate(-90 12 ${(P.y0 + P.y1) / 2})` });
    svg.append(el('line', { x1: P.x0, y1: B.y1, x2: P.x1, y2: B.y1, stroke: MUTED, 'stroke-width': 0.8 }));
    svg.append(el('line', { x1: R.x0, y1: P.y0, x2: R.x0, y2: P.y1, stroke: MUTED, 'stroke-width': 0.8 }));

    const lg = (y: number, fill: string, s: string) => {
      svg.append(el('circle', { cx: 482, cy: y - 4, r: 4, fill }));
      text(492, y, s, { 'text-anchor': 'start', fill: INK });
    };
    lg(24, BLUE, 'repaid');
    lg(42, RED, 'defaulted');
    text(476, 62, 'dot size: residual', { 'text-anchor': 'start', fill: INK });
    text(476, 80, 'shading: predicted', { 'text-anchor': 'start', fill: INK });
    text(476, 94, 'probability of default', { 'text-anchor': 'start', fill: INK });
    svg.append(el('line', { x1: 476, y1: 110, x2: 488, y2: 110, stroke: INK, 'stroke-width': 2 }));
    text(492, 114, 'squared error after split', { 'text-anchor': 'start', fill: INK });

    this.dyn = el('g');
    svg.append(this.dyn);
    const [xi, xd, lab] = BTREE.points;
    xi.forEach((v, i) => {
      const c = el('circle', { cx: px(v), cy: py(xd[i]), r: 3, fill: lab[i] ? RED : BLUE, stroke: 'white', 'stroke-width': 0.8, 'fill-opacity': 0.9 });
      svg.append(c);
      this.dots.push(c);
    });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const i = fi(5);
      this.render({ bg: i, resA: i, resB: i, tree: 4, splits: 3, leaves: true, chain: 5, building: false, msg: '' }, 1);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % this.total));
  }

  private draw(t: number) {
    let i = 0;
    while (i < this.steps.length - 1 && t >= this.steps[i].dur) t -= this.steps[i++].dur;
    const u = Math.min(1, t / this.steps[i].dur);
    const key = `${i}|${Math.round(u * 100)}`;
    if (key === this.key) return;
    this.key = key;
    this.render(this.steps[i].view, u);
  }

  private render(v: View, u: number) {
    // Background and dot sizes.
    if (v.bg !== this.bgShown) {
      this.bgShown = v.bg;
      BTREE.frames[v.bg].p.forEach((p, j) => {
        const c = this.cells[j];
        c.setAttribute('fill', tint(p >= 0.5 ? RED : BLUE, Math.abs(p - 0.5) * 2 * 0.4));
      });
    }
    const ra = BTREE.frames[v.resA].resid;
    const rb = BTREE.frames[v.resB].resid;
    const w = v.resA === v.resB ? 0 : Math.min(1, u * 1.6);
    this.dots.forEach((d, j) => d.setAttribute('r', radius(ra[j] * (1 - w) + rb[j] * w).toFixed(2)));

    const g = this.dyn;
    g.replaceChildren();
    const add = <E extends SVGElement>(e: E) => (g.append(e), e);
    const txt = (x: number, y: number, str: string, attrs: Record<string, string | number> = {}) => {
      const e = add(el('text', { x, y, fill: INK, 'font-size': 11, 'text-anchor': 'middle', ...attrs }));
      e.textContent = str;
      return e;
    };
    const tree: Tree | undefined = v.tree >= 0 ? BTREE.trees[v.tree] : undefined;

    // The current tree's splits in the plane, and its leaf corrections inside their regions.
    if (tree) {
      for (const sp of tree.splits.slice(0, v.splits)) {
        const [bi, bd] = sp.bounds;
        if (sp.feature === 0) add(el('line', { x1: px(sp.t), y1: py(bd[0]), x2: px(sp.t), y2: py(bd[1]), stroke: INK, 'stroke-width': 1.6 }));
        else add(el('line', { x1: px(bi[0]), y1: py(sp.t), x2: px(bi[1]), y2: py(sp.t), stroke: INK, 'stroke-width': 1.6 }));
      }
      if (v.leaves && v.splits >= tree.splits.length) {
        for (const lf of tree.leaves) {
          const [bi, bd] = lf.bounds;
          const cx = (px(bi[0]) + px(bi[1])) / 2;
          const cy = (py(bd[0]) + py(bd[1])) / 2;
          if (px(bi[1]) - px(bi[0]) < 34 || py(bd[0]) - py(bd[1]) < 16) continue;
          add(el('rect', { x: cx - 20, y: cy - 10, width: 40, height: 17, rx: 3, fill: 'white', 'fill-opacity': 0.85 }));
          txt(cx, cy + 3, fmtV(lf.v), { fill: lf.v > 0 ? RED : BLUE, 'font-weight': 600 });
        }
      }
    }

    // The split search.
    let msg = v.msg;
    if (v.search && tree) {
      const s = v.search.s;
      const node = tree.splits.find((sp) => sp.path === s.path)!;
      const [bi, bd] = node.bounds;
      const lo = Math.min(...s.inc[1], ...s.debt[1]);
      HI = s.before + 0.03 * (s.before - lo) + 1e-6;
      LO = Math.max(0, lo - 0.15 * (s.before - lo));
      txt(P.x0 - 6, by(s.before) + 4, s.before.toFixed(1), { 'text-anchor': 'end', fill: MUTED, 'font-size': 10 });
      txt(P.x0 - 6, by(lo) + 4, lo.toFixed(1), { 'text-anchor': 'end', fill: MUTED, 'font-size': 10 });
      txt(bx(s.before), P.y1 + 14, s.before.toFixed(1), { fill: MUTED, 'font-size': 10 });
      txt(bx(lo), P.y1 + 14, lo.toFixed(1), { fill: MUTED, 'font-size': 10 });
      add(el('rect', { x: px(bi[0]), y: py(bd[1]), width: px(bi[1]) - px(bi[0]), height: py(bd[0]) - py(bd[1]), fill: 'none', stroke: YELLOW, 'stroke-width': 2.5 }));
      add(el('line', { x1: px(bi[0]), y1: by(s.before), x2: px(bi[1]), y2: by(s.before), stroke: MUTED, 'stroke-dasharray': '3 3' }));
      add(el('line', { x1: bx(s.before), y1: py(bd[0]), x2: bx(s.before), y2: py(bd[1]), stroke: MUTED, 'stroke-dasharray': '3 3' }));
      const curve = (f: 0 | 1, upto: number, faded: boolean) => {
        const [ts, hs] = f === 0 ? s.inc : s.debt;
        const pts = ts.map((t, i) => [t, hs[i]] as const).filter(([t]) => t <= upto);
        if (!pts.length) return;
        const d = pts.map(([t, h], i) => (f === 0 ? `${i ? 'L' : 'M'}${px(t).toFixed(1)},${by(h).toFixed(1)}` : `${i ? 'L' : 'M'}${bx(h).toFixed(1)},${py(t).toFixed(1)}`)).join('');
        add(el('path', { d, fill: 'none', stroke: INK, 'stroke-width': 1.8, 'stroke-opacity': faded ? 0.35 : 1 }));
      };
      const lastAt = (f: 0 | 1, x: number) => {
        const [ts, hs] = f === 0 ? s.inc : s.debt;
        let j = -1;
        ts.forEach((t, i) => (t <= x ? (j = i) : 0));
        return j < 0 ? null : { t: ts[j], h: hs[j] };
      };
      const head = `tree ${v.tree + 1}, split ${tree.splits.indexOf(node) + 1} of ${tree.splits.length}   `;
      if (v.search.phase === 'inc') {
        const x = bi[0] + u * (bi[1] - bi[0]);
        curve(0, x, false);
        add(el('line', { x1: px(x), y1: py(bd[0]), x2: px(x), y2: py(bd[1]), stroke: YELLOW, 'stroke-width': 2 }));
        const c = lastAt(0, x);
        msg = head + (c ? `trying income < ${Math.round(c.t)}k   error ${s.before.toFixed(1)} → ${c.h.toFixed(1)}` : 'trying income');
      } else if (v.search.phase === 'debt') {
        curve(0, Infinity, true);
        const x = bd[0] + u * (bd[1] - bd[0]);
        curve(1, x, false);
        add(el('line', { x1: px(bi[0]), y1: py(x), x2: px(bi[1]), y2: py(x), stroke: YELLOW, 'stroke-width': 2 }));
        const c = lastAt(1, x);
        msg = head + (c ? `trying debt < ${Math.round(c.t)} %   error ${s.before.toFixed(1)} → ${c.h.toFixed(1)}` : 'trying debt');
      } else {
        curve(0, Infinity, node.feature !== 0);
        curve(1, Infinity, node.feature !== 1);
        const [cx, cy] = node.feature === 0 ? [px(node.t), by(s.after)] : [bx(s.after), py(node.t)];
        add(el('circle', { cx, cy, r: 5, fill: YELLOW, stroke: INK, 'stroke-width': 1.2 }));
        msg = head + `best: ${fmtT(node.feature, node.t)}   error ${s.before.toFixed(1)} → ${s.after.toFixed(1)}`;
      }
    }
    if (!msg) {
      const f = BTREE.frames[v.bg];
      msg = `trees ${f.m}   training accuracy ${(f.trainAcc * 100).toFixed(1)} %   test accuracy ${(f.testAcc * 100).toFixed(1)} %`;
    } else if (v.msg.startsWith('tree') && v.msg.endsWith('added')) {
      const f = BTREE.frames[v.bg];
      msg += `   training accuracy ${(f.trainAcc * 100).toFixed(1)} %   test accuracy ${(f.testAcc * 100).toFixed(1)} %`;
    }
    this.readout.textContent = msg;

    // The chain: start + tree 1 + tree 2 + ...
    const items: { label: string; kind: 'start' | 'tree' | 'dots'; dashed?: boolean }[] = [{ label: 'start', kind: 'start' }];
    const n = v.chain + (v.building ? 1 : 0);
    const shown = n <= 6 ? [...Array(n).keys()] : [0, 1, 2, 3, -1, n - 1];
    for (const k of shown) items.push(k < 0 ? { label: '…', kind: 'dots' } : { label: `tree ${k + 1}`, kind: 'tree', dashed: v.building && k === n - 1 });
    const gap = 88;
    const x0 = W / 2 - ((items.length - 1) * gap) / 2;
    items.forEach((it, j) => {
      const x = x0 + j * gap;
      if (j > 0) txt(x - gap / 2, CH.y + 4, it.kind === 'dots' ? '+' : `+ ${BTREE.lr} ×`, { fill: MUTED, 'font-size': 10 });
      if (it.kind === 'dots') {
        txt(x, CH.y + 4, '…', { 'font-size': 14 });
        return;
      }
      add(el('rect', { x: x - 30, y: CH.y - 16, width: 60, height: 30, rx: 4, fill: 'white', stroke: it.dashed ? YELLOW : INK, 'stroke-width': it.dashed ? 2 : 1, 'stroke-dasharray': it.dashed ? '4 3' : 'none' }));
      if (it.kind === 'start') {
        txt(x, CH.y - 3, 'start', { 'font-size': 10, fill: MUTED });
        txt(x, CH.y + 10, fmtV(BTREE.start), { 'font-size': 11 });
      } else {
        // A tiny tree glyph.
        const gy = CH.y - 9;
        for (const [a, b, c2, d2] of [[0, 0, -9, 7], [0, 0, 9, 7], [-9, 7, -13, 14], [-9, 7, -5, 14], [9, 7, 5, 14], [9, 7, 13, 14]]) {
          add(el('line', { x1: x - 12 + a, y1: gy + b, x2: x - 12 + c2, y2: gy + d2, stroke: MUTED, 'stroke-width': 1 }));
        }
        txt(x + 6, CH.y + 4, it.label.replace('tree ', '#'), { 'font-size': 10, 'text-anchor': 'start' });
      }
    });
    txt(W / 2, CH.y - 26, 'log-odds of default = the sum of the chain', { fill: MUTED, 'font-size': 10 });

    // The current tree, larger.
    if (!tree) return;
    const ny = (path: string) => TR.y0 + path.length * TR.dy;
    txt(28, TR.y0 + 4, `tree ${v.tree + 1}`, { 'text-anchor': 'start', fill: MUTED, 'font-size': 11 });
    const done = tree.splits.slice(0, v.splits);
    for (const sp of done) {
      for (const c of ['L', 'R']) {
        const p2 = sp.path + c;
        add(el('line', { x1: nodeX(sp.path), y1: ny(sp.path) + 10, x2: nodeX(p2), y2: ny(p2) - 10, stroke: MUTED }));
        txt((nodeX(sp.path) + nodeX(p2)) / 2 + (c === 'L' ? -16 : 16), (ny(sp.path) + ny(p2)) / 2 - 2, c === 'L' ? 'yes' : 'no', { fill: MUTED, 'font-size': 10 });
      }
    }
    for (const sp of done) {
      add(el('rect', { x: nodeX(sp.path) - 46, y: ny(sp.path) - 11, width: 92, height: 21, rx: 4, fill: 'white', stroke: INK }));
      txt(nodeX(sp.path), ny(sp.path) + 4, fmtT(sp.feature, sp.t) + '?');
    }
    // Open ends: nodes not split yet (or leaves).
    const paths = new Set(done.map((s) => s.path));
    const ends = done.length ? done.flatMap((s) => [s.path + 'L', s.path + 'R']).filter((p) => !paths.has(p)) : [''];
    const active = v.search ? v.search.s.path : null;
    for (const p of ends) {
      const lf = tree.leaves.find((l) => l.path === p);
      const show = v.leaves && lf;
      add(el('rect', {
        x: nodeX(p) - 28, y: ny(p) - 11, width: 56, height: 21, rx: 4,
        fill: show ? (lf!.v > 0 ? RED : BLUE) : 'white', 'fill-opacity': show ? 0.12 : 1,
        stroke: active === p ? YELLOW : MUTED, 'stroke-width': active === p ? 2.5 : 1,
      }));
      txt(nodeX(p), ny(p) + 4, show ? fmtV(lf!.v) : '?', { fill: show ? (lf!.v > 0 ? RED : BLUE) : MUTED, 'font-weight': show ? 600 : 400 });
    }
  }
}

customElements.define('boost-tree-plot', BoostTreePlot);
