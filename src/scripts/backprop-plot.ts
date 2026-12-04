// <backprop-plot>: the forward and backward pass through a small computation graph, for the backpropagation post.
//
// Two graphs share this element: graph="chain" is one neuron, z = wx + b, a = σ(z), L = (a − y)², and graph="net"
// is a 2-2-2 network with sigmoid hidden neurons. A timeline of steps plays in a loop: values flow forward along the
// edges (dark dots) and appear in the nodes, then gradients flow backward from the loss (coloured dots), each node
// gets its gradient below it, edges are coloured by the sign of their gradient and thickened by its size, and the
// gradient vector on the right fills in one partial derivative at a time. The readout names the current step. The
// data and the timeline come from figures/_export.py in that post (backprop-data.ts).
//
// Attributes:
//   graph="chain" | "net"
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end state.

import { el, INK, MUTED, YELLOW, animateWhileVisible } from './bowl3d.ts';
import { BACKPROP } from './backprop-data.ts';

const POS = '#d55e00';
const NEG = '#0072b2';
const BASE = '#c9cfc5';
const PAUSE = 1800;
const ARRIVE = 0.55;
const FILL: Record<string, string> = { in: '#ffffff', param: '#ffffff', op: '#dce6f2', loss: '#f4e3b0' };

type Graph = (typeof BACKPROP)['net'];
type Item = (string | number)[];
const signColour = (s: string) => {
  const last = s.split('=').pop()!.trim();
  return last.startsWith('−') ? NEG : POS;
};

