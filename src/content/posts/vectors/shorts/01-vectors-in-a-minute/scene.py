import random

from shortstyle import *

# Plane for (3, 2) + (1, 3) = (4, 5), upper part of the frame.
O = LEFT * 2.2 + DOWN * 0.3
U = 0.95
# Centered plane for scaling v = (2, 1) both ways.
O2 = LEFT * 0.85 + UP * 1.6
U2 = 0.85
HOUSES = [(120, 4, 15), (65, 2, 40), (45, 1, 8), (150, 5, 3), (85, 3, 25), (110, 4, 20)]


def pt(x, y, o=O, u=U):
    return o + RIGHT * x * u + UP * y * u


def arrow(a, b, color, width=10):
    return Arrow(a, b, buff=0, color=color, stroke_width=width, max_tip_length_to_length_ratio=0.14)


def P(size, age):
    """Feature space: size 30..170 m² on x, age 0..50 years on y."""
    return np.array([-3.0 + (size - 30) / 140 * 6.6, -1.6 + age / 50 * 6.2, 0])


def house_icon():
    body = Square(1.4).set_stroke(INK, 5)
    roof = Polygon([-0.9, 0.7, 0], [0.9, 0.7, 0], [0, 1.5, 0]).set_stroke(INK, 5)
    door = Rectangle(width=0.35, height=0.6).set_stroke(INK, 4).move_to(body.get_bottom() + UP * 0.3)
    return VGroup(body, roof, door)


def long_column():
    nums = ["0.21", "-1.30", "0.74", r"\vdots", "1.18"]
    return Matrix([[n] for n in nums], element_to_mobject_config={"font_size": 52}, v_buff=0.75).set_color(ACCENT)


