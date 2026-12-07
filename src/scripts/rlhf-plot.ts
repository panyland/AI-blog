// <rlhf-plot>: the reinforcement learning loop that tunes a language model on a reward model's scores, drawn as the
// system it is, for the instruction tuning post.
//
// Top: the parts and the data moving between them. A prompt goes into the language model (yellow, being trained),
// which samples an answer. The answer goes to the frozen reward model (grey), which gives a score, and to the
// frozen copy of the starting model (grey), which gives the penalty ln(probability now / probability at the
// start). Score minus penalty is the reward, it is compared with the usual reward, and the result goes back to the
// language model as an update that makes the answer more or less likely.
// Bottom: the model's probability for each of the five answers it can give, with a grey mark where each started.
//
// The first six steps are shown one by one, each part lighting up in turn with the step's own numbers. Then the run
// is played fast up to step 4,000, and the last frame is the average of the last 1,000 steps: the best answer has
// gone from 0.15 to 0.62, another question from 0.14 to 0.00, and the nonsense answer that the reward model
// overrates is held at 0.11.
// The data comes from the post's figures/_experiments.py through instruction-tuning-data.ts.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end state.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { IT } from './instruction-tuning-data.ts';

const D = IT.rlhf;
const N = D.answers.length;
const SLOW = D.slow;
const FIRST = D.snap.findIndex((s) => s >= SLOW.length); // first snapshot after the slow steps
const LAST = D.snap.length - 1;

const W = 640;
const H = 432;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const PURPLE = '#a0478f';
const HL = '#f4c430';
const TRAINED = '#f4e3b0';
const FROZEN = '#d9dce1';
// bars
const ROW0 = 292;
const ROW = 29;
const X_BAR = 262;
const BAR_W = 300;
const PMAX = 0.7;
const BAR_H = 16;

// timeline (ms)
const INTRO = 2500;
const PHASE = [0, 1000, 2000, 3000, 4000]; // sample, score, penalty, reward, update
const STEP = 5200;
const MOVE = 700;
const FAST = 8000;
const SETTLE = 700;
const HOLD = 4500;
const T_FAST = INTRO + SLOW.length * STEP;
const T_END = T_FAST + FAST;
const LOOP = T_END + SETTLE + HOLD;

const smooth = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
const lerp = (a: number[], b: number[], u: number) => a.map((v, i) => v + (b[i] - v) * u);
const num = (v: number) => v.toFixed(2).replace('-', '−');

interface State {
  p: number[];
  step: number; // index into SLOW, or -1
  phase: number; // 0..4 within a slow step, -1 otherwise
  text: string;
}

function stateAt(t: number): State {
  if (t < INTRO) return { p: D.start, step: -1, phase: -1, text: 'the language model after supervised fine-tuning' };
  if (t < T_FAST) {
    const k = Math.floor((t - INTRO) / STEP);
    const u = t - INTRO - k * STEP;
    const s = SLOW[k];
    let phase = 0;
    for (let i = 0; i < PHASE.length; i++) if (u >= PHASE[i]) phase = i;
    const diff = s.R - s.b;
    const dir = diff > 0 ? 'more' : 'less';
    const text = [
      `step ${k + 1}: the language model samples an answer`,
      `step ${k + 1}: the reward model gives the answer the score ${num(s.r)}`,
      `step ${k + 1}: the answer has ${s.before[s.y].toFixed(2)} now and had ${D.start[s.y].toFixed(2)} at the start, so the penalty is ${num(s.penalty)}`,
      `step ${k + 1}: the reward ${num(s.R)} is ${num(Math.abs(diff))} ${diff > 0 ? 'above' : 'below'} the usual ${num(s.b)}`,
      `step ${k + 1}: the update makes the answer ${dir} likely, ${s.before[s.y].toFixed(2)} → ${s.after[s.y].toFixed(2)}`,
    ][phase];
    return { p: lerp(s.before, s.after, smooth((u - PHASE[4]) / MOVE)), step: k, phase, text };
  }
  if (t < T_END) {
    const x = FIRST + ((t - T_FAST) / FAST) * (LAST - FIRST);
    const i = Math.min(LAST - 1, Math.floor(x));
    const step = Math.round(D.snap[i] + (D.snap[i + 1] - D.snap[i]) * (x - i));
    return { p: lerp(D.probs[i], D.probs[i + 1], x - i), step: -1, phase: -1, text: `the same loop, played fast: step ${step.toLocaleString('en-US')}` };
  }
  return {
    p: lerp(D.probs[LAST], D.end, smooth((t - T_END) / SETTLE)),
    step: -1,
    phase: -1,
    text: `average of steps 3,001 to 4,000: the best answer ${D.end[0].toFixed(2)}, the nonsense answer ${D.end[4].toFixed(2)}`,
  };
}

