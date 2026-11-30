// <linear-map>: an animated figure of a transformation moving the plane.
//
// The grid, the unit square and the arrows morph from where they start (the identity) to where the
// transformation sends them, hold, and morph back, in a loop that only runs while the figure is on screen.
// With prefers-reduced-motion, the figure shows the end state and doesn't move.
//
// What moves the plane (one of):
//   matrix="a,b,c,d"          a matrix, row by row: [[a, b], [c, d]]
//   angle="90"                a rotation by this many degrees, turned smoothly (a straight morph to the
//                             rotation matrix would shrink the arrows halfway through)
//   steps="0,-1,1,0; rot 90"  several transformations applied one after the other, each a matrix or
//                             "rot <degrees>", with a short pause between them
//   shift="1,0.5"             not linear: move everything by this vector
//   bend="0.25"               not linear: (x, y) goes to (x, y + 0.25 x²)
//
// What is drawn (all optional):
//   view="x0,x1,y0,y1"        visible region in plane coordinates (default -2.5,2.5,-2.5,2.5)
//   vectors="1,2,x; 2,0,,red" extra arrows: x,y, an optional bold name, an optional colour (ink, blue,
//                             red, green)
//   points="1,3; 3,-1"        dots that move along, with the same optional name and colour
//   marks="-1,2,never reached" dots that stay where they are, with an optional label
//   lines="1,1; 1,-1"         highlighted lines through the origin, along these directions (they don't move)
//   square                    shade the unit square
//   area                      show the current area of the unit square's image
//   origin                    mark where the origin goes
//   no-basis                  hide the arrows for (1, 0) and (0, 1)
//   no-grid                   hide the moving grid
//   normalize="2"             draw every arrow with this length (default 1), so only its direction shows
//   coords                    label arrows with their current coordinates
//   heading="shear"           a small title above the figure
//   label="..."               accessible description (role="img")

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#2b2e33';
const MUTED = '#5d6570';
const GRID = '#c9d1c3';
const BLUE = '#3a6ea5';
const RED = '#c2475a';
const GREEN = '#5b8c5a';
const MARKER = '#f4c430';
const COLORS: Record<string, string> = { ink: INK, blue: BLUE, red: RED, green: GREEN };
const PX = 56; // pixels per unit

// Timeline in milliseconds.
const REST = 700; // before the first move
const FORWARD = 1500; // each move forward
const PAUSE = 600; // between moves
const HOLD = 1700; // at the end
const BACK = 1100; // each move back

type Vec = [number, number];
type Mat = [number, number, number, number];
type Step = { m: Mat } | { angle: number };

const I: Mat = [1, 0, 0, 1];
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const apply = (m: Mat, [x, y]: Vec): Vec => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];
const mul = (a: Mat, b: Mat): Mat => [
  a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
];
const nums = (s: string | null) => (s ?? '').split(',').map((v) => Number(v.trim()));
const list = (s: string | null) => (s ?? '').split(';').map((v) => v.trim()).filter(Boolean);
const fmt = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
};

/** A step a fraction s of the way from the identity. */
function partial(step: Step, s: number): Mat {
  if ('angle' in step) {
    const a = (step.angle * s * Math.PI) / 180;
    return [Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a)];
  }
  const [a, b, c, d] = step.m;
  return [1 + (a - 1) * s, b * s, c * s, 1 + (d - 1) * s];
}

function parseStep(spec: string): Step {
  const rot = spec.match(/^rot\s+(-?[\d.]+)$/);
  return rot ? { angle: Number(rot[1]) } : { m: nums(spec) as Mat };
}

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

interface Arrow {
  from: Vec;
  name?: string;
  line: SVGLineElement;
  head: SVGPolygonElement;
  text?: SVGTextElement;
}

interface Dot {
  from: Vec;
  name?: string;
  dot: SVGCircleElement;
  text?: SVGTextElement;
}

/** The state of the figure at one moment: the steps done so far, and how far into the current one. */
interface Moment {
  matrix: Mat;
  s: number; // overall progress from 0 (start) to 1 (end), for the non-linear maps
}

