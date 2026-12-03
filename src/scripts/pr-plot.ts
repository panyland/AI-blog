// <pr-plot>: the circle-in-square picture of true and false positives and negatives, for the evaluating-models post.
//
// The square holds all 200 test emails: actual spam in the left half, actual normal email in the right half. The
// circle holds the emails the model flags as spam. Each email's distance from the centre grows with its rank by
// predicted probability (see figures/_export.py in that post, pr-data.ts), so a threshold is a circle: the emails
// above it are exactly the dots inside. The four regions and their dots are coloured by outcome: true positives
// (blue), false positives (orange-red), false negatives (purple) and true negatives (grey).
//
// Attributes:
//   label="..."       accessible description (role="img")
//   threshold="0.5"   draw this one threshold, without animation
//
// Without a threshold, it steps from 0.9 down to 0.02, holds, and starts over, while on screen; with
// prefers-reduced-motion it shows 0.5.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';
import { PR } from './pr-data.ts';

const W = 480;
const H = 520;
const S = { x0: 40, y0: 50, size: 400 };
const STEPS = [0.9, 0.7, 0.5, 0.3, 0.2, 0.1, 0.05, 0.02];
const STEP_MS = 1500;
const PAUSE = 2600;
const COL = { tp: '#0072b2', fp: '#d55e00', fn: '#a0478f', tn: '#9aa0a6' }; // colour-blind safe (Okabe-Ito based)
const NAME = { tp: 'true positives', fp: 'false positives', fn: 'false negatives', tn: 'true negatives' };
type Kind = keyof typeof COL;

const cx = S.x0 + S.size / 2;
const cy = S.y0 + S.size / 2;
const px = (v: number) => cx + (v * S.size) / 2;
const py = (v: number) => cy - (v * S.size) / 2;

let uid = 0;

class PrPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private circles: SVGCircleElement[] = [];
  private outline!: SVGCircleElement;
  private dots: SVGCircleElement[] = [];
  private counts: Record<Kind, SVGTextElement> = {} as Record<Kind, SVGTextElement>;
  private shown = -1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const id = `pr${uid++}`;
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

    // Clip paths for the two halves.
    const defs = el('defs');
    for (const [side, x] of [['l', S.x0], ['r', cx]] as const) {
      const c = el('clipPath', { id: `${id}-${side}` });
      c.append(el('rect', { x, y: S.y0, width: S.size / 2, height: S.size }));
      defs.append(c);
    }
    svg.append(defs);

    // Regions: halves outside the circle (false negatives, true negatives), circle parts inside (true and false positives).
    svg.append(el('rect', { x: S.x0, y: S.y0, width: S.size / 2, height: S.size, fill: COL.fn, 'fill-opacity': 0.12 }));
    svg.append(el('rect', { x: cx, y: S.y0, width: S.size / 2, height: S.size, fill: COL.tn, 'fill-opacity': 0.12 }));
    for (const [side, kind] of [['l', 'tp'], ['r', 'fp']] as const) {
      const c = el('circle', { cx, cy, r: 0, fill: '#fff', 'clip-path': `url(#${id}-${side})` });
      const tint = el('circle', { cx, cy, r: 0, fill: COL[kind], 'fill-opacity': 0.2, 'clip-path': `url(#${id}-${side})` });
      svg.append(c, tint);
      this.circles.push(c, tint);
    }
    svg.append(el('rect', { x: S.x0, y: S.y0, width: S.size, height: S.size, fill: 'none', stroke: INK, 'stroke-width': 1.5 }));
    svg.append(el('line', { x1: cx, y1: S.y0, x2: cx, y2: S.y0 + S.size, stroke: INK, 'stroke-width': 1.2 }));
    this.outline = el('circle', { cx, cy, r: 0, fill: 'none', stroke: INK, 'stroke-width': 2 });
    svg.append(this.outline);

    PR.x.forEach((x, i) => {
      const d = el('circle', { cx: px(x), cy: py(PR.y[i]), r: 4, stroke: '#fff', 'stroke-width': 0.8 });
      this.dots.push(d);
      svg.append(d);
    });

    text(S.x0 + S.size / 4, S.y0 - 12, 'actual spam (20)', { 'font-weight': 'bold' });
    text(cx + S.size / 4, S.y0 - 12, 'actual normal (180)', { 'font-weight': 'bold' });
    text(cx, S.y0 + S.size + 18, 'circle = flagged as spam', { fill: MUTED, 'font-size': 12 });
    // Legend with the four counts, in two rows under the square.
    (['tp', 'fp', 'fn', 'tn'] as Kind[]).forEach((k, j) => {
      const lx = S.x0 + 20 + (j % 2) * (S.size / 2), ly = S.y0 + S.size + 42 + Math.floor(j / 2) * 20;
      svg.append(el('circle', { cx: lx, cy: ly - 4, r: 5, fill: COL[k] }));
      this.counts[k] = text(lx + 12, ly, '', { 'text-anchor': 'start' });
    });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    const fixed = this.getAttribute('threshold');
    if (fixed !== null) {
      this.draw(Number(fixed));
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(0.5);
      return;
    }
    this.draw(STEPS[0]);
    const loop = STEPS.length * STEP_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const th = STEPS[Math.min(STEPS.length - 1, Math.floor((elapsed % loop) / STEP_MS))];
      if (th !== this.shown) this.draw(th);
    });
  }

  private draw(th: number) {
    this.shown = th;
    // Radius halfway between the farthest flagged email and the nearest unflagged one.
    let inMax = 0, outMin = Math.SQRT2;
    PR.p.forEach((p, i) => (p > th ? (inMax = Math.max(inMax, PR.d[i])) : (outMin = Math.min(outMin, PR.d[i]))));
    const r = (((inMax + outMin) / 2) * S.size) / 2;
    for (const c of [...this.circles, this.outline]) c.setAttribute('r', r.toFixed(1));

    const n: Record<Kind, number> = { tp: 0, fp: 0, fn: 0, tn: 0 };
    PR.p.forEach((p, i) => {
      const kind: Kind = p > th ? (PR.spam[i] ? 'tp' : 'fp') : PR.spam[i] ? 'fn' : 'tn';
      n[kind]++;
      this.dots[i].setAttribute('fill', COL[kind]);
    });
    for (const k of Object.keys(n) as Kind[]) this.counts[k].textContent = `${NAME[k]} ${n[k]}`;
    const prec = n.tp + n.fp ? (n.tp / (n.tp + n.fp)).toFixed(2) : '–';
    const rec = (n.tp / (n.tp + n.fn)).toFixed(2);
    this.readout.textContent = `threshold ${String(th).padEnd(4, ' ')}   precision ${n.tp}/${n.tp + n.fp} = ${prec}   recall ${n.tp}/${n.tp + n.fn} = ${rec}`;
  }
}

customElements.define('pr-plot', PrPlot);
