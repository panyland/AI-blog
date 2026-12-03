// Shared 3D drawing for the optimization animations (<gd-plot>, <sgd-plot>).
//
// Draws a quadratic bowl f(x, y) = fmin + ½ dᵀHd, with d the offset from the minimum, as a shaded wireframe seen
// from above at an angle, with its contour ellipses on a floor underneath. Paths of (x, y) points are drawn on the
// surface with their shadows on the floor. Dragging turns the scene; the scale is fixed so that it never clips.

const SVG = 'http://www.w3.org/2000/svg';
export const INK = '#2b2e33';
export const MUTED = '#5d6570';
export const RED = '#c2475a';
export const BLUE = '#3a6ea5';
export const YELLOW = '#d4a20f';
const SURFACE = '#f4c430';
const WIRE = '#c9b56a';
const W = 640;
const H = 420;
const N = 16;
const FLOOR = 0.45; // gap between the lowest point and the floor, in the same units as x and y
const ELEV = 0.62; // default view elevation, radians above the floor

export interface Bowl {
  center: [number, number];
  /** Hessian entries [a, b, c] for the matrix [[a, b], [b, c]]. */
  hessian: [number, number, number];
  fmin: number;
  /** Half the width of the drawn area in x and y, around the centre. */
  half: [number, number];
  /** Contour levels, as heights above fmin. */
  levels: number[];
  /** Starting view angle (default −0.65), and how far dragging may turn it either way (default: all the way round). */
  az?: number;
  turn?: number;
  /** View elevation in radians (default 0.62); larger looks more from above. */
  elev?: number;
  /** Height of the drawing in px (default 420; the width is always 640). */
  height?: number;
  /** Height of the highest corner above the lowest point, relative to the larger half-width (default 0.5). */
  rise?: number;
}

