// <momentum-plot>: gradient descent, momentum and Adam racing down a narrow valley in 3D, for the optimization posts.
//
// The bowl is f(x, y) = x² + 25y², whose Hessian has eigenvalues 2 and 50, so the valley is 25 times more curved
// across (y) than along (x). All three start at (−3, 0.7) and take one step per tick:
//   gradient descent (blue)  η = 0.038, just under the limit 2/50, so it zig-zags across the valley and crawls along it
//   momentum (yellow)        η = 0.03, β = 0.8: v ← βv + ∇f, θ ← θ − ηv
//   Adam (red)               η = 0.3, β₁ = 0.9, β₂ = 0.999, with the usual start-up correction
// Dragging the figure turns it.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the end state.

import { Bowl3D, BLUE, YELLOW, RED, animateWhileVisible } from './bowl3d.ts';

type Pt = [number, number];
const K = 25;
const START: Pt = [-3, 0.7];
const STEPS = 60;
const STEP_MS = 420;
const PAUSE = 2500;

const grad = ([x, y]: Pt): Pt => [2 * x, 2 * K * y];

function gd(eta: number) {
  const path: Pt[] = [START];
  for (let k = 0; k < STEPS; k++) {
    const [x, y] = path[k];
    const [gx, gy] = grad(path[k]);
    path.push([x - eta * gx, y - eta * gy]);
  }
  return path;
}

function momentum(eta: number, beta: number) {
  const path: Pt[] = [START];
  let v: Pt = [0, 0];
  for (let k = 0; k < STEPS; k++) {
    const [x, y] = path[k];
    const [gx, gy] = grad(path[k]);
    v = [beta * v[0] + gx, beta * v[1] + gy];
    path.push([x - eta * v[0], y - eta * v[1]]);
  }
  return path;
}

function adam(eta: number, b1 = 0.9, b2 = 0.999) {
  const path: Pt[] = [START];
  let m: Pt = [0, 0];
  let s: Pt = [0, 0];
  for (let k = 1; k <= STEPS; k++) {
    const g = grad(path[k - 1]);
    m = [b1 * m[0] + (1 - b1) * g[0], b1 * m[1] + (1 - b1) * g[1]];
    s = [b2 * s[0] + (1 - b2) * g[0] ** 2, b2 * s[1] + (1 - b2) * g[1] ** 2];
    const step = (i: 0 | 1) => (eta * (m[i] / (1 - b1 ** k))) / (Math.sqrt(s[i] / (1 - b2 ** k)) + 1e-8);
    path.push([path[k - 1][0] - step(0), path[k - 1][1] - step(1)]);
  }
  return path;
}

const RUNS = [
  { name: 'gradient descent', color: BLUE, path: gd(0.038) },
  { name: 'momentum', color: YELLOW, path: momentum(0.03, 0.8) },
  { name: 'Adam', color: RED, path: adam(0.3) },
];

class MomentumPlot extends HTMLElement {
  private bowl!: Bowl3D;
  private readout!: HTMLDivElement;
  private shown = 1;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.bowl = new Bowl3D(
      { center: [0, 0], hessian: [2, 0, 2 * K], fmin: 0, half: [3.3, 1], levels: [0.2, 1, 2.5, 5, 9], az: -0.25, turn: 0.25, elev: 0.75, height: 340, rise: 0.25 },
      this.getAttribute('label'),
      () => this.draw(),
    );
    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, this.bowl.svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.shown = STEPS + 1;
      this.draw();
      return;
    }
    this.draw();
    const loop = (STEPS + 1) * STEP_MS + PAUSE;
    animateWhileVisible(this, (elapsed) => {
      const shown = Math.min(STEPS, Math.floor((elapsed % loop) / STEP_MS)) + 1;
      if (shown !== this.shown) {
        this.shown = shown;
        this.draw();
      }
    });
  }

  private draw() {
    this.bowl.clearPaths();
    this.readout.replaceChildren();
    const head = document.createElement('span');
    head.textContent = `step ${String(this.shown - 1).padStart(2, ' ')}`;
    this.readout.append(head, '\n');
    for (const { name, color, path } of RUNS) {
      const part = path.slice(0, this.shown);
      this.bowl.drawPath(part, color);
      const span = document.createElement('span');
      span.style.color = color;
      span.textContent = `${name.padEnd(16, ' ')} f = ${this.bowl.f(...part[part.length - 1]).toFixed(3).padStart(6, ' ')}`;
      this.readout.append(span, '\n');
    }
  }
}

customElements.define('momentum-plot', MomentumPlot);