class BackpropPlot extends HTMLElement {
  private g!: Graph;
  private readout!: HTMLDivElement;
  private nodeVal: SVGTextElement[] = [];
  private nodeChip: SVGTextElement[] = [];
  private edgeLine: SVGLineElement[] = [];
  private edgeLabel: (SVGTextElement | null)[] = [];
  private edgeLocal: (SVGTextElement | null)[] = [];
  private pulses: SVGCircleElement[] = [];
  private vecVal: SVGTextElement[] = [];
  private vecBox!: SVGRectElement;
  private shown = -1;
  private applied = new Set<number>();

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.g = BACKPROP[(this.getAttribute('graph') ?? 'net') as 'net' | 'chain'] as Graph;
    const { w: W, h: H } = this.g;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });
    const text = (x: number, y: number, s: string, attrs: Record<string, string | number> = {}) => {
      const t = el('text', { x, y, fill: INK, 'font-size': 12, 'text-anchor': 'middle', stroke: 'white', 'stroke-width': 4, 'paint-order': 'stroke', ...attrs });
      t.textContent = s;
      return t;
    };

    const N = this.g.nodes;
    const edgeLayer = el('g');
    const labelLayer = el('g');
    const nodeLayer = el('g');
    const pulseLayer = el('g');
    svg.append(edgeLayer, nodeLayer, labelLayer, pulseLayer);

    for (const e of this.g.edges as { a: number; b: number; wl?: string; local?: string }[]) {
      const [p, q] = this.ends(e.a, e.b);
      const line = el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: BASE, 'stroke-width': 1.5, 'stroke-linecap': 'round' });
      edgeLayer.append(line);
      this.edgeLine.push(line);
      const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
      const [nx, ny] = [dy / len, -dx / len];
      if (e.wl) {
        const t = 0.3;
        const lab = text(p[0] + dx * t + nx * 10, p[1] + dy * t + ny * 10 + 4, e.wl, { 'font-size': 11, fill: MUTED });
        labelLayer.append(lab);
        this.edgeLabel.push(lab);
      } else this.edgeLabel.push(null);
      if (e.local) {
        const side = 1;
        const lab = text(p[0] + dx / 2 + nx * 12 * side, p[1] + dy / 2 + ny * 12 * side + 4, e.local, {
          'font-size': 11, fill: MUTED, 'text-anchor': Math.abs(nx) > 0.9 ? 'start' : 'middle', visibility: 'hidden',
        });
        labelLayer.append(lab);
        this.edgeLocal.push(lab);
      } else this.edgeLocal.push(null);
      const pulse = el('circle', { r: 5, fill: INK, visibility: 'hidden' });
      pulseLayer.append(pulse);
      this.pulses.push(pulse);
    }

    for (const n of N) {
      nodeLayer.append(el('circle', { cx: n.x, cy: n.y, r: n.r, fill: FILL[n.kind], stroke: INK, 'stroke-width': 1.3 }));
      nodeLayer.append(text(n.x, n.y - n.r - 8, n.label, { 'font-size': 13 }));
      const v = text(n.x, n.y + 4, '', { 'font-size': 11, stroke: 'none' });
      nodeLayer.append(v);
      this.nodeVal.push(v);
      const chip = n.gpos === 'right'
        ? text(n.x + n.r + 8, n.y + 4, '', { 'text-anchor': 'start', 'font-weight': 600 })
        : text(n.x, n.gpos === 'above' ? n.y - n.r - 27 : n.y + n.r + 17, '', { 'font-weight': 600 });
      labelLayer.append(chip);
      this.nodeChip.push(chip);
    }

    const V = this.g.vec;
    const vh = V.rows.length * 22 + 14;
    this.vecBox = el('rect', { x: V.x, y: V.y, width: 88, height: vh, rx: 6, fill: 'white', stroke: INK, 'stroke-width': 1.2 });
    svg.append(this.vecBox, text(V.x + 44, V.y - 10, V.title, { 'font-size': 14 }));
    V.rows.forEach((r, k) => {
      const y = V.y + 24 + k * 22;
      svg.append(text(V.x + 8, y, r.label, { 'text-anchor': 'start', 'font-size': 11, fill: MUTED }));
      const t = text(V.x + 82, y, '', { 'text-anchor': 'end', 'font-size': 11, 'font-weight': 600 });
      svg.append(t);
      this.vecVal.push(t);
    });

    const lg = (x: number, fill: string, s: string) => {
      svg.append(el('line', { x1: x, y1: H - 10, x2: x + 18, y2: H - 10, stroke: fill, 'stroke-width': 3.5 }));
      svg.append(text(x + 24, H - 6, s, { 'text-anchor': 'start', 'font-size': 11, fill: MUTED }));
    };
    lg(16, POS, 'positive gradient');
    lg(150, NEG, 'negative gradient');

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    const steps = this.g.steps;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.goTo(steps.length);
      this.readout.textContent = steps[steps.length - 1].text;
      return;
    }
    const total = steps.reduce((s, st) => s + st.ms, 0) + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      let t = elapsed % total;
      let i = 0;
      while (i < steps.length && t >= steps[i].ms) t -= steps[i++].ms;
      if (i >= steps.length) {
        if (this.shown !== steps.length) this.goTo(steps.length);
        return;
      }
      if (i !== this.shown) this.goTo(i);
      this.play(i, t / steps[i].ms);
    });
  }

  private ends(a: number, b: number) {
    const A = this.g.nodes[a], B = this.g.nodes[b];
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy);
    return [[A.x + (dx / len) * A.r, A.y + (dy / len) * A.r], [B.x - (dx / len) * B.r, B.y - (dy / len) * B.r]];
  }

  private reset() {
    const edges = this.g.edges as { wl?: string }[];
    this.nodeVal.forEach((t) => (t.textContent = ''));
    this.nodeChip.forEach((t) => (t.textContent = ''));
    this.edgeLine.forEach((l) => { l.setAttribute('stroke', BASE); l.setAttribute('stroke-width', '1.5'); });
    this.edgeLabel.forEach((l, k) => { if (l) { l.textContent = edges[k].wl ?? ''; l.setAttribute('fill', MUTED); } });
    this.edgeLocal.forEach((l) => l?.setAttribute('visibility', 'hidden'));
    this.pulses.forEach((p) => p.setAttribute('visibility', 'hidden'));
    this.vecVal.forEach((t) => { t.textContent = '·'; t.setAttribute('fill', MUTED); });
    this.vecBox.setAttribute('fill', 'white');
    this.vecBox.setAttribute('stroke-width', '1.2');
  }

  /** Shows the state after steps 0..i-1 and gets ready to play step i. */
  private goTo(i: number) {
    this.reset();
    this.g.steps.slice(0, i).forEach((st) => st.items.forEach((it) => this.finish(it as Item)));
    this.shown = i;
    this.applied.clear();
    if (i < this.g.steps.length) this.readout.textContent = this.g.steps[i].text;
  }

  private play(i: number, p: number) {
    const items = this.g.steps[i].items as Item[];
    const moving = items.some((it) => it[0] === 'fwd' || it[0] === 'bwd');
    const q = Math.min(1, p / ARRIVE);
    items.forEach((it, k) => {
      if ((it[0] === 'fwd' || it[0] === 'bwd') && p < ARRIVE) this.pulse(it, q);
      if (!this.applied.has(k) && p >= (moving ? ARRIVE : 0.08)) {
        this.applied.add(k);
        this.finish(it);
      }
    });
  }

  private pulse(it: Item, q: number) {
    const k = it[1] as number;
    const e = this.g.edges[k] as { a: number; b: number; g?: number };
    const [p0, p1] = this.ends(e.a, e.b);
    const [s, t] = it[0] === 'fwd' ? [p0, p1] : [p1, p0];
    const c = this.pulses[k];
    c.setAttribute('cx', (s[0] + (t[0] - s[0]) * q).toFixed(1));
    c.setAttribute('cy', (s[1] + (t[1] - s[1]) * q).toFixed(1));
    c.setAttribute('fill', it[0] === 'fwd' ? INK : (e.g ?? 0) < 0 ? NEG : POS);
    c.setAttribute('visibility', 'visible');
  }

  private finish(it: Item) {
    const [kind, k, s] = it as [string, number, string];
    if (kind === 'val' || kind === 'setv') this.nodeVal[k].textContent = s;
    else if (kind === 'grad') {
      this.nodeChip[k].textContent = s;
      this.nodeChip[k].setAttribute('fill', signColour(s));
    } else if (kind === 'fwd') {
      this.pulses[k].setAttribute('visibility', 'hidden');
      this.edgeLine[k].setAttribute('stroke', INK);
    } else if (kind === 'bwd') {
      const g = (this.g.edges[k] as { g?: number }).g ?? 0;
      this.pulses[k].setAttribute('visibility', 'hidden');
      this.edgeLine[k].setAttribute('stroke', g < 0 ? NEG : POS);
      this.edgeLine[k].setAttribute('stroke-width', (1.5 + Math.min(5, Math.abs(g) * this.g.gscale)).toFixed(2));
      this.edgeLocal[k]?.setAttribute('visibility', 'visible');
    } else if (kind === 'vec') {
      const r = this.g.vec.rows[k];
      this.vecVal[k].textContent = r.val;
      this.vecVal[k].setAttribute('fill', r.g < 0 ? NEG : POS);
    } else if (kind === 'hl') {
      this.vecBox.setAttribute('fill', YELLOW);
      this.vecBox.setAttribute('fill-opacity', '0.15');
      this.vecBox.setAttribute('stroke-width', '2.2');
    } else if (kind === 'setw') {
      const l = this.edgeLabel[k];
      if (l) { l.textContent = s; l.setAttribute('fill', INK); }
    }
  }
}

customElements.define('backprop-plot', BackpropPlot);
