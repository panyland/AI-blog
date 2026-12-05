// <ae-walk-plot>: a walk through the latent space of a well-trained VAE, for the autoencoders post.
//
// Left: the 2D latent space, with the codes of training images as faint dots (blue circles on the left half,
// orange squares on the right half), spread like a standard normal, and dashed rings at 1 and 2 standard
// deviations. A point moves along a closed figure-eight path through the space. Right: the 16x16 image the decoder
// makes from that point, redrawn every frame, so the blob slides, grows, shrinks and turns from a circle into a
// square and back. Nothing is trained: the "decoder" is a hand-made formula from the latent point to the blob's
// position, size and shape (the same as figures/_blobs.py in that post), standing in for what a good VAE learns.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows one still frame with the
// whole path drawn.

import { el, INK, MUTED, animateWhileVisible } from './bowl3d.ts';

const W = 640;
const H = 316;
const BLUE = '#0072b2';
const ORANGE = '#d55e00';
const HL = '#f4c430';
const N = 16;
const PERIOD = 16000;
// latent panel: z in [-3, 3]^2
const LX0 = 40;
const LY0 = 24;
const LS = 260;
const zx = (z: number) => LX0 + ((z + 3) / 6) * LS;
const zy = (z: number) => LY0 + ((3 - z) / 6) * LS;
// image panel
const IX0 = 368;
const IY0 = 34;
const CELL = 15;

const smoothstep = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** The illustrated decoder: latent point -> blob centre x, radius and squareness (0 circle, 1 square). */
function params(z1: number, z2: number) {
  const square = smoothstep(-0.35, 0.35, z1);
  const a = Math.sqrt(z1 * z1 + 0.04);
  const cx = 11.5 - 7 * Math.tanh(a / 1.1);
  const r = 3 + 1.3 * Math.tanh(z2 / 1.1);
  return { cx, r, square };
}

/** Pixel value in [0, 1] of a superellipse blob (exponent 2 = circle, 12 = nearly square), with a soft edge. */
function pixel(i: number, j: number, cx: number, r: number, square: number) {
  const p = 2 + 10 * square;
  const d = (Math.abs(j - cx) ** p + Math.abs(i - 7.5) ** p) ** (1 / p);
  return Math.min(1, Math.max(0, r - d + 0.5));
}

const path = (t: number): [number, number] => {
  const a = 2 * Math.PI * t;
  return [2.1 * Math.sin(a), 1.7 * Math.sin(2 * a + 0.6)];
};

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const fmt = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2)).replace('-', '−');
const grey = (v: number) => {
  const c = Math.round(255 - v * (255 - 43));
  return `rgb(${c},${Math.round(255 - v * (255 - 46))},${Math.round(255 - v * (255 - 51))})`;
};

class AeWalkPlot extends HTMLElement {
  private cells: SVGRectElement[][] = [];
  private dot!: SVGCircleElement;
  private trail!: SVGPolylineElement;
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

