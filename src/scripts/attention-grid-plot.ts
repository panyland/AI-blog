// <attention-grid-plot>: the whole attention computation on one sentence as a grid, for the attention and
// transformers post.
//
// The words of "the cat eats fish" run down the left (as queries) and along the top (as keys), each with its
// 5-number embedding drawn as a strip of squares (noun, verb, animal, food, function word). The animation goes
// through the steps in order:
//   1. W_Q turns each row word's embedding into its query, one word at a time.
//   2. W_K turns each column word's embedding into its key.
//   3. Each grid cell gets its score, the dot product of the row's query and the column's key, divided by √2.
//   4. A softmax along each row turns the scores into weights; the cells are shaded by weight.
//   5. W_V turns each column word's embedding into its value, shown under the grid.
//   6. Each row's output, the weighted average of the values, appears on the right.
// The line under the grid shows the arithmetic of the current step. Everything is computed here from the
// hand-made embeddings and matrices of the post, so the numbers match the text.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the finished grid.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const WORDS = ['the', 'cat', 'eats', 'fish'];
const EMB: Record<string, number[]> = {
  the: [0, 0, 0, 0, 1],
  cat: [1, 0, 1, 0, 0],
  eats: [0, 1, 0, 1, 0],
  fish: [1, 0, 1, 1, 0],
};
const X = WORDS.map((w) => EMB[w]);
const Q = X.map((x) => [2 * x[0], 2 * x[1]]);
const K = X.map((x) => [2 * x[1], 2 * x[0]]);
const V = X.map((x) => [x[2], x[3]]);
const S = Q.map((q) => K.map((k) => (q[0] * k[0] + q[1] * k[1]) / Math.SQRT2));
const A = S.map((row) => {
  const e = row.map(Math.exp);
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / z);
});
const O = A.map((a) => [0, 1].map((d) => a.reduce((s, w, j) => s + w * V[j][d], 0)));
const n = WORDS.length;

const W = 640;
const H = 388;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const PURPLE = '#a0478f';
const HL = '#f4c430';
const CW = 70;
const CH = 42;
const GX = 250;
const GY = 130;
const SQ = 9;

const PH = [
  { name: 'emb', n: 1, ms: 2200 },
  { name: 'q', n, ms: 1100 },
  { name: 'k', n, ms: 1100 },
  { name: 's', n: n * n, ms: 650 },
  { name: 'w', n, ms: 1500 },
  { name: 'v', n, ms: 1000 },
  { name: 'o', n, ms: 1900 },
  { name: 'hold', n: 1, ms: 4000 },
];
const TOTAL = PH.reduce((a, p) => a + p.n * p.ms, 0);

const f2 = (v: number) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2)).replace('-', '−');
const vec = (v: number[], d = 0) => `(${v.map((x) => (d ? f2(x) : String(x))).join(', ')})`;

class AttentionGridPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private calc!: SVGTextElement;
  private qText: SVGTextElement[] = [];
  private kText: SVGTextElement[] = [];
  private vText: SVGTextElement[] = [];
  private oText: SVGTextElement[] = [];
  private qArrow: SVGGElement[] = [];
  private kArrow: SVGGElement[] = [];
  private vArrow: SVGGElement[] = [];
  private cellBg: SVGRectElement[][] = [];
  private cellText: SVGTextElement[][] = [];
  private rowHl: SVGRectElement[] = [];
  private colHl: SVGRectElement[] = [];
  private cellHl!: SVGRectElement;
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
      const t = el('text', { x, y, fill: INK, 'font-size': 13, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      svg.append(t);
      return t;
    };
    const strip = (x: number, y: number, e: number[]) => {
      e.forEach((v, d) => svg.append(el('rect', { x: x + d * (SQ + 2), y, width: SQ, height: SQ, fill: v ? INK : 'white', 'fill-opacity': v ? 0.75 : 1, stroke: MUTED, 'stroke-width': 0.7 })));
    };
    const arrow = (x1: number, y1: number, x2: number, y2: number, lab: string, color: string, lx: number, ly: number) => {
      const g = el('g', { opacity: 0.18 });
      g.append(el('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': 1.6 }));
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const p = (a: number, r: number) => `${(x2 - r * Math.cos(ang + a)).toFixed(1)},${(y2 - r * Math.sin(ang + a)).toFixed(1)}`;
      g.append(el('polygon', { points: `${x2},${y2} ${p(0.45, 7)} ${p(-0.45, 7)}`, fill: color }));
      const t = el('text', { x: lx, y: ly, fill: color, 'font-size': 13, 'text-anchor': 'middle', 'font-style': 'italic' });
      t.textContent = 'W';
      const sub = el('tspan', { dy: 3, 'font-size': 10 });
      sub.textContent = lab;
      t.append(sub);
      g.append(t);
      svg.append(g);
      return g;
    };

    // highlight bands (behind everything)
    for (let i = 0; i < n; i++) {
      const r = el('rect', { x: 8, y: GY + i * CH + 2, width: GX - 12, height: CH - 4, rx: 4, fill: HL, 'fill-opacity': 0.4, visibility: 'hidden' });
      svg.append(r);
      this.rowHl.push(r);
    }
    for (let j = 0; j < n; j++) {
      const r = el('rect', { x: GX + j * CW + 3, y: 8, width: CW - 6, height: GY - 12, rx: 4, fill: HL, 'fill-opacity': 0.4, visibility: 'hidden' });
      svg.append(r);
      this.colHl.push(r);
    }

    // column side: word, embedding, W_K arrow, key
    text(GX - 10, 92, 'keys', { 'text-anchor': 'end', fill: ORANGE, 'font-weight': 600 });
    text(GX - 10, 30, 'embedding', { 'text-anchor': 'end', fill: MUTED, 'font-size': 11 });
    for (let j = 0; j < n; j++) {
      const cx = GX + j * CW + CW / 2;
      text(cx, 22, WORDS[j], { 'font-weight': 600 });
      strip(cx - (5 * SQ + 8) / 2, 30, X[j]);
      this.kArrow.push(arrow(cx, 44, cx, 76, 'K', ORANGE, cx + 18, 64));
      this.kText.push(text(cx, 92, '', { fill: ORANGE, 'font-weight': 600 }));
    }
    // row side: word, embedding, W_Q arrow, query
    text(205, GY - 12, 'queries', { fill: BLUE, 'font-weight': 600 });
    text(91, GY - 12, 'embedding', { fill: MUTED, 'font-size': 11 });
    for (let i = 0; i < n; i++) {
      const cy = GY + i * CH + CH / 2;
      text(16, cy + 4, WORDS[i], { 'text-anchor': 'start', 'font-weight': 600 });
      strip(68, cy - SQ / 2, X[i]);
      this.qArrow.push(arrow(126, cy, 168, cy, 'Q', BLUE, 145, cy - 9));
      this.qText.push(text(205, cy + 4, '', { fill: BLUE, 'font-weight': 600 }));
    }
    // grid
    for (let i = 0; i < n; i++) {
      this.cellBg.push([]);
      this.cellText.push([]);
      for (let j = 0; j < n; j++) {
        const bg = el('rect', { x: GX + j * CW, y: GY + i * CH, width: CW, height: CH, fill: BLUE, 'fill-opacity': 0 });
        svg.append(bg, el('rect', { x: GX + j * CW, y: GY + i * CH, width: CW, height: CH, fill: 'none', stroke: '#c9ced6' }));
        this.cellBg[i].push(bg);
        this.cellText[i].push(text(GX + j * CW + CW / 2, GY + i * CH + CH / 2 + 5, '', { 'font-size': 14 }));
      }
    }
    svg.append(el('rect', { x: GX, y: GY, width: n * CW, height: n * CH, fill: 'none', stroke: INK }));
    this.cellHl = el('rect', { width: CW, height: CH, fill: 'none', stroke: INK, 'stroke-width': 2.5, visibility: 'hidden' });
    svg.append(this.cellHl);
    // values under the grid, outputs on the right
    const vy = GY + n * CH;
    text(GX - 10, vy + 46, 'values', { 'text-anchor': 'end', fill: PURPLE, 'font-weight': 600 });
    for (let j = 0; j < n; j++) {
      const cx = GX + j * CW + CW / 2;
      this.vArrow.push(arrow(cx, vy + 6, cx, vy + 28, 'V', PURPLE, cx + 18, vy + 22));
      this.vText.push(text(cx, vy + 46, '', { fill: PURPLE, 'font-weight': 600 }));
    }
    text(GX + n * CW + 59, GY - 12, 'output', { 'font-weight': 600 });
    for (let i = 0; i < n; i++) this.oText.push(text(GX + n * CW + 59, GY + i * CH + CH / 2 + 5, '', { 'font-weight': 600 }));
    this.calc = text(W / 2, H - 14, '', { 'font-size': 13.5 });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(TOTAL - 1);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % TOTAL));
  }

  private draw(t: number) {
    let p = 0;
    let acc = 0;
    while (p < PH.length - 1 && t >= acc + PH[p].n * PH[p].ms) {
      acc += PH[p].n * PH[p].ms;
      p++;
    }
    const k = Math.min(PH[p].n - 1, Math.floor((t - acc) / PH[p].ms));
    const key = `${p}:${k}`;
    if (key === this.last) return;
    this.last = key;
    const ph = PH[p].name;
    const order = PH.map((x) => x.name);
    // how far each step has got: -1 not started, otherwise index of the last finished item
    const done = (name: string, count: number) => {
      const i = order.indexOf(name);
      return p > i ? count - 1 : p === i ? k : -1;
    };
    const dq = done('q', n), dk = done('k', n), ds = done('s', n * n), dw = done('w', n), dv = done('v', n), dout = done('o', n);

    for (let i = 0; i < n; i++) {
      this.qText[i].textContent = i <= dq ? vec(Q[i]) : '';
      this.kText[i].textContent = i <= dk ? vec(K[i]) : '';
      this.vText[i].textContent = i <= dv ? vec(V[i]) : '';
      this.oText[i].textContent = i <= dout ? vec(O[i], 2) : '';
      this.qArrow[i].setAttribute('opacity', ph === 'q' && i === k ? '1' : i <= dq ? '0.45' : '0.18');
      this.kArrow[i].setAttribute('opacity', ph === 'k' && i === k ? '1' : i <= dk ? '0.45' : '0.18');
      this.vArrow[i].setAttribute('opacity', ph === 'v' && i === k ? '1' : i <= dv ? '0.45' : '0.18');
      for (let j = 0; j < n; j++) {
        const weighted = i <= dw;
        this.cellText[i][j].textContent = weighted ? f2(A[i][j]) : i * n + j <= ds ? f2(S[i][j]) : '';
        this.cellText[i][j].setAttribute('font-weight', weighted ? '600' : '400');
        this.cellBg[i][j].setAttribute('fill-opacity', weighted ? (0.08 + 0.6 * A[i][j]).toFixed(2) : '0');
      }
    }
    const rows = new Set<number>();
    const cols = new Set<number>();
    let cell: [number, number] | null = null;
    let msg = '';
    let calc = '';
    const w = (i: number) => WORDS[i];
    if (ph === 'emb') {
      msg = 'each word starts as its embedding: noun, verb, animal, food, function word';
    } else if (ph === 'q') {
      rows.add(k);
      msg = 'the query matrix turns each embedding into a query, what the word looks for';
      calc = `q(${w(k)}) = W_Q x(${w(k)}) = (2 × noun, 2 × verb) = ${vec(Q[k])}`;
    } else if (ph === 'k') {
      cols.add(k);
      msg = 'the key matrix turns each embedding into a key, what the word offers';
      calc = `k(${w(k)}) = W_K x(${w(k)}) = (2 × verb, 2 × noun) = ${vec(K[k])}`;
    } else if (ph === 's') {
      const i = Math.floor(k / n), j = k % n;
      rows.add(i);
      cols.add(j);
      cell = [i, j];
      const dot = Q[i][0] * K[j][0] + Q[i][1] * K[j][1];
      msg = 'each cell: how well the row word’s query matches the column word’s key';
      calc = `score = q(${w(i)}) · k(${w(j)}) / √2 = ${vec(Q[i])} · ${vec(K[j])} / √2 = ${dot} / √2 = ${f2(S[i][j])}`;
    } else if (ph === 'w') {
      rows.add(k);
      msg = 'a softmax along each row turns the scores into weights that add up to 1';
      calc = `softmax(${S[k].map(f2).join(', ')}) = (${A[k].map(f2).join(', ')})`;
    } else if (ph === 'v') {
      cols.add(k);
      msg = 'the value matrix turns each embedding into a value, what the word hands over';
      calc = `v(${w(k)}) = W_V x(${w(k)}) = (animal, food) = ${vec(V[k])}`;
    } else if (ph === 'o') {
      rows.add(k);
      msg = 'each output is the weighted average of the values, with the row’s weights';
      calc = `o(${w(k)}) = ${A[k].map((a, j) => `${f2(a)}·${vec(V[j])}`).join(' + ')} = ${vec(O[k], 2)}`;
    } else {
      msg = '"fish" took most of its information from "eats", so its output is mostly food';
    }
    this.rowHl.forEach((r, i) => r.setAttribute('visibility', rows.has(i) ? 'visible' : 'hidden'));
    this.colHl.forEach((r, j) => r.setAttribute('visibility', cols.has(j) ? 'visible' : 'hidden'));
    if (cell) {
      this.cellHl.setAttribute('x', String(GX + cell[1] * CW));
      this.cellHl.setAttribute('y', String(GY + cell[0] * CH));
      this.cellHl.setAttribute('visibility', 'visible');
    } else this.cellHl.setAttribute('visibility', 'hidden');
    this.readout.textContent = msg;
    // the arithmetic line, with W_Q, W_K and W_V written with real subscripts
    this.calc.textContent = '';
    calc.split(/(W_[QKV])/).forEach((part) => {
      const m = part.match(/^W_([QKV])$/);
      const t = el('tspan', {});
      t.textContent = m ? 'W' : part;
      this.calc.append(t);
      if (m) {
        const sub = el('tspan', { dy: 3, 'font-size': 10 });
        sub.textContent = m[1];
        const back = el('tspan', { dy: -3 });
        back.textContent = '';
        this.calc.append(sub, back);
      }
    });
  }
}

customElements.define('attention-grid-plot', AttentionGridPlot);
