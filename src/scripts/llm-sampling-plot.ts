// <llm-sampling-plot>: how temperature, top-k and top-p reshape a next-token distribution, for the large language
// models post.
//
// A made-up language model has given a score to each of 10 tokens after "the cat eats". The bars show the softmax
// probabilities. The loop has three parts:
//   1. temperature: the scores are divided by T before the softmax, and T glides from 1 down to 0.5 (sharper), up
//      to 2 (flatter) and back to 1;
//   2. top-k with k = 3: all but the 3 most likely tokens are greyed out and set to 0, and the 3 kept ones are
//      renormalized so they add up to 1 again;
//   3. top-p with p = 0.9: tokens are added from the most likely down, with a running total, until the total
//      reaches 0.9 (6 tokens, 0.913); the rest are greyed out and set to 0, and the kept ones renormalized.
// The scores are chosen by hand; nothing here comes from a trained model.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the plain distribution at
// T = 1.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const TOKENS = ['fish', 'meat', 'cheese', 'the', 'seeds', 'mouse', 'a', 'milk', 'bird', '.'];
const SCORES = [3.0, 2.4, 1.9, 1.5, 1.3, 1.0, 0.6, 0.3, 0.0, -0.8];
const N = TOKENS.length;
const K = 3;
const P_CUT = 0.9;

const W = 640;
const H = 300;
const LEFT = 52;
const RIGHT = 620;
const TOP = 24;
const BASE = 236;
const YMAX = 0.7;
const SLOT = (RIGHT - LEFT) / N;
const BAR = SLOT * 0.62;
const BLUE = '#0072b2';
const HL = '#f4c430';
const OFF = '#c9ced6';

// timeline (ms)
const T_PATH: [number, number][] = [ // [duration, target T] segments, starting from T = 1
  [1200, 1], [1600, 0.5], [1400, 0.5], [2600, 2], [1400, 2], [1600, 1], [600, 1],
];
const T_LEN = T_PATH.reduce((a, s) => a + s[0], 0);
const FADE = 700;
const RENORM = 900;
const HOLD = 2200;
const RESET = 700;
const K_LEN = 800 + FADE + RENORM + HOLD + RESET;
const ADD = 450; // per token added in top-p
const P_KEEP = (() => {
  const p = softmax(1);
  let c = 0;
  for (let i = 0; i < N; i++) {
    c += p[i];
    if (c >= P_CUT) return i + 1;
  }
  return N;
})();
const P_LEN = 600 + P_KEEP * ADD + 500 + FADE + RENORM + HOLD + RESET;
const LOOP = T_LEN + K_LEN + P_LEN;