    // latent panel
    svg.append(el('rect', { x: LX0, y: LY0, width: LS, height: LS, fill: 'none', stroke: '#c9ced6' }));
    svg.append(el('line', { x1: zx(-3), y1: zy(0), x2: zx(3), y2: zy(0), stroke: '#e3e8df' }));
    svg.append(el('line', { x1: zx(0), y1: zy(-3), x2: zx(0), y2: zy(3), stroke: '#e3e8df' }));
    for (const rad of [1, 2])
      svg.append(el('circle', { cx: zx(0), cy: zy(0), r: (rad / 6) * LS, fill: 'none', stroke: MUTED, 'stroke-dasharray': '4 4' }));
    const rand = rng(7);
    for (let k = 0; k < 220; k++) {
      // Box-Muller: two standard normal numbers, scaled a little narrower
      const u = Math.max(1e-9, rand());
      const v = rand();
      const m = Math.sqrt(-2 * Math.log(u));
      const z1 = 0.85 * m * Math.cos(2 * Math.PI * v);
      const z2 = 0.85 * m * Math.sin(2 * Math.PI * v);
      if (Math.abs(z1) > 2.9 || Math.abs(z2) > 2.9) continue;
      svg.append(el('circle', { cx: zx(z1).toFixed(1), cy: zy(z2).toFixed(1), r: 2.4, fill: z1 < 0 ? BLUE : ORANGE, 'fill-opacity': 0.35 }));
    }
    for (const t of [-3, -2, -1, 0, 1, 2, 3]) {
      text(zx(t), LY0 + LS + 15, String(t).replace('-', '−'));
      text(LX0 - 8, zy(t) + 4, String(t).replace('-', '−'), { 'text-anchor': 'end' });
    }
    text(LX0 + LS / 2, LY0 + LS + 32, 'z₁', { fill: INK, 'font-size': 13, 'font-style': 'italic' });
    text(LX0 - 28, LY0 + LS / 2 + 4, 'z₂', { fill: INK, 'font-size': 13, 'font-style': 'italic' });
    text(LX0 + 8, LY0 + 16, 'circles', { fill: BLUE, 'text-anchor': 'start', 'font-size': 12.5 });
    text(LX0 + LS - 8, LY0 + 16, 'squares', { fill: ORANGE, 'text-anchor': 'end', 'font-size': 12.5 });

    this.trail = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-opacity': 0.55 });
    svg.append(this.trail);
    this.dot = el('circle', { r: 7, fill: HL, stroke: INK, 'stroke-width': 1.8 });
    svg.append(this.dot);

    // arrow to the decoder
    const ay = LY0 + LS / 2;
    svg.append(el('line', { x1: LX0 + LS + 14, y1: ay, x2: IX0 - 16, y2: ay, stroke: INK, 'stroke-width': 1.4 }));
    svg.append(el('path', { d: `M${IX0 - 10},${ay} l-9,-5 v10 z`, fill: INK }));
    text((LX0 + LS + IX0) / 2, ay - 8, 'decoder', { fill: INK });

    // image panel
    for (let i = 0; i < N; i++) {
      this.cells.push([]);
      for (let j = 0; j < N; j++) {
        const c = el('rect', { x: IX0 + j * CELL, y: IY0 + i * CELL, width: CELL + 0.5, height: CELL + 0.5, fill: '#fff' });
        svg.append(c);
        this.cells[i].push(c);
      }
    }
    svg.append(el('rect', { x: IX0, y: IY0, width: N * CELL, height: N * CELL, fill: 'none', stroke: INK }));
    text(IX0 + (N * CELL) / 2, IY0 + N * CELL + 22, 'decoded image, 16 × 16 pixels', { fill: INK });

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(0.3, true);
      return;
    }
    this.draw(0, false);
    animateWhileVisible(this, (elapsed) => this.draw((elapsed % PERIOD) / PERIOD, false));
  }

  private draw(t: number, fullPath: boolean) {
    const [z1, z2] = path(t);
    const key = `${z1.toFixed(3)},${z2.toFixed(3)}`;
    if (key === this.last) return;
    this.last = key;

    const pts: string[] = [];
    const span = fullPath ? 1 : 0.22;
    for (let k = 0; k <= 60; k++) {
      const [a, b] = path(t - span + (span * k) / 60);
      pts.push(`${zx(a).toFixed(1)},${zy(b).toFixed(1)}`);
    }
    this.trail.setAttribute('points', pts.join(' '));
    this.dot.setAttribute('cx', zx(z1).toFixed(1));
    this.dot.setAttribute('cy', zy(z2).toFixed(1));

    const { cx, r, square } = params(z1, z2);
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) this.cells[i][j].setAttribute('fill', grey(pixel(i, j, cx, r, square)));
    const shape = square < 0.1 ? 'circle' : square > 0.9 ? 'square' : 'in between';
    this.readout.textContent = `z = (${fmt(z1)}, ${fmt(z2)}): ${shape}, radius ${r.toFixed(1)} px, centre at x = ${cx.toFixed(1)}`;
  }
}

customElements.define('ae-walk-plot', AeWalkPlot);
