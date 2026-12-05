// <attention-weights-plot>: one attention head at work on short sentences, for the attention and transformers post.
//
// Left: the words of a sentence in a row. One word at a time is the query (highlighted); arcs go from it to every
// word, as thick and as dark as the attention weight it gives that word, and the weights are written under the
// words. Right: the full table of weights, one row per query word, filled in row by row as the query moves along.
// The readout gives the query word and its output, the weighted average of the values. Everything is computed here
// from the hand-made embeddings and weight matrices of the post (2 dimensions for queries, keys and values, scores
// divided by √2), so the numbers match the text. After the last word, the next sentence starts.
//
// Attributes:
//   sentences="the cat eats fish|the fish sees the cat"   sentences to cycle through, words from the table below
//   mask="causal"   each word may only look at itself and the words before it (masked cells are greyed out)
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the finished table of the
// first sentence with its last word as the query.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

// embedding dimensions: noun, verb, animal, food, function word
const EMB: Record<string, number[]> = {
  the: [0, 0, 0, 0, 1],
  a: [0, 0, 0, 0, 1],
  cat: [1, 0, 1, 0, 0],
  dog: [1, 0, 1, 0, 0],
  fish: [1, 0, 1, 1, 0],
  meat: [1, 0, 0, 1, 0],
  eats: [0, 1, 0, 1, 0],
  sees: [0, 1, 1, 0, 0],
};
const query = (x: number[]) => [2 * x[0], 2 * x[1]];
const key = (x: number[]) => [2 * x[1], 2 * x[0]];
const value = (x: number[]) => [x[2], x[3]];

const W = 640;
const H = 214;
const BLUE = '#0072b2';
const HL = '#f4c430';
const WORD_Y = 150;
const LEFT = [58, 430];
const CELL = 30;
const GX = 470 + 6;
const GY = 42;
const GROW = 700;
const HOLD = 1900;
const STEP = GROW + HOLD;
const END_PAUSE = 2200;

interface Sentence {
  words: string[];
  weights: number[][];
  outputs: number[][];
}

function attend(words: string[], causal: boolean): Sentence {
  const X = words.map((w) => EMB[w] ?? EMB.the);
  const Q = X.map(query);
  const K = X.map(key);
  const V = X.map(value);
  const weights = Q.map((q, i) => {
    const s = K.map((k, j) => (causal && j > i ? -Infinity : (q[0] * k[0] + q[1] * k[1]) / Math.SQRT2));
    const m = Math.max(...s);
    const e = s.map((v) => Math.exp(v - m));
    const sum = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / sum);
  });
  const outputs = weights.map((row) => [0, 1].map((d) => row.reduce((a, w, j) => a + w * V[j][d], 0)));
  return { words, weights, outputs };
}

const fmt = (v: number) => v.toFixed(2);

class AttentionWeightsPlot extends HTMLElement {
  private sents: Sentence[] = [];
  private causal = false;
  private svg!: SVGSVGElement;
  private layer!: SVGGElement;
  private readout!: HTMLDivElement;
  private last = '';
  private starts: number[] = [];
  private total = 0;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.style.display = 'block';
    this.style.width = '100%';
    this.causal = this.getAttribute('mask') === 'causal';
    const spec = this.getAttribute('sentences') ?? 'the cat eats fish|the fish sees the cat';
    this.sents = spec.split('|').map((s) => attend(s.trim().split(/\s+/), this.causal));
    let t = 0;
    for (const s of this.sents) {
      this.starts.push(t);
      t += s.words.length * STEP + END_PAUSE;
    }
    this.total = t;

