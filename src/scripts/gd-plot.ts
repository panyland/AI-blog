// <gd-plot>: gradient descent walking down the bowl f(x, y) = x² + 3y², drawn in 3D, for the optimization posts.
//
// A ball starts at the same point each run and takes steps θ ← θ − η∇f(θ), leaving a red trail on the surface and
// its shadow on the floor. The runs cycle through four step sizes: too small (slow), good, too big (zig-zag across
// the narrow y direction) and over the limit 2/6 (the zig-zag grows and the run blows up). Dragging the figure turns it.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the good run, finished.

import { Bowl3D, RED, animateWhileVisible } from './bowl3d.ts';

const START: [number, number] = [-2.7, 1.5];
const RUNS = [
  { eta: 0.02, steps: 30, note: 'too small: slow' },
  { eta: 0.12, steps: 25, note: 'good' },
  { eta: 0.3, steps: 25, note: 'too big: zig-zag' },
  { eta: 0.36, steps: 12, note: 'over the limit: blows up' },
];
const STEP_MS = 380;
const PAUSE = 2200;

class GdPlot extends HTMLElement {
  private bowl!: Bowl3D;
  private readout!: HTMLDivElement;
  private paths: [number, number][][] = [];
  private run = 0;
  private shown = 1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.paths = RUNS.map(({ eta, steps }) => {
      const pts: [number, number][] = [START];
      let [x, y] = START;
      for (let k = 0; k < steps; k++) {
        x -= eta * 2 * x;
        y -= eta * 6 * y;
        pts.push([x, y]);
        if (Math.abs(y) > 2.5) break;
      }
      return pts;
    });

    this.bowl = new Bowl3D(
      { center: [0, 0], hessian: [2, 0, 6], fmin: 0, half: [3, 2], levels: [0.5, 1.5, 3, 5, 8] },
      this.getAttribute('label'),
      () => this.draw(),
    );
    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, this.bowl.svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.run = 1;
      this.shown = this.paths[1].length;
      this.draw();
      return;
    }
    this.draw();
    const lengths = this.paths.map((p) => p.length * STEP_MS + PAUSE);
    const loop = lengths.reduce((a, b) => a + b, 0);
    animateWhileVisible(this, (elapsed) => {
      let t = elapsed % loop;
      let run = 0;
      while (t >= lengths[run]) t -= lengths[run++];
      const shown = Math.min(this.paths[run].length, Math.floor(t / STEP_MS) + 1);
      if (run !== this.run || shown !== this.shown) {
        this.run = run;
        this.shown = shown;
        this.draw();
      }
    });
  }

  private draw() {
    const path = this.paths[this.run].slice(0, this.shown);
    this.bowl.clearPaths();
    this.bowl.drawPath(path, RED);
    const { eta, note } = RUNS[this.run];
    const [x, y] = path[path.length - 1];
    const value = Math.abs(y) > 2.5 ? 'growing' : this.bowl.f(x, y).toFixed(3);
    this.readout.textContent = `step size η = ${eta}   step ${String(path.length - 1).padStart(2, ' ')}   f = ${value}   (${note})`;
  }
}

customElements.define('gd-plot', GdPlot);
