// <reward-plot>: how a reward model learns from people's comparisons and then judges alone, for the instruction
// tuning post.
//
// Top: one comparison moving through the system. Two answers to the same prompt, with the one people preferred on
// top, go into the reward model (yellow, being trained) one at a time. It gives each a score, the sigmoid of the
// score difference is the probability the model gives to what people chose, the loss is minus its logarithm, and
// the update goes back to the reward model: the winner's score goes up, the loser's down.
// Bottom: the reward model's current score for each of the four answers. To keep every update readable, the reward
// model here is only four numbers, one score per answer, instead of a transformer.
//
// The first three comparisons are shown one by one. Then all 6,000 are played fast and the scores settle near
// 3, 1, −1 and −3. In the last frame the reward model is frozen (grey) and scores a single answer with no person
// and no second answer involved.
// The data comes from the post's figures/_experiments.py through instruction-tuning-data.ts.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end state.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { IT } from './instruction-tuning-data.ts';

const D = IT.rm;
const N = D.answers.length;
const SLOW = D.slow;
const FIRST = D.snap.findIndex((s) => s >= SLOW.length);
const LAST = D.snap.length - 1;

const W = 640;
const H = 384;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const PURPLE = '#a0478f';
const HL = '#f4c430';
const TRAINED = '#f4e3b0';
const FROZEN = '#d9dce1';
// score bars
const ROW0 = 262;
const ROW = 28;
const X0 = 440; // score 0
const UNIT = 38; // pixels per score point
const BAR_H = 16;

// timeline (ms)
const INTRO = 2500;
const PHASE = [0, 1700, 3200, 4700]; // comparison, scores, probability and loss, update
const STEP = 6500;
const MOVE = 800;
const FAST = 8000;
const SETTLE = 800;
const HOLD = 6000;
const T_FAST = INTRO + SLOW.length * STEP;
const T_END = T_FAST + FAST;
const LOOP = T_END + SETTLE + HOLD;

const smooth = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
const lerp = (a: number[], b: number[], u: number) => a.map((v, i) => v + (b[i] - v) * u);
const num = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−');

interface State {
  r: number[];
  step: number; // index into SLOW, or -1
  phase: number; // 0..3 within a slow step, -1 otherwise
  frozen: boolean;
  text: string;
}

function stateAt(t: number): State {
  if (t < INTRO) return { r: SLOW[0].before, step: -1, phase: -1, frozen: false, text: 'before training, every answer has the score 0' };
  if (t < T_FAST) {
    const k = Math.floor((t - INTRO) / STEP);
    const u = t - INTRO - k * STEP;
    const s = SLOW[k];
    let phase = 0;
    for (let i = 0; i < PHASE.length; i++) if (u >= PHASE[i]) phase = i;
    const a = num(s.before[s.w]);
    const b = num(s.before[s.l]);
    const text = [
      `comparison ${k + 1}: people read both answers and preferred the top one`,
      `comparison ${k + 1}: the reward model scores each answer on its own, ${a} and ${b}`,
      `comparison ${k + 1}: it gives what people chose the probability ${s.p.toFixed(2)}, so the loss is ${s.loss.toFixed(2)}`,
      `comparison ${k + 1}: the update raises the winner to ${num(s.after[s.w])} and lowers the loser to ${num(s.after[s.l])}`,
    ][phase];
    return { r: lerp(s.before, s.after, smooth((u - PHASE[3]) / MOVE)), step: k, phase, frozen: false, text };
  }
  if (t < T_END) {
    const x = FIRST + ((t - T_FAST) / FAST) * (LAST - FIRST);
    const i = Math.min(LAST - 1, Math.floor(x));
    const step = Math.round(D.snap[i] + (D.snap[i + 1] - D.snap[i]) * (x - i));
    return {
      r: lerp(D.scores[i], D.scores[i + 1], x - i),
      step: -1,
      phase: -1,
      frozen: false,
      text: `the same step, played fast: comparison ${step.toLocaleString('en-US')} of ${D.n.toLocaleString('en-US')}`,
    };
  }
  return {
    r: lerp(D.scores[LAST], D.end, smooth((t - T_END) / SETTLE)),
    step: -1,
    phase: -1,
    frozen: true,
    text: 'the trained reward model is frozen: one answer in, one score out',
  };
}

