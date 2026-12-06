// <diffusion-generate-plot>: step-by-step generation with a diffusion network, for the diffusion models post.
//
// A row of five 16x16 pixel images. They start as five different pieces of pure noise (step 1,000) and show the
// images as a little of the predicted noise is removed at each step, down to step 0, where each has become a clean
// blob, a different one for each start.
//
// Nothing is trained: the predicted noise is the best possible prediction for the blob images, computed by formula
// in the post's figures/_export.py (src/scripts/diffusion-data.ts), standing in for a trained network. The frames
// are 45 of the 1,000 steps, evenly spaced in the amount of noise.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the finished images.

import { el, INK, animateWhileVisible } from './bowl3d.ts';
import { DIFFUSION_GEN } from './diffusion-data.ts';

const N = 16;
const CELL = 6;
const S = N * CELL;
const COLS = 5;
const GAP = 22;
const W = COLS * S + (COLS - 1) * GAP + 20;
const Y0 = 10;
const H = Y0 + S + 10;
const HOLD_START = 1200;
const FRAME = 170;
const HOLD_END = 2600;
const FRAMES = DIFFUSION_GEN.steps.length;
const PERIOD = HOLD_START + FRAMES * FRAME + HOLD_END;

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const GREYS = Array.from({ length: 256 }, (_, b) => {
  const v = b / 255;
  return `rgb(${Math.round(255 - v * 212)},${Math.round(255 - v * 209)},${Math.round(255 - v * 204)})`;
});
const IMAGE = DIFFUSION_GEN.image.map(bytes);

class DiffusionGeneratePlot extends HTMLElement {
  private cells: SVGRectElement[] = [];
  private readout!: HTMLDivElement;
  private shown = -1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    svg.setAttribute('role', 'img');
    const label = this.getAttribute('label');
    if (label) svg.setAttribute('aria-label', label);
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto' });

    for (let k = 0; k < COLS; k++) {
      const x0 = 10 + k * (S + GAP);
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const c = el('rect', { x: x0 + j * CELL, y: Y0 + i * CELL, width: CELL + 0.4, height: CELL + 0.4, fill: '#fff' });
          svg.append(c);
          this.cells.push(c);
        }
      svg.append(el('rect', { x: x0, y: Y0, width: S, height: S, fill: 'none', stroke: INK }));
    }

    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(FRAMES - 1);
      return;
    }
    this.draw(0);
    animateWhileVisible(this, (elapsed) => {
      const t = elapsed % PERIOD;
      this.draw(Math.min(FRAMES - 1, Math.max(0, Math.floor((t - HOLD_START) / FRAME))));
    });
  }

  private draw(f: number) {
    if (f === this.shown) return;
    this.shown = f;
    const data = IMAGE[f];
    for (let i = 0; i < this.cells.length; i++) this.cells[i].setAttribute('fill', GREYS[data[i]]);
    const step = DIFFUSION_GEN.steps[f];
    const what = step === 1000 ? 'pure noise' : step === 0 ? 'finished' : `noise factor ${DIFFUSION_GEN.b[f].toFixed(2)}`;
    this.readout.textContent = `Step ${step.toLocaleString('en-US')} of 1,000: ${what}`;
  }
}

customElements.define('diffusion-generate-plot', DiffusionGeneratePlot);