function softmax(T: number) {
  const e = SCORES.map((z) => Math.exp(z / T));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
const smooth = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
const yOf = (p: number) => BASE - (Math.min(p, YMAX) / YMAX) * (BASE - TOP);
const mix = (a: string, b: string, u: number) => {
  const h = (s: string, i: number) => parseInt(s.slice(1 + 2 * i, 3 + 2 * i), 16);
  const c = [0, 1, 2].map((i) => Math.round(h(a, i) + (h(b, i) - h(a, i)) * u).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
};

interface State {
  p: number[];
  keep: number; // number of kept tokens (N = all)
  grey: number; // 0..1 how far the cut tokens are greyed
  marked: number; // top-p: tokens marked so far (highlighted outline)
  text: string;
}

function tempAt(t: number) {
  let T = 1;
  let acc = 0;
  for (const [d, target] of T_PATH) {
    if (t < acc + d) return T + (target - T) * smooth((t - acc) / d);
    acc += d;
    T = target;
  }
  return T;
}

function cutState(t: number, keep: number, label: string, lead: number, marked: (t: number) => number, total: (n: number) => string): State {
  const base = softmax(1);
  const kept = base.slice(0, keep).reduce((a, b) => a + b, 0);
  const g = smooth((t - lead) / FADE);
  const r = smooth((t - lead - FADE) / RENORM);
  const back = smooth((t - lead - FADE - RENORM - HOLD) / RESET);
  const on = r * (1 - back);
  const p = base.map((v, i) => (i < keep ? v + (v / kept - v) * on : v * (1 - on)));
  const m = marked(t);
  let text = `${label}: ${total(m)}`;
  if (t >= lead + FADE) text = `${label}: keep ${keep} tokens, renormalize so they add up to 1`;
  return { p, keep, grey: g * (1 - back), marked: back > 0 ? 0 : m, text };
}

function stateAt(t: number): State {
  if (t < T_LEN) {
    const T = tempAt(t);
    return { p: softmax(T), keep: N, grey: 0, marked: 0, text: `temperature T = ${T.toFixed(2)}` };
  }
  t -= T_LEN;
  if (t < K_LEN) {
    return cutState(t, K, `top-k, k = ${K}`, 800, () => (t >= 400 ? K : 0), (m) => (m ? `the ${K} most likely tokens` : 'temperature T = 1.00'));
  }
  t -= K_LEN;
  const base = softmax(1);
  const lead = 600 + P_KEEP * ADD + 500;
  const marked = (u: number) => Math.max(0, Math.min(P_KEEP, Math.floor((u - 600) / ADD) + 1));
  const total = (m: number) => {
    if (m === 0) return 'add the most likely tokens until they reach 0.9';
    const c = base.slice(0, m).reduce((a, b) => a + b, 0);
    return `running total ${c.toFixed(2)}${m === P_KEEP ? ` ≥ ${P_CUT}` : ''}`;
  };
  return cutState(t, P_KEEP, `top-p, p = ${P_CUT}`, lead, (u) => (u < 600 ? 0 : marked(u)), total);
}

class LlmSamplingPlot extends HTMLElement {
  private bars: SVGRectElement[] = [];
  private vals: SVGTextElement[] = [];
  private outlines: SVGRectElement[] = [];
  private readout!: HTMLDivElement;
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

    for (let k = 0; k <= 7; k++) {
      const p = k / 10;
      const y = yOf(p);
      svg.append(el('line', { x1: LEFT, x2: RIGHT, y1: y, y2: y, stroke: '#e3e8df' }));
      text(LEFT - 8, y + 4, p.toFixed(1), { 'text-anchor': 'end' });
    }
    text(14, (TOP + BASE) / 2, 'probability', { transform: `rotate(-90 14 ${(TOP + BASE) / 2})`, fill: INK });
    for (let i = 0; i < N; i++) {
      const x = LEFT + i * SLOT + (SLOT - BAR) / 2;
      const o = el('rect', { x: x - 3, y: TOP, width: BAR + 6, height: BASE - TOP + 3, fill: HL, 'fill-opacity': 0.35, rx: 3, visibility: 'hidden' });
      svg.append(o);
      this.outlines.push(o);
      const b = el('rect', { x, width: BAR, y: BASE, height: 0, fill: BLUE });
      svg.append(b);
      this.bars.push(b);
      this.vals.push(text(x + BAR / 2, BASE - 4, '', { fill: INK, 'font-size': 11.5 }));
      text(x + BAR / 2, BASE + 20, TOKENS[i], { fill: INK, 'font-size': 13 });
    }
    svg.append(el('line', { x1: LEFT, x2: RIGHT, y1: BASE, y2: BASE, stroke: INK }));
    text((LEFT + RIGHT) / 2, BASE + 46, 'next token after “the cat eats”', { fill: MUTED, 'font-size': 12.5 });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(0);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % LOOP));
  }

  private draw(t: number) {
    const s = stateAt(t);
    const key = `${s.p.map((v) => v.toFixed(3)).join(',')}|${s.grey.toFixed(2)}|${s.marked}|${s.text}`;
    if (key === this.last) return;
    this.last = key;
    for (let i = 0; i < N; i++) {
      const y = yOf(s.p[i]);
      const cut = i >= s.keep;
      this.bars[i].setAttribute('y', y.toFixed(1));
      this.bars[i].setAttribute('height', (BASE - y).toFixed(1));
      this.bars[i].setAttribute('fill', cut ? mix(BLUE, OFF, s.grey) : BLUE);
      this.vals[i].setAttribute('y', (y - 4).toFixed(1));
      this.vals[i].textContent = s.p[i].toFixed(2);
      this.vals[i].setAttribute('fill', cut && s.grey > 0.5 ? MUTED : INK);
      this.outlines[i].setAttribute('visibility', i < s.marked ? 'visible' : 'hidden');
    }
    this.readout.textContent = s.text;
  }
}

customElements.define('llm-sampling-plot', LlmSamplingPlot);