export function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export class Bowl3D {
  readonly svg: SVGSVGElement;
  private scene = el('g');
  private overlay = el('g');
  private az = -0.65;
  private elev = ELEV;
  private h = H;
  private zs: number;
  private scale = 1;
  private cx = 0;
  private cy = 0;

  constructor(private bowl: Bowl, label: string | null, private redraw: () => void) {
    this.h = bowl.height ?? H;
    const svg = el('svg', { viewBox: `0 0 ${W} ${this.h}`, width: W, height: this.h });
    svg.setAttribute('role', 'img');
    Object.assign(svg.style, { maxWidth: `${W}px`, width: '100%', height: 'auto', margin: '0 auto', touchAction: 'pan-y', cursor: 'grab' });
    if (label) svg.setAttribute('aria-label', label);
    svg.append(this.scene, this.overlay);
    this.svg = svg;
    this.az = bowl.az ?? this.az;
    this.elev = bowl.elev ?? ELEV;
    const az0 = this.az;

    const [hx, hy] = bowl.half;
    // Vertical scale: by default the highest corner sits a quarter of the width above the lowest point.
    const top = Math.max(...this.corners().map(([x, y]) => this.f(x, y))) - bowl.fmin;
    this.zs = ((bowl.rise ?? 0.5) * Math.max(hx, hy)) / top;
    this.fit();
    this.drawScene();

    let drag: number | null = null;
    svg.addEventListener('pointerdown', (e) => {
      drag = e.clientX;
      svg.setPointerCapture(e.pointerId);
      svg.style.cursor = 'grabbing';
    });
    svg.addEventListener('pointermove', (e) => {
      if (drag === null) return;
      this.az += (e.clientX - drag) * 0.01;
      if (bowl.turn !== undefined) this.az = Math.min(az0 + bowl.turn, Math.max(az0 - bowl.turn, this.az));
      drag = e.clientX;
      this.drawScene();
      this.redraw();
    });
    const release = () => {
      drag = null;
      svg.style.cursor = 'grab';
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
  }

  f(x: number, y: number) {
    const [a, b, c] = this.bowl.hessian;
    const dx = x - this.bowl.center[0];
    const dy = y - this.bowl.center[1];
    return this.bowl.fmin + 0.5 * (a * dx * dx + 2 * b * dx * dy + c * dy * dy);
  }

  /** Whether a point is close enough to the drawn area to be shown. */
  near(x: number, y: number, margin = 1.3) {
    const [hx, hy] = this.bowl.half;
    return Math.abs(x - this.bowl.center[0]) <= hx * margin && Math.abs(y - this.bowl.center[1]) <= hy * margin;
  }

  private corners(): [number, number][] {
    const [x0, y0] = this.bowl.center;
    const [hx, hy] = this.bowl.half;
    return [[x0 - hx, y0 - hy], [x0 + hx, y0 - hy], [x0 + hx, y0 + hy], [x0 - hx, y0 + hy]];
  }

  private floorZ() {
    return this.bowl.fmin - FLOOR / this.zs;
  }

  /** Unscaled screen position and depth (larger is further away), at azimuth az. */
  private raw(x: number, y: number, z: number, az = this.az): [number, number, number] {
    const px = x - this.bowl.center[0];
    const py = y - this.bowl.center[1];
    const c = Math.cos(az);
    const s = Math.sin(az);
    const sx = px * c - py * s;
    const d = px * s + py * c;
    const zz = (z - this.bowl.fmin) * this.zs;
    return [sx, -(zz * Math.cos(this.elev) + d * Math.sin(this.elev)), d * Math.cos(this.elev) - zz * Math.sin(this.elev)];
  }

  /** Scale and offset that fit the whole scene at every azimuth it can be turned to, so it never clips or rescales. */
  private fit() {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const [cx, cy] = this.bowl.center;
    const [hx, hy] = this.bowl.half;
    const pts = [...this.corners(), [cx, cy + hy], [cx, cy - hy], [cx + hx, cy], [cx - hx, cy]];
    const turn = this.bowl.turn ?? Math.PI;
    for (let a = this.az - turn; a <= this.az + turn + 1e-9; a += turn / 36) {
      for (const [x, y] of pts) {
        for (const z of [this.f(x, y), this.floorZ()]) {
          const [px, py] = this.raw(x, y, z, a);
          x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
        }
      }
    }
    this.scale = Math.min((W - 20) / (x1 - x0), (this.h - 20) / (y1 - y0));
    this.cx = W / 2 - ((x0 + x1) / 2) * this.scale;
    this.cy = this.h / 2 - ((y0 + y1) / 2) * this.scale;
  }

  project(x: number, y: number, z: number): [number, number, number] {
    const [sx, sy, d] = this.raw(x, y, z);
    return [this.cx + sx * this.scale, this.cy + sy * this.scale, d];
  }

  private pt(x: number, y: number, z: number) {
    const [px, py] = this.project(x, y, z);
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  }

  private drawScene() {
    this.scene.replaceChildren();
    const fz = this.floorZ();
    this.scene.append(el('polygon', { points: this.corners().map(([x, y]) => this.pt(x, y, fz)).join(' '), fill: '#f6f7f4', stroke: '#e3e8df' }));

    for (const level of this.bowl.levels) {
      for (const run of this.contour(level)) {
        this.scene.append(el('polyline', { points: run.map(([x, y]) => this.pt(x, y, fz)).join(' '), fill: 'none', stroke: MUTED, 'stroke-width': 0.8, 'stroke-opacity': 0.6 }));
      }
    }

    // Surface quads, far ones first.
    const [x0, y0] = this.corners()[0];
    const [hx, hy] = this.bowl.half;
    const quads: { d: number; pts: string }[] = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const xa = x0 + (2 * hx * i) / N;
        const xb = x0 + (2 * hx * (i + 1)) / N;
        const ya = y0 + (2 * hy * j) / N;
        const yb = y0 + (2 * hy * (j + 1)) / N;
        const cs: [number, number][] = [[xa, ya], [xb, ya], [xb, yb], [xa, yb]];
        const d = cs.reduce((s, [x, y]) => s + this.project(x, y, this.f(x, y))[2], 0) / 4;
        quads.push({ d, pts: cs.map(([x, y]) => this.pt(x, y, this.f(x, y))).join(' ') });
      }
    }
    quads.sort((p, q) => q.d - p.d);
    for (const q of quads) this.scene.append(el('polygon', { points: q.pts, fill: SURFACE, 'fill-opacity': 0.28, stroke: WIRE, 'stroke-width': 0.6 }));
    const [mx, my] = this.project(...this.bowl.center, this.bowl.fmin);
    this.scene.append(el('circle', { cx: mx.toFixed(1), cy: my.toFixed(1), r: 3, fill: INK }));
  }

  /** The contour ellipse ½ dᵀHd = level on the floor, split where it leaves the drawn area. */
  contour(level: number): [number, number][][] {
    const [a, b, c] = this.bowl.hessian;
    const mean = (a + c) / 2;
    const r = Math.sqrt(((a - c) / 2) ** 2 + b * b);
    const angle = 0.5 * Math.atan2(2 * b, a - c);
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
    const r1 = Math.sqrt(Math.max(0, 2 * level) / (mean + r));
    const r2 = Math.sqrt(Math.max(0, 2 * level) / (mean - r));
    const runs: [number, number][][] = [[]];
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * 2 * Math.PI;
      const x = this.bowl.center[0] + r1 * Math.cos(t) * ux - r2 * Math.sin(t) * uy;
      const y = this.bowl.center[1] + r1 * Math.cos(t) * uy + r2 * Math.sin(t) * ux;
      if (this.near(x, y, 1)) runs[runs.length - 1].push([x, y]);
      else if (runs[runs.length - 1].length) runs.push([]);
    }
    return runs.filter((run) => run.length > 1);
  }

  /** A curve of (x, y) points, drawn on the floor or lifted onto the surface. */
  drawCurve(pts: [number, number][], color: string, where: 'floor' | 'surface', attrs: Record<string, string | number> = {}) {
    const z = where === 'floor' ? () => this.floorZ() : (x: number, y: number) => this.f(x, y);
    this.overlay.append(el('polyline', {
      points: pts.map(([x, y]) => this.pt(x, y, z(x, y))).join(' '),
      fill: 'none', stroke: color, 'stroke-width': 1.5, 'stroke-linejoin': 'round', ...attrs,
    }));
  }

  /** Vertical lines from the floor up to the surface at the given points, like a fence along a curve. */
  drawFence(pts: [number, number][], color: string) {
    const fz = this.floorZ();
    for (const [x, y] of pts) {
      const [ax, ay] = this.project(x, y, fz);
      const [bx, by] = this.project(x, y, this.f(x, y));
      this.overlay.append(el('line', { x1: ax.toFixed(1), y1: ay.toFixed(1), x2: bx.toFixed(1), y2: by.toFixed(1), stroke: color, 'stroke-width': 1, 'stroke-opacity': 0.35 }));
    }
  }

  /** An arrow on the floor from (x, y) in the direction (dx, dy), with length len in scene units. */
  drawFloorArrow([x, y]: [number, number], [dx, dy]: [number, number], len: number, color: string) {
    const n = Math.hypot(dx, dy) || 1;
    const fz = this.floorZ();
    const [ax, ay] = this.project(x, y, fz);
    const [bx, by] = this.project(x + (dx / n) * len, y + (dy / n) * len, fz);
    const ang = Math.atan2(by - ay, bx - ax);
    const head = 9;
    const h1 = [bx - head * Math.cos(ang - 0.4), by - head * Math.sin(ang - 0.4)];
    const h2 = [bx - head * Math.cos(ang + 0.4), by - head * Math.sin(ang + 0.4)];
    this.overlay.append(el('line', { x1: ax.toFixed(1), y1: ay.toFixed(1), x2: bx.toFixed(1), y2: by.toFixed(1), stroke: color, 'stroke-width': 2.4 }));
    this.overlay.append(el('polygon', { points: `${bx.toFixed(1)},${by.toFixed(1)} ${h1[0].toFixed(1)},${h1[1].toFixed(1)} ${h2[0].toFixed(1)},${h2[1].toFixed(1)}`, fill: color }));
  }

  /** A ball at (x, y), on the surface or on the floor. */
  drawBall([x, y]: [number, number], color: string, where: 'floor' | 'surface' = 'surface', r = 6) {
    const [px, py] = this.project(x, y, where === 'floor' ? this.floorZ() : this.f(x, y));
    this.overlay.append(el('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r, fill: color, stroke: '#fff', 'stroke-width': 1.5 }));
  }

  clearPaths() {
    this.overlay.replaceChildren();
  }

  /** A path on the surface with its shadow on the floor; dots marks every point, otherwise only the last one. */
  drawPath(path: [number, number][], color: string, dots = true) {
    const inside = path.filter(([x, y]) => this.near(x, y));
    if (!inside.length) return;
    const fz = this.floorZ();
    this.overlay.append(el('polyline', { points: inside.map(([x, y]) => this.pt(x, y, fz)).join(' '), fill: 'none', stroke: color, 'stroke-opacity': 0.35, 'stroke-width': 1.5 }));
    this.overlay.append(el('polyline', { points: inside.map(([x, y]) => this.pt(x, y, this.f(x, y))).join(' '), fill: 'none', stroke: color, 'stroke-width': dots ? 2 : 1.4, 'stroke-linejoin': 'round' }));
    inside.forEach(([x, y], k) => {
      const last = k === inside.length - 1;
      if (!dots && !last) return;
      const [px, py] = this.project(x, y, this.f(x, y));
      this.overlay.append(el('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: last ? 6 : 3, fill: color, stroke: last ? '#fff' : 'none', 'stroke-width': 1.5 }));
    });
  }
}

/** Calls draw(elapsed ms) on every frame while the element is on screen, keeping time paused while it isn't. */
export function animateWhileVisible(host: HTMLElement, draw: (elapsed: number) => void) {
  let frame = 0;
  let started = 0;
  let elapsed = 0;
  let visible = false;
  const tick = (now: number) => {
    if (!visible) {
      frame = 0;
      return;
    }
    elapsed = Math.max(0, now - started);
    draw(elapsed);
    frame = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame) {
      started = performance.now() - elapsed;
      frame = requestAnimationFrame(tick);
    }
  }, { threshold: 0.3 }).observe(host);
}