    this.svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    this.svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) this.svg.setAttribute('aria-label', label);
    Object.assign(this.svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto', display: 'block', margin: '0 auto' });
    this.layer = el('g');
    this.svg.append(this.layer);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, this.svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.render(0, this.sents[0].words.length - 1, 1, true);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % this.total));
  }

  private draw(t: number) {
    let s = 0;
    while (s + 1 < this.sents.length && t >= this.starts[s + 1]) s++;
    const local = t - this.starts[s];
    const n = this.sents[s].words.length;
    const q = Math.min(n - 1, Math.floor(local / STEP));
    const inStep = local - q * STEP;
    const done = local >= n * STEP;
    let u = done ? 1 : Math.min(1, inStep / GROW);
    u = u * u * (3 - 2 * u);
    const key = `${s}:${q}:${u.toFixed(2)}:${done}`;
    if (key === this.last) return;
    this.last = key;
    this.render(s, q, u, done);
  }

  private text(x: number, y: number, s: string, attrs: Record<string, string | number> = {}) {
    const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
    t.textContent = s;
    this.layer.append(t);
    return t;
  }

  private render(s: number, q: number, u: number, done: boolean) {
    const { words, weights, outputs } = this.sents[s];
    const n = words.length;
    this.layer.replaceChildren();
    const gap = (LEFT[1] - LEFT[0]) / n;
    const wx = (j: number) => LEFT[0] + gap * (j + 0.5);

    // arcs from the query word to every word
    const row = weights[q];
    for (let j = 0; j < n; j++) {
      const w = row[j] * u;
      if (this.causal && j > q) continue;
      const attrs = { fill: 'none', stroke: BLUE, 'stroke-width': (0.8 + 9 * w).toFixed(2), 'stroke-opacity': (0.25 + 0.75 * row[j]).toFixed(2), 'stroke-linecap': 'round' };
      if (j === q) {
        this.layer.append(el('ellipse', { cx: wx(j), cy: WORD_Y - 30, rx: 9, ry: 11, ...attrs }));
      } else {
        const x0 = wx(q) + (j > q ? 6 : -6);
        const x1 = wx(j);
        const h = 26 + 24 * Math.abs(j - q);
        const y = WORD_Y - 20;
        this.layer.append(el('path', { d: `M${x0},${y} Q${(x0 + x1) / 2},${y - 2 * h} ${x1},${y}`, ...attrs }));
      }
    }

    // the words, the query highlighted, and the weights underneath
    for (let j = 0; j < n; j++) {
      if (j === q) this.layer.append(el('rect', { x: wx(j) - 28, y: WORD_Y - 17, width: 56, height: 25, rx: 5, fill: HL, 'fill-opacity': 0.55 }));
      this.text(wx(j), WORD_Y, words[j], { fill: INK, 'font-size': 16, 'font-weight': j === q ? 700 : 400 });
      const masked = this.causal && j > q;
      this.text(wx(j), WORD_Y + 28, masked ? '–' : fmt(row[j]), { fill: masked ? '#b8bec7' : INK, 'font-size': 13, opacity: masked ? 1 : u.toFixed(2) });
    }
    this.text(LEFT[0] - 8, WORD_Y + 28, 'weight', { 'text-anchor': 'end', 'font-size': 11 });

    // the table of weights, rows = query words, columns = the words looked at
    const cell = Math.min(CELL, 150 / n);
    for (let j = 0; j < n; j++) this.text(GX + cell * (j + 0.5), GY - 8, words[j], { fill: INK, 'font-size': 11 });
    this.text(GX + (cell * n) / 2, GY - 26, 'looks at', { 'font-size': 11 });
    for (let i = 0; i < n; i++) {
      this.text(GX - 6, GY + cell * (i + 0.5) + 4, words[i], { fill: INK, 'font-size': 11, 'text-anchor': 'end', 'font-weight': i === q && !done ? 700 : 400 });
      const shown = i < q || done ? 1 : i === q ? u : 0;
      for (let j = 0; j < n; j++) {
        const masked = this.causal && j > i;
        const w = weights[i][j];
        this.layer.append(el('rect', {
          x: GX + cell * j, y: GY + cell * i, width: cell, height: cell,
          fill: masked ? '#e6e8ec' : BLUE, 'fill-opacity': masked ? 1 : (0.9 * w * shown).toFixed(3), stroke: '#c9ced6',
        }));
        if (shown > 0 && !masked) this.text(GX + cell * (j + 0.5), GY + cell * (i + 0.5) + 3.5, fmt(w), { fill: w * shown > 0.5 ? '#fff' : INK, 'font-size': 9.5, opacity: shown.toFixed(2) });
      }
    }
    this.layer.append(el('rect', { x: GX, y: GY, width: cell * n, height: cell * n, fill: 'none', stroke: INK }));
    if (!done) this.layer.append(el('rect', { x: GX - 1, y: GY + cell * q - 1, width: cell * n + 2, height: cell + 2, fill: 'none', stroke: HL, 'stroke-width': 2.5 }));

    const o = outputs[q];
    this.readout.textContent = `“${words.join(' ')}”, query “${words[q]}”: output = (animal ${fmt(o[0])}, food ${fmt(o[1])})`;
  }
}

customElements.define('attention-weights-plot', AttentionWeightsPlot);
