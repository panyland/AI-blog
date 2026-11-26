from shortstyle import *

# Plane sits in the upper part of the frame; captions take the bottom third.
O = UP * 2.4  # origin of the drawn plane
U = 0.8  # scene units per grid step


def pt(x, y):
    return O + RIGHT * x * U + UP * y * U


class Short(BeatScene):
    def beat_hook(self):
        self.grid = board_grid(width=9, height=8, center=O)
        self.axes = VGroup(
            Line(pt(-5.5, 0), pt(5.5, 0)), Line(pt(0, -4), pt(0, 4))
        ).set_stroke(MUTED, 3)
        self.play(FadeIn(self.grid), Create(self.axes), run_time=self.part(0.3))
        self.v = Arrow(pt(0, 0), pt(3, 2), buff=0, color=ACCENT, stroke_width=10)
        self.play(GrowArrow(self.v), run_time=self.part(0.35))

    def beat_arrow(self):
        length = DashedLine(pt(0, 0), pt(3, 2)).set_stroke(INK, 3).shift(
            normalize(rotate_vector(pt(3, 2) - O, PI / 2)) * 0.35
        )
        angle = Angle(Line(O, pt(1, 0)), Line(O, pt(3, 2)), radius=0.9, color=INK)
        self.play(Create(length), run_time=self.part(0.3))
        self.play(Create(angle), run_time=self.part(0.25))
        self.play(FadeOut(length), FadeOut(angle), run_time=self.part(0.15))

    def beat_list(self):
        right = DashedLine(pt(0, 0), pt(3, 0)).set_stroke(BLUE, 6)
        up = DashedLine(pt(3, 0), pt(3, 2)).set_stroke(RED, 6)
        self.col = Matrix([[3], [2]], element_to_mobject_config={"font_size": 64}).set_color(INK)
        self.col.get_entries()[0].set_color(BLUE)
        self.col.get_entries()[1].set_color(RED)
        self.col.move_to(pt(3, 2) + UP * 1.4 + RIGHT * 0.2)
        self.play(Create(right), run_time=self.part(0.25))
        self.play(Create(up), run_time=self.part(0.2))
        self.play(Write(self.col), run_time=self.part(0.3))
        self.steps = VGroup(right, up)

    def beat_same_thing(self):
        eq = label("arrow = list", size=48, color=ACCENT).move_to(DOWN * 1.9)
        self.play(Indicate(self.v, color=ACCENT), Indicate(self.col, color=ACCENT), run_time=self.part(0.4))
        self.play(Write(eq), run_time=self.part(0.35))
        self.eq = eq

    def beat_add(self):
        self.play(FadeOut(self.steps), FadeOut(self.eq), run_time=self.part(0.08))
        w = Arrow(pt(0, 0), pt(1, -3), buff=0, color=BLUE, stroke_width=10)
        self.play(GrowArrow(w), run_time=self.part(0.15))
        self.play(w.animate.shift(pt(3, 2) - O), run_time=self.part(0.2))
        s = Arrow(pt(0, 0), pt(4, -1), buff=0, color=GREEN, stroke_width=10)
        self.play(GrowArrow(s), run_time=self.part(0.15))
        sum_eq = tex(r"\begin{bmatrix}3\\2\end{bmatrix} + \begin{bmatrix}1\\-3\end{bmatrix} = \begin{bmatrix}4\\-1\end{bmatrix}",
                     font_size=52).move_to(DOWN * 1.9)
        self.play(FadeOut(self.col), Write(sum_eq), run_time=self.part(0.25))
        self.plane = VGroup(self.grid, self.axes, self.v, w, s)
        self.sum_eq = sum_eq

    def beat_payoff(self):
        self.play(FadeOut(self.plane), FadeOut(self.sum_eq), run_time=self.part(0.12))
        nums = ["0.21", "-1.30", "0.74", "0.05", "-0.62", r"\vdots", "1.18"]
        long = Matrix([[n] for n in nums], element_to_mobject_config={"font_size": 48}).set_color(ACCENT)
        long.move_to(O + RIGHT * 2)
        things = VGroup(*[label(t, size=48) for t in ("word", "image", "sound")]).arrange(DOWN, buff=0.9)
        things.move_to(O + LEFT * 2)
        arrows = VGroup(*[Arrow(t.get_right(), long.get_left(), buff=0.25, color=MUTED, stroke_width=4) for t in things])
        self.play(LaggedStart(*[FadeIn(t, shift=RIGHT * 0.2) for t in things], lag_ratio=0.4), run_time=self.part(0.3))
        self.play(Create(arrows), Write(long), run_time=self.part(0.35))
