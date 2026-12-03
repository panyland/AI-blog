// <constraint-plot>: minimising a bowl along a constraint circle, in 3D, for the constrained optimization post.
//
// The bowl is f(x, y) = (x − 1.5)² + 2(y − 1)², lowest at (1.5, 1). The constraint is the unit circle
// g(x, y) = x² + y² − 1 = 0, drawn in red on the floor, as a fence up to the surface, and as a rail on the surface.
// A ball runs around the rail. On the floor, the contour line of f through the ball is drawn in blue, with arrows
// for the directions of ∇f (blue) and ∇g (red). The ball pauses where the two arrows lie along one line: at the
// lowest point on the circle (41.7°, f = 0.79, arrows opposite) and at the highest (242.5°, f = 10.97, same way).
// There the blue contour line touches the circle instead of crossing it. Dragging the figure turns it.
//
// Attributes:
//   label="..."     accessible description (role="img")
//
// The loop only runs while the figure is on screen; with prefers-reduced-motion it shows the ball at the minimum.

import { Bowl3D, BLUE, RED, INK, animateWhileVisible } from './bowl3d.ts';

type Pt = [number, number];
const DEG = Math.PI / 180;
const MIN = 41.67 * DEG;
const MAX = 242.55 * DEG - 2 * Math.PI; // reached by going clockwise from the minimum
// Clockwise tour: [from, to, ms] for moving parts, [angle, angle, ms] for pauses.
const START = 150 * DEG;
const TOUR: [number, number, number][] = [
  [START, MIN, 4000],
  [MIN, MIN, 2600],
  [MIN, MAX, 5500],
  [MAX, MAX, 2000],
  [MAX, START - 2 * Math.PI, 3500],
];
const LOOP = TOUR.reduce((s, [, , ms]) => s + ms, 0);
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

const gradF = ([x, y]: Pt): Pt => [2 * (x - 1.5), 4 * (y - 1)];
const gradG = ([x, y]: Pt): Pt => [2 * x, 2 * y];
const circle = (n: number, from = 0, to = 2 * Math.PI): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    return [Math.cos(t), Math.sin(t)];
  });

class ConstraintPlot extends HTMLElement {
  private bowl!: Bowl3D;
  private readout!: HTMLDivElement;
  private angle = START;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    this.bowl = new Bowl3D(
      { center: [1.5, 1], hessian: [2, 0, 4], fmin: 0, half: [2.8, 2.3], levels: [1, 3, 6, 10, 15], az: -0.5, elev: 0.75, rise: 0.4 },
      this.getAttribute('label'),
      () => this.draw(),
    );
    this.readout = document.createElement('div');
    this.readout.className = 'cp-readout';
    this.append(this.readout, this.bowl.svg);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.angle = MIN;
      this.draw();
      return;
    }
    this.draw();
    animateWhileVisible(this, (elapsed) => {
      let t = elapsed % LOOP;
      let i = 0;
      while (t >= TOUR[i][2]) t -= TOUR[i++][2];
      const [from, to, ms] = TOUR[i];
      const angle = from + (to - from) * ease(t / ms);
      if (angle !== this.angle) {
        this.angle = angle;
        this.draw();
      }
    });
  }

  private draw() {
    const b = this.bowl;
    const p: Pt = [Math.cos(this.angle), Math.sin(this.angle)];
    const fp = b.f(...p);
    b.clearPaths();
    for (const run of b.contour(fp)) b.drawCurve(run, BLUE, 'floor', { 'stroke-width': 2 });
    b.drawCurve(circle(120), RED, 'floor', { 'stroke-width': 2 });
    b.drawFence(circle(48), RED);
    b.drawCurve(circle(120), RED, 'surface', { 'stroke-width': 3 });
    b.drawFloorArrow(p, gradF(p), 0.8, BLUE);
    b.drawFloorArrow(p, gradG(p), 0.8, RED);
    b.drawBall(p, INK, 'floor', 4);
    b.drawBall(p, RED);

    const [fx, fy] = gradF(p);
    const [gx, gy] = gradG(p);
    const cos = (fx * gx + fy * gy) / (Math.hypot(fx, fy) * Math.hypot(gx, gy));
    const deg = Math.acos(Math.max(-1, Math.min(1, cos))) / DEG;
    let note = '';
    if (deg > 177) note = '   parallel: lowest point on the circle';
    else if (deg < 3) note = '   parallel: highest point on the circle';
    this.readout.replaceChildren();
    const line = (text: string, color?: string) => {
      const span = document.createElement('span');
      span.textContent = text;
      if (color) span.style.color = color;
      this.readout.append(span, '\n');
    };
    line(`f = ${fp.toFixed(2).padStart(5, ' ')} on the circle`);
    line(`angle between ∇f and ∇g: ${deg.toFixed(0).padStart(3, ' ')}°${note}`, note ? RED : undefined);
  }
}

customElements.define('constraint-plot', ConstraintPlot);
