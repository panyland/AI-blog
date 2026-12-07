// <icl-plot>: how attention can take a task from the prompt, for the in-context learning post.
//
// The prompt is a row of tokens: four words, each followed by a made-up label (animals get one label, foods the
// other), and then a new word, "dog". Two hand-built attention steps find its label.
//   Step 1: every position looks at the position before it and notes what stood there, so each label now carries
//           "I came after an animal" or "I came after a food".
//   Step 2: the last word, an animal, compares itself with those notes. The labels that came after animals get
//           almost all of its attention weight, and the output is the weighted average of the labels it looked at.
// The prompt "cat mip meat tov bird mip cheese tov dog" gives mip 0.83 and tov 0.05. Then the labels in the prompt
// are swapped and the same two steps, with the same weights, give tov 0.83.
// The numbers come from the post's figures/_experiments.py through in-context-data.ts.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the finished first prompt.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { ICL } from './in-context-data.ts';

type Run = (typeof ICL)['a'];
const N = ICL.a.tokens.length;
const LAST = N - 1;

const W = 640;
const H = 318;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const PURPLE = '#a0478f';
const HL = '#f4c430';
const FILL: Record<string, string> = { mip: '#ecdcea', tov: '#f8dfcd' };
const COLOR: Record<string, string> = { mip: PURPLE, tov: ORANGE };
const BW = 58;
const GAP = 10;
const X0 = (W - (N * BW + (N - 1) * GAP)) / 2;
const cx = (i: number) => X0 + i * (BW + GAP) + BW / 2;
const TOP = 44;
const BOT = 88;
const BAR_X = 150;
const BAR_W = 300;

// timeline (ms): prompt a in full, then prompt b a little faster
const STAGES_A = [2500, 4500, 5500, 5000]; // prompt, step 1, step 2, output
const STAGES_B = [2500, 2500, 3500, 6000];
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const T_A = sum(STAGES_A);
const LOOP = T_A + sum(STAGES_B);

interface State {
  run: Run;
  second: boolean;
  stage: number; // 0 prompt, 1 step 1, 2 step 2, 3 output
  u: number; // 0..1 within the stage
}

function stateAt(t: number): State {
  const second = t >= T_A;
  const stages = second ? STAGES_B : STAGES_A;
  let rest = second ? t - T_A : t;
  let stage = 0;
  while (stage < stages.length - 1 && rest >= stages[stage]) rest -= stages[stage++];
  return { run: second ? ICL.b : ICL.a, second, stage, u: Math.min(1, rest / stages[stage]) };
}

const ease = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

class IclPlot extends HTMLElement {
  private boxes: SVGRectElement[] = [];
  private words: SVGTextElement[] = [];
  private notes: SVGTextElement[] = [];
  private back: SVGPathElement[] = [];
  private arcs: SVGPathElement[] = [];
  private weights: SVGTextElement[] = [];
  private bars: SVGRectElement[] = [];
  private vals: SVGTextElement[] = [];
  private outGroup!: SVGGElement;
  private answer!: SVGTextElement;
  private answerBox!: SVGRectElement;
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
    const defs = el('defs');
    const m = el('marker', { id: 'icl-a', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' });
    m.append(el('path', { d: 'M0 0 L10 5 L0 10 z', fill: MUTED }));
    defs.append(m);
    svg.append(defs);
    const text = (parent: Element, x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      parent.append(t);
      return t;
    };

    text(svg, X0, 16, 'the prompt, one token per box', { 'text-anchor': 'start', fill: BLUE });
    for (let i = 0; i < N; i++) {
      // step 2: an arc from the last word to this position, drawn under the boxes
      const depth = 26 + 11 * (LAST - i);
      const d = i === LAST ? `M${cx(i) - 9} ${BOT + 20} q9 26 18 0` : `M${cx(LAST)} ${BOT + 20} Q${(cx(LAST) + cx(i)) / 2} ${BOT + 20 + depth} ${cx(i)} ${BOT + 20}`;
      const arc = el('path', { d, fill: 'none', stroke: BLUE, 'stroke-linecap': 'round', visibility: 'hidden' });
      svg.append(arc);
      this.arcs.push(arc);
      // step 1: a small arrow from this position back to the one before it
      const b = el('path', { d: i === 0 ? '' : `M${cx(i) - 8} ${TOP - 3} Q${(cx(i) + cx(i - 1)) / 2} ${TOP - 26} ${cx(i - 1) + 8} ${TOP - 3}`, fill: 'none', stroke: MUTED, 'stroke-width': 1.3, 'marker-end': 'url(#icl-a)', visibility: 'hidden' });
      svg.append(b);
      this.back.push(b);
      const r = el('rect', { x: cx(i) - BW / 2, y: TOP, width: BW, height: BOT - TOP, rx: 6, fill: '#fff', stroke: INK, 'stroke-width': 1.5 });
      svg.append(r);
      this.boxes.push(r);
      this.words.push(text(svg, cx(i), TOP + 19, '', { fill: INK, 'font-size': 13.5 }));
      this.notes.push(text(svg, cx(i), TOP + 36, '', { 'font-size': 9.5 }));
      this.weights.push(text(svg, cx(i), BOT + 15, '', { fill: BLUE, 'font-size': 11.5 }));
    }

    // output of step 2
    this.outGroup = el('g') as SVGGElement;
    text(this.outGroup, X0, 228, 'what “dog” collected: the weighted average of the labels', { 'text-anchor': 'start', fill: INK, 'font-size': 12.5 });
    ['mip', 'tov'].forEach((name, k) => {
      const y = 252 + k * 28;
      text(this.outGroup, BAR_X - 12, y + 4.5, name, { 'text-anchor': 'end', fill: INK, 'font-size': 13 });
      const b = el('rect', { x: BAR_X, y: y - 8, width: 0, height: 16, fill: COLOR[name] });
      this.outGroup.append(b);
      this.bars.push(b);
      this.vals.push(text(this.outGroup, BAR_X, y + 4.5, '', { 'text-anchor': 'start', fill: INK, 'font-size': 12 }));
    });
    this.outGroup.append(el('line', { x1: BAR_X, x2: BAR_X, y1: 238, y2: 294, stroke: INK }));
    text(this.outGroup, 556, 246, 'next token');
    this.answerBox = el('rect', { x: 556 - BW / 2, y: 254, width: BW, height: 36, rx: 6, fill: '#fff', stroke: INK, 'stroke-width': 2.5 });
    this.outGroup.append(this.answerBox);
    this.answer = text(this.outGroup, 556, 277, '', { fill: INK, 'font-size': 13.5 });
    svg.append(this.outGroup);

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(T_A - 1);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => this.draw(elapsed % LOOP));
  }