class RlhfPlot extends HTMLElement {
  private bars: SVGRectElement[] = [];
  private vals: SVGTextElement[] = [];
  private rows: SVGRectElement[] = [];
  private boxes: Record<string, SVGRectElement> = {};
  private answer!: SVGTextElement;
  private score!: SVGTextElement;
  private penalty!: SVGTextElement;
  private reward!: SVGTextElement;
  private usual!: SVGTextElement;
  private update!: SVGPathElement;
  private updateLabel!: SVGTextElement;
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
    for (const [id, color] of [['rlhf-a', INK], ['rlhf-p', PURPLE]]) {
      const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 10, markerHeight: 10, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' });
      m.append(el('path', { d: 'M0 0 L10 5 L0 10 z', fill: color }));
      defs.append(m);
    }
    svg.append(defs);
    const text = (x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: MUTED, 'font-size': 12, 'text-anchor': 'middle', ...attrs });
      t.textContent = s;
      svg.append(t);
      return t;
    };
    const box = (key: string, x0: number, x1: number, y: number, h: number, fill: string, stroke: string, lines: string[]) => {
      const r = el('rect', { x: x0, y: y - h / 2, width: x1 - x0, height: h, rx: 6, fill, stroke, 'stroke-width': 1.5 });
      svg.append(r);
      this.boxes[key] = r;
      lines.forEach((s, i) => text((x0 + x1) / 2, y + 4 + (i - (lines.length - 1) / 2) * 15, s, { fill: INK, 'font-size': i === 0 && lines.length > 1 ? 12.5 : 11.5 }));
    };
    const line = (d: string, color = INK, id = 'rlhf-a') => {
      const p = el('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.4, 'marker-end': `url(#${id})` });
      svg.append(p);
      return p;
    };

    // row A: prompt -> language model -> sampled answer
    text(79, 20, 'prompt', { fill: BLUE });
    box('prompt', 8, 150, 50, 36, '#fff', BLUE, ['“what does the cat eat ?”']);
    box('lm', 190, 330, 50, 44, TRAINED, INK, ['language model', 'being trained']);
    text(502, 20, 'sampled answer');
    box('answer', 372, 632, 50, 36, '#fff', INK, []);
    this.answer = text(502, 54.5, '', { fill: INK, 'font-size': 12.5 });
    line('M150 50 H188');
    line('M330 50 H370');
    // row B: frozen copy and reward model
    box('copy', 190, 330, 132, 44, FROZEN, INK, ['frozen copy of the', 'starting model']);
    box('rm', 432, 572, 132, 44, FROZEN, INK, ['reward model', 'frozen']);
    line('M502 68 V108');
    line('M400 68 V132 H332');
    // row C: reward = score - penalty
    box('reward', 190, 572, 206, 40, '#fff', PURPLE, []);
    line('M260 154 V184');
    line('M502 154 V184');
    this.penalty = text(260, 210.5, '', { fill: INK, 'font-size': 12.5 });
    this.score = text(502, 210.5, '', { fill: INK, 'font-size': 12.5 });
    this.reward = text(381, 210.5, '', { fill: PURPLE, 'font-size': 12.5 });
    // compare with the usual reward, then update the language model
    box('usual', 8, 150, 206, 40, '#fff', PURPLE, []);
    this.usual = text(79, 210.5, '', { fill: INK, 'font-size': 12 });
    line('M190 206 H152', PURPLE, 'rlhf-p');
    this.update = line('M79 186 V96 H215 V74', PURPLE, 'rlhf-p');
    this.updateLabel = text(147, 90, 'update', { fill: PURPLE, 'font-size': 12 });

    // bars
    text(10, 262, 'the language model’s probability of each answer', { 'text-anchor': 'start', fill: INK, 'font-size': 12.5 });
    text(W - 10, 262, 'grey mark: at the start', { 'text-anchor': 'end', 'font-size': 11.5 });
    for (let i = 0; i < N; i++) {
      const y = ROW0 + i * ROW;
      const bg = el('rect', { x: 2, y: y - 13, width: W - 4, height: 26, rx: 5, fill: HL, 'fill-opacity': 0.4, visibility: 'hidden' });
      svg.append(bg);
      this.rows.push(bg);
      text(10, y + 4.5, `“${D.answers[i]}”`, { 'text-anchor': 'start', fill: INK, 'font-size': 12.5 });
      const b = el('rect', { x: X_BAR, y: y - BAR_H / 2, width: 0, height: BAR_H, fill: i === N - 1 ? ORANGE : BLUE });
      svg.append(b);
      this.bars.push(b);
      const x0 = X_BAR + (D.start[i] / PMAX) * BAR_W;
      svg.append(el('line', { x1: x0, x2: x0, y1: y - BAR_H / 2 - 4, y2: y + BAR_H / 2 + 4, stroke: MUTED, 'stroke-width': 1.6 }));
      this.vals.push(text(X_BAR, y + 4.5, '', { 'text-anchor': 'start', fill: INK, 'font-size': 12 }));
    }
    svg.append(el('line', { x1: X_BAR, x2: X_BAR, y1: ROW0 - 16, y2: ROW0 + (N - 1) * ROW + 16, stroke: INK }));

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
    const key = `${s.p.map((v) => v.toFixed(3)).join(',')}|${s.step}|${s.phase}|${s.text}`;
    if (key === this.last) return;
    this.last = key;
    const k = s.step >= 0 ? SLOW[s.step] : null;
    for (let i = 0; i < N; i++) {
      const w = (Math.min(s.p[i], PMAX) / PMAX) * BAR_W;
      const x0 = X_BAR + (D.start[i] / PMAX) * BAR_W;
      this.bars[i].setAttribute('width', w.toFixed(1));
      this.vals[i].setAttribute('x', (Math.max(X_BAR + w, x0) + 7).toFixed(1));
      this.vals[i].textContent = s.p[i].toFixed(2);
      this.rows[i].setAttribute('visibility', k && i === k.y ? 'visible' : 'hidden');
    }
    // the part of the system that is working in this phase gets a thick yellow frame
    const active = ['lm', 'rm', 'copy', 'reward', 'lm'][s.phase] ?? '';
    for (const [name, r] of Object.entries(this.boxes)) {
      const on = name === active || (s.phase === 3 && name === 'usual');
      r.setAttribute('stroke-width', on ? '3.5' : '1.5');
      if (name !== 'prompt' && name !== 'reward' && name !== 'usual') r.setAttribute('stroke', on ? '#d4a20f' : INK);
    }
    this.answer.textContent = k ? `“${D.answers[k.y]}”` : '…';
    this.score.textContent = k && s.phase >= 1 ? `score ${num(k.r)}` : '';
    this.penalty.textContent = k && s.phase >= 2 ? `penalty ${num(k.penalty)}` : '';
    this.reward.textContent = k && s.phase >= 3 ? `score − penalty = ${num(k.R)}` : 'reward = score − penalty';
    this.reward.setAttribute('fill', k && s.phase >= 3 ? PURPLE : MUTED);
    const diff = k ? k.R - k.b : 0;
    this.usual.textContent = k && s.phase >= 3 ? `usual ${num(k.b)}: ${num(Math.abs(diff))} ${diff > 0 ? 'above' : 'below'}` : 'compare with the usual';
    this.usual.setAttribute('fill', k && s.phase >= 3 ? INK : MUTED);
    const updating = !!k && s.phase === 4;
    this.update.setAttribute('stroke-width', updating ? '3.5' : '1.4');
    this.updateLabel.textContent = updating ? (diff > 0 ? 'more likely' : 'less likely') : 'update';
    this.updateLabel.setAttribute('font-weight', updating ? '700' : '400');
    this.readout.textContent = s.text;
  }
}

customElements.define('rlhf-plot', RlhfPlot);