class RewardPlot extends HTMLElement {
  private bars: SVGRectElement[] = [];
  private vals: SVGTextElement[] = [];
  private rows: SVGRectElement[] = [];
  private model!: SVGRectElement;
  private status!: SVGTextElement;
  private tagA!: SVGTextElement;
  private tagB!: SVGTextElement;
  private ansA!: SVGTextElement;
  private ansB!: SVGTextElement;
  private boxA!: SVGRectElement;
  private scoreA!: SVGTextElement;
  private scoreB!: SVGTextElement;
  private prob!: SVGTextElement;
  private loss!: SVGTextElement;
  private lossBox!: SVGRectElement;
  private update!: SVGPathElement;
  private updateLabel!: SVGTextElement;
  private second!: SVGGElement; // everything that belongs to the second answer and to training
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
    for (const [id, color] of [['rwd-a', INK], ['rwd-p', PURPLE]]) {
      const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 10, markerHeight: 10, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' });
      m.append(el('path', { d: 'M0 0 L10 5 L0 10 z', fill: color }));
      defs.append(m);
    }
    svg.append(defs);
    this.second = el('g') as SVGGElement;
    const text = (parent: Element, x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      parent.append(t);
      return t;
    };
    const rect = (parent: Element, x0: number, x1: number, y: number, h: number, fill: string, stroke: string) => {
      const r = el('rect', { x: x0, y: y - h / 2, width: x1 - x0, height: h, rx: 6, fill, stroke, 'stroke-width': 1.5 });
      parent.append(r);
      return r;
    };
    const line = (parent: Element, d: string, color = INK, id = 'rwd-a') => {
      const p = el('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.4, 'marker-end': `url(#${id})` });
      parent.append(p);
      return p;
    };

    // left: the prompt and the two answers of one comparison
    text(svg, 10, 16, 'prompt: “what does the cat eat ?”', { 'text-anchor': 'start', fill: BLUE });
    this.tagA = text(svg, 129, 42, '', { fill: ORANGE, 'font-size': 11.5 });
    this.boxA = rect(svg, 8, 250, 64, 32, '#fff', BLUE);
    this.ansA = text(svg, 129, 68.5, '', { fill: INK, 'font-size': 12.5 });
    this.tagB = text(this.second, 129, 122, '', { 'font-size': 11.5 });
    rect(this.second, 8, 250, 144, 32, '#fff', BLUE);
    this.ansB = text(this.second, 129, 148.5, '', { fill: INK, 'font-size': 12.5 });
    // middle: the reward model reads each answer on its own
    this.model = rect(svg, 290, 420, 104, 124, TRAINED, INK);
    text(svg, 355, 100, 'reward model', { fill: INK, 'font-size': 12.5 });
    this.status = text(svg, 355, 117, '', { fill: INK, 'font-size': 11.5 });
    line(svg, 'M250 64 H288');
    line(this.second, 'M250 144 H288');
    line(svg, 'M420 64 H450');
    line(this.second, 'M420 144 H450');
    this.scoreA = text(svg, 488, 68.5, '', { fill: INK, 'font-size': 12.5 });
    this.scoreB = text(this.second, 488, 148.5, '', { fill: INK, 'font-size': 12.5 });
    // right: probability of what people chose, loss, update
    line(this.second, 'M526 64 H566 V76');
    line(this.second, 'M526 144 H566 V132');
    this.lossBox = rect(this.second, 532, 632, 104, 52, '#fff', PURPLE);
    this.prob = text(this.second, 582, 100, '', { fill: INK, 'font-size': 12 });
    this.loss = text(this.second, 582, 117, '', { fill: PURPLE, 'font-size': 12 });
    this.update = line(this.second, 'M612 130 V188 H355 V168', PURPLE, 'rwd-p');
    this.updateLabel = text(this.second, 484, 204, 'update', { fill: PURPLE, 'font-size': 12 });
    svg.append(this.second);

    // bars: one score per answer, zero in the middle
    text(svg, 10, 234, 'the reward model’s score for each answer', { 'text-anchor': 'start', fill: INK, 'font-size': 12.5 });
    for (let i = 0; i < N; i++) {
      const y = ROW0 + i * ROW;
      const bg = el('rect', { x: 2, y: y - 13, width: W - 4, height: 26, rx: 5, fill: HL, 'fill-opacity': 0.4, visibility: 'hidden' });
      svg.append(bg);
      this.rows.push(bg);
      text(svg, 10, y + 4.5, `“${D.answers[i]}”`, { 'text-anchor': 'start', fill: INK, 'font-size': 12.5 });
      const b = el('rect', { x: X0, y: y - BAR_H / 2, width: 0, height: BAR_H, fill: BLUE });
      svg.append(b);
      this.bars.push(b);
      this.vals.push(text(svg, X0, y + 4.5, '', { fill: INK, 'font-size': 12 }));
    }
    svg.append(el('line', { x1: X0, x2: X0, y1: ROW0 - 16, y2: ROW0 + (N - 1) * ROW + 16, stroke: INK }));
    text(svg, X0, ROW0 + (N - 1) * ROW + 30, '0', { 'font-size': 11.5 });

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
    const s = stateAt(t);
    const key = `${s.r.map((v) => v.toFixed(3)).join(',')}|${s.step}|${s.phase}|${s.frozen}`;
    if (key === this.last) return;
    this.last = key;
    const k = s.step >= 0 ? SLOW[s.step] : null;
    for (let i = 0; i < N; i++) {
      const w = Math.abs(s.r[i]) * UNIT;
      const neg = s.r[i] < 0;
      this.bars[i].setAttribute('x', (neg ? X0 - w : X0).toFixed(1));
      this.bars[i].setAttribute('width', w.toFixed(1));
      this.vals[i].setAttribute('x', (neg ? X0 - w - 7 : X0 + w + 7).toFixed(1));
      this.vals[i].setAttribute('text-anchor', neg ? 'end' : 'start');
      this.vals[i].textContent = num(s.r[i]);
      const on = (k && (i === k.w || i === k.l)) || (s.frozen && i === 0);
      this.rows[i].setAttribute('visibility', on ? 'visible' : 'hidden');
      this.rows[i].setAttribute('fill', k && i === k.l ? FROZEN : HL);
      this.rows[i].setAttribute('fill-opacity', k && i === k.l ? '0.7' : '0.4');
    }
    // the reward model: yellow while it is trained, grey once frozen, with a thick frame while it works
    this.model.setAttribute('fill', s.frozen ? FROZEN : TRAINED);
    this.model.setAttribute('stroke-width', s.phase === 1 || s.phase === 3 ? '3.5' : '1.5');
    this.model.setAttribute('stroke', s.phase === 1 || s.phase === 3 ? '#d4a20f' : INK);
    this.status.textContent = s.frozen ? 'frozen' : 'being trained';
    this.second.setAttribute('opacity', s.frozen ? '0.12' : '1');
    this.boxA.setAttribute('stroke-width', s.phase === 0 ? '3' : '1.5');
    if (s.frozen) {
      this.tagA.textContent = 'any single answer';
      this.tagA.setAttribute('fill', MUTED);
      this.ansA.textContent = `“${D.answers[0]}”`;
      this.scoreA.textContent = `score ${num(s.r[0])}`;
    } else {
      this.tagA.textContent = 'people preferred this answer';
      this.tagA.setAttribute('fill', ORANGE);
      this.tagB.textContent = 'to this one';
      this.ansA.textContent = k ? `“${D.answers[k.w]}”` : '…';
      this.ansB.textContent = k ? `“${D.answers[k.l]}”` : '…';
      this.scoreA.textContent = k && s.phase >= 1 ? `score ${num(k.before[k.w])}` : 'score';
      this.scoreB.textContent = k && s.phase >= 1 ? `score ${num(k.before[k.l])}` : 'score';
      this.scoreA.setAttribute('fill', k && s.phase >= 1 ? INK : MUTED);
      this.scoreB.setAttribute('fill', k && s.phase >= 1 ? INK : MUTED);
    }
    const shown = !!k && s.phase >= 2;
    this.prob.textContent = shown && k ? `σ(${num(k.before[k.w] - k.before[k.l])}) = ${k.p.toFixed(2)}` : 'σ(difference)';
    this.prob.setAttribute('fill', shown ? INK : MUTED);
    this.loss.textContent = shown && k ? `loss ${k.loss.toFixed(2)}` : 'loss';
    this.lossBox.setAttribute('stroke-width', s.phase === 2 ? '3' : '1.5');
    const updating = s.phase === 3;
    this.update.setAttribute('stroke-width', updating ? '3.5' : '1.4');
    this.updateLabel.textContent = updating ? 'winner up, loser down' : 'update';
    this.updateLabel.setAttribute('font-weight', updating ? '700' : '400');
    this.readout.textContent = s.text;
  }
}

customElements.define('reward-plot', RewardPlot);
