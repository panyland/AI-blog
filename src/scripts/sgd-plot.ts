// <sgd-plot>: gradient descent and stochastic gradient descent side by side on the same bowl, for the optimization posts.
//
// The bowl is the mean squared miss f(c, m) of a line y = c + m·t fitted to 1,000 generated points (t between −1 and 2,
// y = 1 + 0.5t plus normal noise with standard deviation 0.5), so it is exactly quadratic. Both methods start from the
// same corner with the same step size. Gradient descent (blue) uses all 1,000 points for every step; SGD (red) uses
// batches of 10 from a shuffled copy of the data. The figure plays in two parts:
//   1. Same number of steps: one step each per tick. SGD wanders around the smooth gradient descent path.
//   2. Same amount of work: for every gradient descent step, SGD takes 100 steps, since 100 batches of 10 cost as
//      much as one pass over all 1,000 points. SGD reaches the bottom long before gradient descent, then keeps jittering.
// Dragging the figure turns it.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end of part 2.

import { Bowl3D, BLUE, RED, animateWhileVisible } from './bowl3d.ts';

const N = 1000;
const BATCH = 10;
const ETA = 0.25;
const OFFSET: [number, number] = [-2.1, 1.6];
const PART1 = { steps: 25, ms: 450 };
const PART2 = { steps: 5, ms: 1300, ratio: N / BATCH };
const PAUSE = 2500;

type Pt = [number, number];

function data() {
  let seed = 413; // chosen so the best line (1.00, 0.52) and f_min = 0.264 match the post's figures
  const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) + 0.5) / 4294967296;
  const t: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < N; i++) {
    const ti = -1 + 3 * rand();
    const noise = Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
    t.push(ti);
    y.push(1 + 0.5 * ti + 0.5 * noise);
  }
  return { t, y, rand };
}

class SgdPlot extends HTMLElement {
  private bowl!: Bowl3D;
  private readout!: HTMLDivElement;
  private gd1: Pt[] = [];
  private sgd1: Pt[] = [];
  private gd2: Pt[] = [];
  private sgd2: Pt[] = [];
  private state = { part: 1, gd: 1, sgd: 1 };

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    const { t, y, rand } = data();
    const mean = (g: (i: number) => number) => {
      let s = 0;
      for (let i = 0; i < N; i++) s += g(i);
      return s / N;
    };
    const st = mean((i) => t[i]);
    const stt = mean((i) => t[i] * t[i]);
    const sy = mean((i) => y[i]);
    const sty = mean((i) => t[i] * y[i]);
    const det = stt - st * st;
    const center: Pt = [(stt * sy - st * sty) / det, (sty - st * sy) / det];
    const fmin = mean((i) => (center[0] + center[1] * t[i] - y[i]) ** 2);
    const start: Pt = [center[0] + OFFSET[0], center[1] + OFFSET[1]];

    // Gradient of the mean squared miss over the points idx.
    const grad = ([c, m]: Pt, idx: number[]): Pt => {
      let gc = 0;
      let gm = 0;
      for (const i of idx) {
        const r = c + m * t[i] - y[i];
        gc += 2 * r;
        gm += 2 * r * t[i];
      }
      return [gc / idx.length, gm / idx.length];
    };
    const all = Array.from({ length: N }, (_, i) => i);
    const gdRun = (steps: number) => {
      const path: Pt[] = [start];
      for (let k = 0; k < steps; k++) {
        const [c, m] = path[k];
        const [gc, gm] = grad(path[k], all);
        path.push([c - ETA * gc, m - ETA * gm]);
      }
      return path;
    };
    const sgdRun = (steps: number) => {
      const path: Pt[] = [start];
      let order: number[] = [];
      for (let k = 0; k < steps; k++) {
        if (!order.length) {
          order = all.slice();
          for (let i = N - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
          }
        }
        const [c, m] = path[k];
        const [gc, gm] = grad(path[k], order.splice(0, BATCH));
        path.push([c - ETA * gc, m - ETA * gm]);
      }
      return path;
    };
    this.gd1 = gdRun(PART1.steps);
    this.sgd1 = sgdRun(PART1.steps);
    this.gd2 = gdRun(PART2.steps);
    this.sgd2 = sgdRun(PART2.steps * PART2.ratio);

    this.bowl = new Bowl3D(
      { center, hessian: [2, 2 * st, 2 * stt], fmin, half: [2.3, 1.8], levels: [0.1, 0.3, 0.7, 1.3, 2.2] },
      this.getAttribute('label'),
      () => this.draw(),
    );
    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, this.bowl.svg);

    const end2 = { part: 2, gd: this.gd2.length, sgd: this.sgd2.length };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.state = end2;
      this.draw();
      return;
    }
    this.draw();
    const len1 = (PART1.steps + 1) * PART1.ms + PAUSE;
    const len2 = (PART2.steps + 1) * PART2.ms + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const time = elapsed % (len1 + len2);
      let next;
      if (time < len1) {
        const k = Math.min(PART1.steps, Math.floor(time / PART1.ms)) + 1;
        next = { part: 1, gd: k, sgd: k };
      } else {
        // Gradient descent jumps once per tick; SGD runs its 100 steps smoothly through the tick.
        const steps = Math.min(PART2.steps, (time - len1) / PART2.ms);
        next = { part: 2, gd: Math.floor(steps) + 1, sgd: Math.floor(steps * PART2.ratio) + 1 };
      }
      if (next.part !== this.state.part || next.gd !== this.state.gd || next.sgd !== this.state.sgd) {
        this.state = next;
        this.draw();
      }
    });
  }

  private draw() {
    const { part, gd, sgd } = this.state;
    const gdPath = (part === 1 ? this.gd1 : this.gd2).slice(0, gd);
    const sgdPath = (part === 1 ? this.sgd1 : this.sgd2).slice(0, sgd);
    this.bowl.clearPaths();
    this.bowl.drawPath(sgdPath, RED, part === 1);
    this.bowl.drawPath(gdPath, BLUE);

    const fmt = (p: Pt[]) => this.bowl.f(...p[p.length - 1]).toFixed(3);
    const pad = (n: number, w: number) => String(n).padStart(w, ' ');
    const title = part === 1 ? 'Same number of steps' : 'Same amount of work';
    const g = gd - 1;
    const s = sgd - 1;
    this.readout.replaceChildren();
    const line = (text: string, color?: string) => {
      const span = document.createElement('span');
      span.textContent = text;
      if (color) span.style.color = color;
      this.readout.append(span, '\n');
    };
    line(title);
    line(`gradient descent: ${pad(g, 3)} steps, ${pad(g * N, 6)} points used, f = ${fmt(gdPath)}`, BLUE);
    line(`SGD, batch ${BATCH}:    ${pad(s, 3)} steps, ${pad(s * BATCH, 6)} points used, f = ${fmt(sgdPath)}`, RED);
  }
}

customElements.define('sgd-plot', SgdPlot);