class LinearMap extends HTMLElement {
  private steps: Step[] = [];
  private shift: Vec | null = null;
  private bend: number | null = null;
  private view = [-2.5, 2.5, -2.5, 2.5];
  private grid?: SVGPathElement;
  private square?: SVGPolygonElement;
  private areaText?: SVGTextElement;
  private origin?: SVGCircleElement;
  private arrows: Arrow[] = [];
  private dots: Dot[] = [];
  private frame = 0;
  private started = 0;
  private visible = false;

  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';
    if (this.hasAttribute('steps')) this.steps = list(this.getAttribute('steps')).map(parseStep);
    else if (this.hasAttribute('angle')) this.steps = [{ angle: Number(this.getAttribute('angle')) }];
    else if (this.hasAttribute('matrix')) this.steps = [{ m: nums(this.getAttribute('matrix')) as Mat }];
    if (this.hasAttribute('shift')) this.shift = nums(this.getAttribute('shift')) as Vec;
    if (this.hasAttribute('bend')) this.bend = Number(this.getAttribute('bend'));
    if (!this.steps.length) this.steps = [{ m: I }];
    if (this.hasAttribute('view')) this.view = nums(this.getAttribute('view'));
    this.build();

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(this.moment(Infinity));
      return;
    }
    this.draw(this.moment(0));
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible && !this.frame) {
        this.started = performance.now();
        this.frame = requestAnimationFrame(this.tick);
      }
    }, { threshold: 0.4 }).observe(this);
  }

  private get loop() {
    const n = this.steps.length;
    return REST + n * FORWARD + (n - 1) * PAUSE + HOLD + n * BACK;
  }

  private tick = (now: number) => {
    if (!this.visible) {
      this.frame = 0;
      return;
    }
    this.draw(this.moment((now - this.started) % this.loop));
    this.frame = requestAnimationFrame(this.tick);
  };

  /** Where the animation is at time t into the loop (Infinity means the end state). */
  private moment(t: number): Moment {
    const n = this.steps.length;
    const done = (k: number) => this.steps.slice(0, k).reduce((m, step) => mul(partial(step, 1), m), I);
    const at = (k: number, s: number): Moment => ({ matrix: mul(partial(this.steps[k], s), done(k)), s: (k + s) / n });
    if (t === Infinity) return at(n - 1, 1);
    if (t < REST) return at(0, 0);
    t -= REST;
    for (let k = 0; k < n; k++) {
      if (t < FORWARD) return at(k, ease(t / FORWARD));
      t -= FORWARD;
      const wait = k < n - 1 ? PAUSE : HOLD;
      if (t < wait) return at(k, 1);
      t -= wait;
    }
    for (let k = n - 1; k >= 0; k--) {
      if (t < BACK) return at(k, 1 - ease(t / BACK));
      t -= BACK;
    }
    return at(0, 0);
  }

  /** Where the point p goes at this moment. */
  private map(p: Vec, { matrix, s }: Moment): Vec {
    let [x, y] = apply(matrix, p);
    if (this.shift) [x, y] = [x + s * this.shift[0], y + s * this.shift[1]];
    if (this.bend !== null) y += s * this.bend * x * x;
    return [x, y];
  }

  private px([x, y]: Vec): Vec {
    const [x0, , , y1] = this.view;
    return [(x - x0) * PX, (y1 - y) * PX];
  }

  private build() {
    const [x0, x1, y0, y1] = this.view;
    const w = (x1 - x0) * PX;
    const h = (y1 - y0) * PX;
    const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h });
    svg.setAttribute('role', 'img');
    // Grow with the column, but not so far that the labels become huge.
    svg.style.maxWidth = `${Math.round(w * 1.4)}px`;
    svg.style.margin = '0 auto';
    if (this.hasAttribute('label')) svg.setAttribute('aria-label', this.getAttribute('label')!);

    for (const spec of list(this.getAttribute('lines'))) {
      const [dx, dy] = nums(spec);
      const k = 40 / Math.hypot(dx, dy);
      const [ax, ay] = this.px([-k * dx, -k * dy]);
      const [bx, by] = this.px([k * dx, k * dy]);
      svg.append(el('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: MARKER, 'stroke-width': 7, 'stroke-opacity': 0.7 }));
    }
    if (!this.hasAttribute('no-grid')) {
      this.grid = el('path', { stroke: GRID, 'stroke-width': 1, fill: 'none' });
      svg.append(this.grid);
    }
    if (this.hasAttribute('square')) {
      const outline = [[0, 0], [1, 0], [1, 1], [0, 1]].map((p) => this.px(p as Vec).join(',')).join(' ');
      svg.append(el('polygon', { points: outline, fill: 'none', stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '4 3', opacity: 0.5 }));
      this.square = el('polygon', { fill: MARKER, 'fill-opacity': 0.45, stroke: MARKER, 'stroke-width': 2 });
      svg.append(this.square);
    }

    // Axes through the origin, with integer ticks.
    const [ox, oy] = this.px([0, 0]);
    svg.append(el('line', { x1: 0, y1: oy, x2: w, y2: oy, stroke: INK, 'stroke-width': 1 }));
    svg.append(el('line', { x1: ox, y1: 0, x2: ox, y2: h, stroke: INK, 'stroke-width': 1 }));
    const text = (x: number, y: number, content: string, attrs: Record<string, string | number> = {}) => {
      const node = el('text', { x, y, fill: MUTED, 'font-size': 12, ...attrs });
      node.textContent = content;
      svg.append(node);
      return node;
    };
    for (let i = Math.ceil(x0); i <= Math.floor(x1); i++) {
      if (i !== 0) text(this.px([i, 0])[0], oy + 15, fmt(i), { 'text-anchor': 'middle' });
    }
    for (let i = Math.ceil(y0); i <= Math.floor(y1); i++) {
      if (i !== 0) text(ox - 6, this.px([0, i])[1] + 4, fmt(i), { 'text-anchor': 'end' });
    }
    text(w - 12, oy - 6, 'x', { fill: INK, 'font-size': 15, 'font-style': 'italic' });
    text(ox + 6, 13, 'y', { fill: INK, 'font-size': 15, 'font-style': 'italic' });

    for (const spec of list(this.getAttribute('marks'))) {
      const [x, y, name] = spec.split(',').map((s) => s.trim());
      const [cx, cy] = this.px([Number(x), Number(y)]);
      svg.append(el('circle', { cx, cy, r: 5, fill: RED }));
      if (name) text(cx, cy - 13, name, { fill: RED, 'font-size': 14, 'text-anchor': 'middle' });
    }

    const parse = (spec: string, fallback: string) => {
      const [x, y, name, color] = spec.split(',').map((s) => s.trim());
      return { at: [Number(x), Number(y)] as Vec, name: name || undefined, color: COLORS[color] ?? fallback };
    };
    const vectors: { at: Vec; color: string; name?: string }[] = [];
    if (!this.hasAttribute('no-basis')) vectors.push({ at: [1, 0], color: BLUE }, { at: [0, 1], color: RED });
    vectors.push(...list(this.getAttribute('vectors')).map((s) => parse(s, INK)));
    for (const v of vectors) {
      const line = el('line', { stroke: v.color, 'stroke-width': 2.5, 'stroke-linecap': 'round' });
      const head = el('polygon', { fill: v.color });
      const arrow: Arrow = { from: v.at, name: v.name, line, head };
      svg.append(line, head);
      if (this.hasAttribute('coords') || v.name) {
        arrow.text = el('text', { fill: v.color, 'font-size': 14, 'font-weight': v.name ? 'bold' : 'normal' });
        svg.append(arrow.text);
      }
      this.arrows.push(arrow);
    }
    for (const p of list(this.getAttribute('points')).map((s) => parse(s, BLUE))) {
      const dot: Dot = { from: p.at, name: p.name, dot: el('circle', { r: 5, fill: p.color }) };
      svg.append(dot.dot);
      if (p.name) {
        dot.text = el('text', { fill: p.color, 'font-size': 14 });
        dot.text.textContent = p.name;
        svg.append(dot.text);
      }
      this.dots.push(dot);
    }
    if (this.hasAttribute('origin')) {
      this.origin = el('circle', { r: 5, fill: INK });
      svg.append(this.origin);
    }
    if (this.hasAttribute('area')) {
      this.areaText = text(10, 22, '', { fill: INK, 'font-size': 15 });
    }

    if (this.hasAttribute('heading')) {
      const heading = document.createElement('div');
      heading.className = 'lm-heading';
      heading.textContent = this.getAttribute('heading');
      this.append(heading);
    }
    this.append(svg);
  }

  private draw(now: Moment) {
    const linear = !this.shift && this.bend === null;
    if (this.grid) {
      const K = 12;
      // Straight lines need only their ends; bent ones are traced point by point.
      const samples = linear ? 1 : 60;
      let d = '';
      for (let k = -K; k <= K; k++) {
        for (const vertical of [true, false]) {
          for (let i = 0; i <= samples; i++) {
            const u = -K + (2 * K * i) / samples;
            const [x, y] = this.px(this.map(vertical ? [k, u] : [u, k], now));
            d += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
          }
        }
      }
      this.grid.setAttribute('d', d);
    }

    if (this.square) {
      const corners = [[0, 0], [1, 0], [1, 1], [0, 1]] as Vec[];
      this.square.setAttribute('points', corners.map((c) => this.px(this.map(c, now)).join(',')).join(' '));
    }
    if (this.areaText) {
      const [a, b, c, d] = now.matrix;
      this.areaText.textContent = `area ${fmt(Math.abs(a * d - b * c))}`;
    }

    const [ox, oy] = this.px(this.map([0, 0], now));
    if (this.origin) {
      this.origin.setAttribute('cx', String(ox));
      this.origin.setAttribute('cy', String(oy));
    }
    for (const a of this.arrows) {
      const tip = this.map(a.from, now);
      let [tx, ty] = this.px(tip);
      if (this.hasAttribute('normalize')) {
        const n = (Math.hypot(tip[0], tip[1]) || 1) / (Number(this.getAttribute('normalize')) || 1);
        [tx, ty] = this.px([tip[0] / n, tip[1] / n]);
      }
      const len = Math.hypot(tx - ox, ty - oy);
      const [ux, uy] = len > 1e-6 ? [(tx - ox) / len, (ty - oy) / len] : [1, 0];
      const head = Math.min(11, len * 0.6);
      const [bx, by] = [tx - ux * head, ty - uy * head];
      a.line.setAttribute('x1', String(ox));
      a.line.setAttribute('y1', String(oy));
      a.line.setAttribute('x2', String(bx));
      a.line.setAttribute('y2', String(by));
      const half = head * 0.45;
      a.head.setAttribute('points', `${tx},${ty} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`);
      a.head.style.display = len < 2 ? 'none' : '';
      if (a.text) {
        const coords = this.hasAttribute('coords') ? `(${fmt(tip[0])}, ${fmt(tip[1])})` : '';
        a.text.textContent = a.name ? `${a.name}${coords ? ' = ' + coords : ''}` : coords;
        if (Math.abs(ux) < 0.3) {
          // Near-vertical arrow: label beside the tip, clear of the y axis.
          a.text.setAttribute('x', String(tx + 9));
          a.text.setAttribute('y', String(ty + 6));
          a.text.setAttribute('text-anchor', 'start');
        } else {
          // Baseline a little above the tip, so labels of horizontal arrows sit above the x axis.
          a.text.setAttribute('x', String(tx + ux * 10));
          a.text.setAttribute('y', String(ty + uy * 12 - 5));
          a.text.setAttribute('text-anchor', ux < 0 ? 'end' : 'start');
        }
      }
    }
    for (const p of this.dots) {
      const [cx, cy] = this.px(this.map(p.from, now));
      p.dot.setAttribute('cx', String(cx));
      p.dot.setAttribute('cy', String(cy));
      p.text?.setAttribute('x', String(cx + 9));
      p.text?.setAttribute('y', String(cy - 8));
    }
  }
}

customElements.define('linear-map', LinearMap);