class Short(BeatScene):
    def beat_hook(self):
        things = VGroup(*[label(t, size=36) for t in ("measurements", "pixels", "word")]).arrange(RIGHT, buff=0.6)
        things.move_to(UP * 5.4)
        self.col = long_column().move_to(UP * 1.8)
        self.play(LaggedStart(*[FadeIn(t, shift=DOWN * 0.2) for t in things], lag_ratio=0.25), run_time=self.part(0.3))
        self.play(*[t.animate.move_to(self.col).scale(0.3).set_opacity(0) for t in things],
                  FadeIn(self.col, scale=0.8), run_time=self.part(0.35))
        self.remove(things)

    def beat_arrow(self):
        self.grid = VGroup(
            *[Line(pt(x, -1), pt(x, 5.8)) for x in range(-1, 6)],
            *[Line(pt(-1, y), pt(5.5, y)) for y in range(-1, 6)],
        ).set_stroke(GRID, 2)
        self.axes = VGroup(Line(pt(-1, 0), pt(5.5, 0)), Line(pt(0, -1), pt(0, 5.8))).set_stroke(MUTED, 3)
        c32 = Matrix([[3], [2]], element_to_mobject_config={"font_size": 60}).move_to(pt(5.4, 0.9))
        c32.get_entries()[0].set_color(BLUE)
        c32.get_entries()[1].set_color(RED)
        c32.get_brackets().set_color(INK)
        self.play(ReplacementTransform(self.col, c32), FadeIn(self.grid), Create(self.axes), run_time=self.part(0.25))
        right = DashedLine(pt(0, 0), pt(3, 0)).set_stroke(BLUE, 7)
        up = DashedLine(pt(3, 0), pt(3, 2)).set_stroke(RED, 7)
        self.play(Create(right), run_time=self.part(0.2))
        self.play(Create(up), run_time=self.part(0.15))
        self.v = arrow(pt(0, 0), pt(3, 2), ACCENT)
        self.play(GrowArrow(self.v), run_time=self.part(0.2))
        self.col, self.steps = c32, VGroup(right, up)

    def beat_add(self):
        self.play(FadeOut(self.steps), FadeOut(self.col), run_time=self.part(0.1))
        w = arrow(pt(3, 2), pt(4, 5), BLUE)
        wl = tex("(1, 3)", font_size=48, color=BLUE).next_to(w.get_center(), RIGHT, buff=0.3)
        self.play(GrowArrow(w), FadeIn(wl), run_time=self.part(0.2))
        s = arrow(pt(0, 0), pt(4, 5), GREEN)
        sl = tex("(4, 5)", font_size=48, color=GREEN).next_to(pt(4, 5), RIGHT, buff=0.2)
        self.play(GrowArrow(s), FadeIn(sl), run_time=self.part(0.2))
        eq = tex("(", "3", ",", "2", ")", "+", "(", "1", ",", "3", ")", "=", "(", "4", ",", "5", ")",
                 font_size=60).move_to(DOWN * 1.95)
        for i, c in ((1, ACCENT), (3, ACCENT), (7, BLUE), (9, BLUE), (13, GREEN), (15, GREEN)):
            eq[i].set_color(c)
        self.play(Write(eq), run_time=self.part(0.3))
        self.plane = VGroup(self.grid, self.axes, self.v, w, wl, s, sl, eq)

    def beat_scale(self):
        self.play(FadeOut(self.plane), run_time=self.part(0.1))
        p = lambda x, y: pt(x, y, O2, U2)
        grid = VGroup(*[Line(p(x, -1.5), p(x, 2.5)) for x in range(-2, 6)],
                      *[Line(p(-3, y), p(5, y)) for y in range(-1, 3)]).set_stroke(GRID, 2)
        axes = VGroup(Line(p(-3, 0), p(5, 0)), Line(p(0, -1.5), p(0, 2.5))).set_stroke(MUTED, 3)
        d = normalize(p(2, 1) - O2)
        line = DashedLine(O2 - d * 3.0, O2 + d * 4.6).set_stroke(MUTED, 3, opacity=0.6)
        v = arrow(p(0, 0), p(2, 1), ACCENT, 12).set_z_index(2)
        self.play(FadeIn(grid), Create(axes), Create(line), GrowArrow(v), run_time=self.part(0.15))
        v2 = arrow(p(0, 0), p(4, 2), BLUE).set_z_index(1)
        vh = arrow(p(0, 0), p(1, 0.5), GREEN, 8).set_z_index(3)
        vm = arrow(p(0, 0), p(-2, -1), RED).set_z_index(2)
        labels = VGroup(
            tex(r"2\mathbf{v}", font_size=44, color=BLUE).next_to(p(4, 2), UP, buff=0.15),
            tex(r"0.5\mathbf{v}", font_size=40, color=GREEN).next_to(p(1, 0.5), DOWN + RIGHT, buff=0.05),
            tex(r"-\mathbf{v}", font_size=44, color=RED).next_to(p(-2, -1), DOWN, buff=0.15),
        )
        for a, l in zip((v2, vh, vm), labels):
            self.play(TransformFromCopy(v, a), FadeIn(l), run_time=self.part(0.14))
        word = label("scalar", size=80, color=ACCENT).move_to(UP * 5.3)
        self.play(FadeIn(word, shift=UP * 0.2), run_time=self.part(0.15))
        self.scale_group = VGroup(grid, axes, line, v, v2, vh, vm, labels, word)

    def beat_dims(self):
        self.play(self.scale_group.animate.scale(0.3).move_to(UP * 5.3).set_opacity(0), run_time=self.part(0.25))
        self.remove(self.scale_group)
        self.col = long_column().move_to(UP * 1.8)
        note = label("10 000 components", size=42, color=MUTED).next_to(self.col, UP, buff=0.5)
        self.play(FadeIn(self.col, shift=UP * 0.3), run_time=self.part(0.25))
        self.play(FadeIn(note), run_time=self.part(0.2))
        self.note = note

    def beat_data(self):
        icon = house_icon().move_to(LEFT * 2.8 + UP * 2.6)
        vec = Matrix([["120"], ["4"], ["15"]], element_to_mobject_config={"font_size": 56}).set_color(INK)
        vec.move_to(LEFT * 0.5 + UP * 2.6)
        self.play(FadeOut(self.note), ReplacementTransform(self.col, vec), Create(icon), run_time=self.part(0.3))
        tags = VGroup(*[label(n, size=34, color=c) for n, c in
                        zip(["size (m²)", "rooms", "age (years)"], (BLUE, RED, GREEN))])
        for t, e in zip(tags, vec.get_entries()):
            t.next_to(vec, RIGHT, buff=0.35).set_y(e.get_y())
        self.play(LaggedStart(*[FadeIn(t, shift=LEFT * 0.2) for t in tags], lag_ratio=0.3), run_time=self.part(0.35))
        self.house = VGroup(icon, vec, tags)

    def beat_payoff(self):
        axes = VGroup(Line(P(30, 0), P(172, 0)), Line(P(30, 0), P(30, 52))).set_stroke(MUTED, 3)
        xl = label("size (m²)", size=30, color=MUTED).next_to(P(170, 0), DOWN, buff=0.2).shift(LEFT * 0.6)
        yl = label("age (years)", size=30, color=MUTED).rotate(PI / 2).next_to(P(30, 25), LEFT, buff=0.2)
        mine = Dot(P(120, 15), radius=0.11, color=ACCENT)
        self.play(FadeOut(self.house), Create(axes), FadeIn(xl), FadeIn(yl), run_time=self.part(0.12))
        self.play(ReplacementTransform(self.house[1].copy(), mine), run_time=self.part(0.1))
        rng = random.Random(3)
        pts = [(h[0], h[2]) for h in HOUSES[1:]] + \
              [(rng.gauss(60, 7), rng.gauss(45, 3)) for _ in range(12)] + \
              [(rng.gauss(140, 8), rng.gauss(12, 3)) for _ in range(12)]
        dots = VGroup(*[Dot(P(s, a), radius=0.09, color=INK) for s, a in pts])
        self.play(LaggedStart(*[FadeIn(d, scale=0.5) for d in dots], lag_ratio=0.03), run_time=self.part(0.2))
        near = sorted(dots, key=lambda d: np.linalg.norm(d.get_center() - mine.get_center()))[:3]
        r = max(np.linalg.norm(d.get_center() - mine.get_center()) for d in near) + 0.2
        ring = Circle(radius=0.05, color=ACCENT, stroke_width=4).move_to(mine)
        self.add(ring)
        self.play(ring.animate.scale(r / 0.05), run_time=self.part(0.2))
        yours = label("yours", size=34, color=ACCENT).next_to(ring, UP, buff=0.15)
        self.play(FadeIn(yours), *[d.animate.set_color(ACCENT).scale(1.5) for d in near], run_time=self.part(0.15))
