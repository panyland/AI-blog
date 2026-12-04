// <dropout-plot>: dropout in a small network, for the training neural networks post.
//
// A network with 4 inputs, two hidden layers of 7 neurons and 3 outputs. At every training step a new random half
// of the hidden neurons is switched off: they turn grey and their connections disappear. After a few steps the
// network is shown as it is used for prediction, with every neuron on. The readout says which phase is shown.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows one training step.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const W = 460;
const H = 260;
const LAYERS = [4, 7, 7, 3];
const STEP_MS = 1100;
const TRAIN_STEPS = 6;
const TEST_MS = 2600;
const FILL = ['#ffffff', '#dce6f2', '#dce6f2', '#f4e3b0'];

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}

class DropoutPlot extends HTMLElement {
  private readout!: HTMLDivElement;
  private nodes: SVGCircleElement[][] = [];
  private edges: { line: SVGLineElement; a: [number, number]; b: [number, number] }[] = [];
  private shown = -1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });

    const pos = LAYERS.map((n, l) => Array.from({ length: n }, (_, i) => [60 + l * 113, H / 2 + (i - (n - 1) / 2) * 32]));
    const edgeLayer = el('g');
    svg.append(edgeLayer);
    for (let l = 0; l < LAYERS.length - 1; l++)
      pos[l].forEach((p, i) => pos[l + 1].forEach((q, j) => {
        const line = el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: INK, 'stroke-opacity': 0.3, 'stroke-width': 1 });
        edgeLayer.append(line);
        this.edges.push({ line, a: [l, i], b: [l + 1, j] });
      }));
    pos.forEach((layer, l) => {
      this.nodes.push(layer.map(([x, y]) => {
        const c = el('circle', { cx: x, cy: y, r: 10, fill: FILL[l], stroke: INK, 'stroke-width': 1.3 });
        svg.append(c);
        return c;
      }));
    });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(0);
      return;
    }
    const loop = TRAIN_STEPS * STEP_MS + TEST_MS;
    let cycle = 0;
    let last = 0;
    animateWhileVisible(this, (elapsed) => {
      const t = elapsed % loop;
      if (t < last) cycle++;
      last = t;
      const step = t < TRAIN_STEPS * STEP_MS ? Math.floor(t / STEP_MS) : TRAIN_STEPS;
      const key = cycle * (TRAIN_STEPS + 1) + step;
      if (key !== this.shown) {
        this.shown = key;
        this.draw(step === TRAIN_STEPS ? -1 : key + 1);
      }
    });
  }

  /** Draws one training step with a random half switched off (seed > 0), or every neuron on (seed < 0). */
  private draw(seed: number) {
    const off = this.nodes.map((layer, l) => {
      if (seed < 0 || l === 0 || l === LAYERS.length - 1) return layer.map(() => false);
      const r = rng(seed * 7919 + l * 104729);
      const order = layer.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
      const s = new Set(order.slice(0, Math.floor(layer.length / 2)));
      return layer.map((_, i) => s.has(i));
    });
    this.nodes.forEach((layer, l) => layer.forEach((c, i) => {
      c.setAttribute('fill', off[l][i] ? '#eef0ec' : ['#ffffff', '#dce6f2', '#dce6f2', '#f4e3b0'][l]);
      c.setAttribute('stroke', off[l][i] ? MUTED : INK);
      c.setAttribute('stroke-dasharray', off[l][i] ? '3 3' : 'none');
    }));
    for (const e of this.edges) {
      const hidden = off[e.a[0]][e.a[1]] || off[e.b[0]][e.b[1]];
      e.line.setAttribute('visibility', hidden ? 'hidden' : 'visible');
    }
    this.readout.textContent = seed < 0
      ? 'prediction: every neuron on'
      : `training step ${((seed - 1) % (TRAIN_STEPS + 1)) + 1}: a random half of the hidden neurons is off`;
  }
}

customElements.define('dropout-plot', DropoutPlot);
