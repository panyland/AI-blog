// <sft-plot>: what supervised fine-tuning changes when the model is used, for the instruction tuning post.
//
// Two lanes, each with a prompt (blue boxes) and the tokens the model generates after it (orange boxes), appearing
// one at a time.
//   1. The base model gets the question as plain text and continues it with more questions, "what does the dog
//      eat ? what does the bird eat ? ...", and would go on until the length limit.
//   2. The fine-tuned model gets the question in the chat format, "<user> ... <assistant>", writes "the cat eats
//      fish ." and then the <end> token, where the application stops.
// The generated texts are written by hand to show the behaviour; nothing here comes from a trained model.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows both finished texts.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const W = 640;
const H = 236;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const HL = '#f4c430';
const CHAR = 7.8; // a little more than the width of one 12 px monospace character
const PAD = 12;
const GAP = 5;
const BOX_H = 24;
const X0 = 10;

const LANES = [
  {
    title: 'base model, given the question as plain text',
    prompt: 'what does the cat eat ?'.split(' '),
    out: 'what does the dog eat ? what does the bird eat ? …'.split(' '),
    y: 46,
    each: 430,
    text: 'the base model continues the question with more questions, up to the length limit',
  },
  {
    title: 'after supervised fine-tuning, given the question in the chat format',
    prompt: '<user> what does the cat eat ? <assistant>'.split(' '),
    out: 'the cat eats fish . <end>'.split(' '),
    y: 170,
    each: 700,
    text: 'the fine-tuned model writes one answer and then <end>, where the application stops',
  },
];

const LEAD = 1200;
const HOLD1 = 2200;
const HOLD2 = 4500;
const T1 = LEAD + LANES[0].out.length * LANES[0].each; // lane 1 finished
const T2 = T1 + HOLD1; // lane 2 starts
const T3 = T2 + LANES[1].out.length * LANES[1].each; // lane 2 finished
const LOOP = T3 + HOLD2;

class SftPlot extends HTMLElement {
  private out: SVGGElement[][] = [[], []];
  private stop!: SVGTextElement;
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
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12.5, 'text-anchor': 'start', ...attrs });
      t.textContent = s;
      svg.append(t);
      return t;
    };
    /** Draws one row of token boxes starting at x and returns the groups and the x after the last box. */
    const row = (tokens: string[], x: number, y: number, color: string) => {
      const groups: SVGGElement[] = [];
      for (const tok of tokens) {
        const w = tok.length * CHAR + PAD;
        const g = el('g');
        const end = tok === '<end>';
        g.append(el('rect', { x, y: y - BOX_H / 2, width: w, height: BOX_H, rx: 5, fill: end ? HL : '#fff', stroke: color, 'stroke-width': 1.5 }));
        const t = el('text', { x: x + w / 2, y: y + 4, fill: INK, 'font-size': 12, 'text-anchor': 'middle', 'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' });
        t.textContent = tok;
        g.append(t);
        svg.append(g);
        groups.push(g);
        x += w + GAP;
      }
      return { groups, x };
    };

    LANES.forEach((lane, i) => {
      text(X0, lane.y - 24, lane.title, { fill: INK, 'font-size': 13 });
      text(X0, lane.y + 4, 'prompt', { 'font-size': 11.5 });
      row(lane.prompt, X0 + 62, lane.y, BLUE);
      text(X0, lane.y + 36, 'the model', { 'font-size': 11.5 });
      const r = row(lane.out, X0 + 62, lane.y + 32, ORANGE);
      this.out[i] = r.groups;
      if (i === 1) this.stop = text(r.x + 6, lane.y + 36, 'stop', { fill: ORANGE, 'font-size': 12.5 });
    });
    svg.append(el('line', { x1: X0, x2: W - X0, y1: 116, y2: 116, stroke: '#e3e8df' }));

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(LOOP - 1);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % LOOP));
  }

  private draw(t: number) {
    const n0 = Math.max(0, Math.min(LANES[0].out.length, Math.floor((t - LEAD) / LANES[0].each) + 1));
    const n1 = Math.max(0, Math.min(LANES[1].out.length, Math.floor((t - T2) / LANES[1].each) + 1));
    const shown0 = t < LEAD ? 0 : n0;
    const shown1 = t < T2 ? 0 : n1;
    const key = `${shown0}|${shown1}`;
    if (key === this.last) return;
    this.last = key;
    this.out[0].forEach((g, i) => g.setAttribute('visibility', i < shown0 ? 'visible' : 'hidden'));
    this.out[1].forEach((g, i) => g.setAttribute('visibility', i < shown1 ? 'visible' : 'hidden'));
    this.stop.setAttribute('visibility', shown1 === LANES[1].out.length ? 'visible' : 'hidden');
    this.readout.textContent = t < T2 ? LANES[0].text : LANES[1].text;
  }
}

customElements.define('sft-plot', SftPlot);
