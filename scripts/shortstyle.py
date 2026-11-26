"""Shared Manim style for Shorts, matching the site's dark chalkboard palette.

A Short's scene lives in src/content/posts/<slug>/shorts/<nn-idea>/scene.py and is rendered by
`npm run shorts`, which puts this folder on PYTHONPATH:

    from shortstyle import *

    class Short(BeatScene):
        def beat_hook(self):            # one method per storyboard beat id (dashes become underscores)
            arrow = Arrow(ORIGIN, UP * 2, color=ACCENT)
            self.play(GrowArrow(arrow), run_time=self.part(0.4))   # 40% of this beat's slot
        ...

Every beat gets exactly its narration's slot: BeatScene waits out whatever time the beat's
animations leave, and warns if they run long. Captions are burned in later, in the lower third,
so keep visuals above y = CAPTION_TOP (-2.6).
"""

import inspect
import json
from pathlib import Path

import yaml
from manim import *  # noqa: F401,F403
from manim import DOWN, ORIGIN, UP, FadeIn, FadeOut, Line, MathTex, Scene, Text, VGroup, config

# Vertical 9:16 frame, 9 units wide. Turns the quality flag's landscape size upright (-qh -> 1080x1920).
_short_side = min(config.pixel_width, config.pixel_height)
config.pixel_width = _short_side
config.pixel_height = round(_short_side * 16 / 9 / 2) * 2  # even, for yuv420p
config.frame_width = 9
config.frame_height = 16

BG = "#1d2723"
INK = "#e7ebe4"
MUTED = "#a3ada6"
GRID = "#26322d"
ACCENT = "#f2d06b"  # marker yellow
RED = "#f08a98"
BLUE = "#7fb0e0"
GREEN = "#8fc18e"
COLORS = [ACCENT, BLUE, RED, GREEN]
FONT = "DejaVu Sans"

config.background_color = BG

SAFE_TOP = 6.6  # below the series tag
CAPTION_TOP = -2.6  # captions live below this line


def label(text, size=40, color=INK, **kw):
    return Text(text, font=FONT, font_size=size, color=color, **kw)


def tex(*parts, color=INK, **kw):
    return MathTex(*parts, color=color, **kw)


def board_grid(width=9, height=9, step=1, center=ORIGIN):
    """Faint square grid, like the site's background, for a coordinate plane without axes clutter."""
    lines = VGroup()
    for x in range(-int(width / 2), int(width / 2) + 1, step):
        lines.add(Line([x, -height / 2, 0], [x, height / 2, 0]))
    for y in range(-int(height / 2), int(height / 2) + 1, step):
        lines.add(Line([-width / 2, y, 0], [width / 2, y, 0]))
    return lines.set_stroke(GRID, 2).move_to(center)


class BeatScene(Scene):
    """Plays storyboard beats in order, each stretched to its narration's slot, then the outro."""

    def setup(self):
        self.dir = Path(inspect.getfile(type(self))).parent
        self.board = yaml.safe_load((self.dir / "storyboard.yaml").read_text())
        self.timings = json.loads((self.dir / "out" / "timings.json").read_text())
        self.slot = 0.0

    def part(self, fraction):
        """A share of the current beat's slot, for run_time=..."""
        return max(1 / 30, self.slot * fraction)

    def series_tag(self):
        s = self.board.get("series", {})
        text = f"All About AI · {s.get('stage', '')} #{s.get('episode', '')}".strip(" ·#")
        return label(text, size=30, color=MUTED).to_edge(UP, buff=0.9)

    def outro(self):
        title = label("Full article on the blog", size=44)
        post = label(self.board.get("post_title", ""), size=56, color=ACCENT).next_to(title, DOWN, buff=0.4)
        return VGroup(title, post).move_to(UP * 1.5)

    def construct(self):
        tag = self.series_tag()
        self.add(tag)
        for beat in self.timings["beats"]:
            method = getattr(self, "beat_" + beat["id"].replace("-", "_"), None)
            if method is None:
                raise AttributeError(f"scene.py has no beat_{beat['id'].replace('-', '_')}() for beat '{beat['id']}'")
            self.slot = beat["slot"]
            start = self.renderer.time
            method()
            left = beat["slot"] - (self.renderer.time - start)
            if left > 1e-3:
                self.wait(left)
            elif left < -1 / 30:
                print(f"WARNING: beat '{beat['id']}' runs {-left:.2f}s over its {beat['slot']:.2f}s slot; "
                      "audio and picture drift from here on")
        rest = [m for m in self.mobjects if m is not tag]
        if rest:
            self.play(*[FadeOut(m) for m in rest], run_time=0.4)
        self.play(FadeIn(self.outro(), shift=UP * 0.3), run_time=0.6)
        self.wait(max(0.0, self.timings["outro"] - 1.0))