  private draw(t: number) {
    const s = stateAt(t);
    const key = `${s.second}|${s.stage}|${Math.round(s.u * 60)}`;
    if (key === this.last) return;
    this.last = key;
    const { run, stage } = s;
    const grow = stage === 2 ? ease(s.u * 2.5) : 1; // the arcs of step 2 thicken as the stage starts
    for (let i = 0; i < N; i++) {
      const tok = run.tokens[i];
      const isLabel = tok in FILL;
      this.words[i].textContent = tok;
      this.boxes[i].setAttribute('fill', isLabel ? FILL[tok] : '#fff');
      const asking = i === LAST && stage >= 2;
      this.boxes[i].setAttribute('stroke', asking ? '#d4a20f' : INK);
      this.boxes[i].setAttribute('stroke-width', asking ? '3.5' : '1.5');
      // step 1: every position notes what stood before it; only the notes on the labels matter later
      this.back[i].setAttribute('visibility', stage >= 1 && i > 0 ? 'visible' : 'hidden');
      this.back[i].setAttribute('opacity', stage === 1 ? '1' : '0.35');
      this.notes[i].textContent = stage >= 1 && run.before[i] ? `after ${run.before[i]}` : i === LAST && stage >= 2 ? 'an animal' : '';
      this.notes[i].setAttribute('fill', stage >= 2 && (run.before[i] === 'animal' || i === LAST) ? INK : MUTED);
      // step 2: the last word's attention weights
      const w = run.weights[i];
      this.arcs[i].setAttribute('visibility', stage >= 2 ? 'visible' : 'hidden');
      this.arcs[i].setAttribute('stroke-width', (0.8 + 14 * w * grow).toFixed(2));
      this.arcs[i].setAttribute('stroke-opacity', w > 0.1 ? '0.75' : '0.35');
      this.weights[i].textContent = stage >= 2 ? w.toFixed(2) : '';
      this.weights[i].setAttribute('font-weight', w > 0.1 ? '700' : '400');
      this.weights[i].setAttribute('fill', w > 0.1 ? BLUE : MUTED);
    }
    this.outGroup.setAttribute('opacity', stage >= 3 ? '1' : '0.15');
    const g = stage >= 3 ? ease(s.u * 3) : 0;
    run.output.forEach((v, k) => {
      const w = v * BAR_W * g;
      this.bars[k].setAttribute('width', w.toFixed(1));
      this.vals[k].setAttribute('x', (BAR_X + w + 7).toFixed(1));
      this.vals[k].textContent = stage >= 3 ? v.toFixed(2) : '';
    });
    const winner = run.output[0] > run.output[1] ? 'mip' : 'tov';
    this.answer.textContent = stage >= 3 ? winner : '?';
    this.answerBox.setAttribute('fill', stage >= 3 ? FILL[winner] : '#fff');
    const lead = s.second ? 'the labels swapped, the weights unchanged: ' : '';
    this.readout.textContent = [
      s.second ? 'the same model, with the two labels swapped in the prompt' : 'four words with a made-up label each, then a new word',
      `${lead}step 1, every token notes what stood before it`,
      `${lead}step 2, “dog” looks for tokens that came after an animal`,
      `${lead}the answer is ${winner}, taken from the prompt`,
    ][stage];
  }
}

customElements.define('icl-plot', IclPlot);
