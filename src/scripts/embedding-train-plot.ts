// <embedding-train-plot>: word vectors moving from random positions into groups during training, for the
// embeddings post.
//
// The 19 words of the toy language as dots in a 2D embedding space. At the start, each word sits at a random
// position. As "training" goes on, the dots drift (with a little wobble that dies down) to their final places:
// animals (blue) in one direction from the origin, foods (orange) in another, verbs (purple) and function words
// (grey) in two more, and fish (gold) between the animals and the foods. Nothing is trained: the start positions
// come from a fixed pseudo-random generator, the end positions are chosen by hand (the same vectors as the
// cosine-arrows figure and the nearest-neighbour table in the post), and the path between them is interpolated.
// The readout gives the training progress in percent.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end state.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const W = 640;
const H = 470;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const PURPLE = '#a0478f';
const GREY = '#8a929c';
const GOLD = '#f4c430';
const [X0, X1, Y0, Y1] = [-3.0, 4.2, -2.3, 3.0];
const [L, R, T, B] = [20, 620, 66, 456];
const HOLD_START = 1200;
const MOVE = 6500;
const HOLD_END = 3500;
const LOOP = HOLD_START + MOVE + HOLD_END;

type Group = 'animal' | 'food' | 'verb' | 'function' | 'fish';
const COLOR: Record<Group, string> = { animal: BLUE, food: ORANGE, verb: PURPLE, function: GREY, fish: GOLD };
const WORDS: [string, Group, number, number][] = [
  ['cat', 'animal', 1.7, 1.0],
  ['dog', 'animal', 3.4, 2.2],
  ['mouse', 'animal', 1.7, 1.7],
  ['bird', 'animal', 1.5, 2.2],
  ['fish', 'fish', -0.1, 2.5],
  ['meat', 'food', -1.6, 2.0],
  ['cheese', 'food', -1.6, 1.5],
  ['seeds', 'food', -2.1, 1.3],
  ['milk', 'food', -1.9, 0.7],
  ['chases', 'verb', 1.8, -1.5],
  ['eats', 'verb', 2.5, -1.3],
  ['sees', 'verb', 1.4, -1.7],
  ['likes', 'verb', 0.9, -1.8],
  ['drinks', 'verb', 2.2, -0.7],
  ['the', 'function', -1.8, -1.5],
  ['a', 'function', -1.2, -1.6],
  ['and', 'function', -0.6, -1.8],
  ['.', 'function', -2.1, -0.9],
  ['<end>', 'function', -2.0, -0.3],
];

// Fixed pseudo-random start positions and wobble phases, so every loop looks the same.
let seed = 7;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
for (let k = 0; k < 5; k++) rand(); // the first values of this generator are small, so skip them
const START = WORDS.map(() => [-2.4 + 5.8 * rand(), -1.9 + 4.4 * rand()]);
const PHASE = WORDS.map(() => [rand() * 6.28, rand() * 6.28]);

const sx = (x: number) => L + ((x - X0) / (X1 - X0)) * (R - L);
const sy = (y: number) => B - ((y - Y0) / (Y1 - Y0)) * (B - T);

class EmbeddingTrainPlot extends HTMLElement {
  private dots: SVGCircleElement[] = [];
  private labels: SVGTextElement[] = [];
  private readout!: HTMLDivElement;
  private lastPct = -1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    Object.assign(this.style, { display: 'block', width: '100%', maxWidth: `${W}px` });
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });

    svg.append(el('line', { x1: L, x2: R, y1: sy(0), y2: sy(0), stroke: MUTED, 'stroke-width': 0.8, 'stroke-opacity': 0.5 }));
    svg.append(el('line', { x1: sx(0), x2: sx(0), y1: T - 8, y2: B, stroke: MUTED, 'stroke-width': 0.8, 'stroke-opacity': 0.5 }));

    const legend: [string, Group][] = [['animals', 'animal'], ['foods', 'food'], ['verbs', 'verb'], ['function words', 'function'], ['fish', 'fish']];
    let lx = 70;
    legend.forEach(([name, g]) => {
      svg.append(el('circle', { cx: lx, cy: 22, r: 5.5, fill: COLOR[g], stroke: g === 'fish' ? INK : 'white', 'stroke-width': 1 }));
      const t = el('text', { x: lx + 10, y: 26, fill: INK, 'font-size': 13 });
      t.textContent = name;
      svg.append(t);
      lx += 30 + name.length * 7.5;
    });

    WORDS.forEach(([w, g]) => {
      const fish = g === 'fish';
      const c = el('circle', { r: fish ? 7 : 5.5, fill: COLOR[g], stroke: fish ? INK : 'white', 'stroke-width': fish ? 1.4 : 1 });
      const t = el('text', { fill: INK, 'font-size': 13, 'font-weight': fish ? 700 : 400 });
      t.textContent = w;
      svg.append(c, t);
      this.dots.push(c);
      this.labels.push(t);
    });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(1);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => {
      const t = elapsed % LOOP;
      this.draw(Math.min(1, Math.max(0, (t - HOLD_START) / MOVE)));
    });
  }

  // p = training progress from 0 to 1. Fast moves early and slow fine-tuning late, like a falling loss curve.
  private draw(p: number) {
    const s = 1 - (1 - p) ** 2.2;
    const wob = Math.sin(Math.PI * s) * 0.45;
    WORDS.forEach(([, , ex, ey], i) => {
      const [x0, y0] = START[i];
      const [a, b] = PHASE[i];
      const x = x0 + (ex - x0) * s + wob * Math.cos(9 * s + a);
      const y = y0 + (ey - y0) * s + wob * Math.sin(7 * s + b);
      const px = sx(x);
      const py = sy(y);
      this.dots[i].setAttribute('cx', px.toFixed(1));
      this.dots[i].setAttribute('cy', py.toFixed(1));
      const left = x < 0;
      this.labels[i].setAttribute('x', (px + (left ? -9 : 9)).toFixed(1));
      this.labels[i].setAttribute('y', (py + 4.5).toFixed(1));
      this.labels[i].setAttribute('text-anchor', left ? 'end' : 'start');
    });
    const pct = Math.round(p * 100);
    if (pct !== this.lastPct) {
      this.lastPct = pct;
      this.readout.textContent = `training progress ${String(pct).padStart(3, ' ')} %`;
    }
  }
}

customElements.define('embedding-train-plot', EmbeddingTrainPlot);
