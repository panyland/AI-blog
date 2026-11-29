---
name: shorts
description: Plan and render narrated, Manim-animated YouTube Shorts from a blog post. Use when the user runs /shorts, or asks to make, plan, storyboard or render short videos or Shorts from a post.
---

# /shorts

Turn one post into one or more vertical Shorts (1080×1920, under 60 s): narration plus Manim animation. Each Short stands completely on its own: nothing in the video mentions the blog, the post, a series or any branding, and it works for a viewer who will never see the article. There are two phases with a review gate between them:

- `/shorts [slug]`: **plan**. Propose the split, then write a `storyboard.yaml` for each Short. Stop and let the author review.
- `/shorts render [slug[/nn]]` (or the author says "approved"): **render**. Write each `scene.py`, render, check, report.

## 1. Find the post

- If the user gave a slug or path, use `src/content/posts/<slug>/index.md`.
- Otherwise use the most recently modified post: `ls -t src/content/posts/*/index.md | head -1`.

Read the whole post. If it is mostly empty or still full of `[[...]]` placeholders, say so and stop: Shorts are cut from finished prose.

## 2. Plan

### How many Shorts

List the post's candidate ideas. A candidate is **one idea that can be shown, not just told, in 35–55 s**. Score each from 1 to 3 on:
- visual payoff (does a picture or motion make it click?),
- standalone value (does it make sense with no other context?),
- hook strength (can it open with a question or a surprise?).

Propose the ideas that score 7 or higher, usually 1 to 3 per post. A short or narrow post gives 1. Never pad. Show the author the list as a table (idea, scores, keep or drop) before writing storyboards, unless they asked you to go straight through.

### Storyboard

Write `src/content/posts/<slug>/shorts/<nn>-<idea>/storyboard.yaml`. `nn` is 01, 02… in viewing order. **YAML, never .md**: every `.md` file under `src/content/posts` is loaded as a post.

```yaml
title: "<under 70 chars, curiosity-first, no clickbait>"
voice: {provider: silent}  # until a TTS is chosen; the author records audio/<beat-id>.wav
description: >-
  <2 sentences about the idea itself; no link to or mention of the blog>
tags: [<4-6>]
beats:
  - id: hook            # kebab-case, unique
    narration: <what is said>
    visual: <what is on screen, concrete enough to animate: objects, colors, positions, motion>
    # caption: <optional, if the on-screen caption should differ from the narration>
```

Beat structure: `hook` (≤ 3 s, a question or a surprising visual), then 3–5 beats that build the idea, then `payoff` (the aha frame). There is no outro card: the video holds the payoff frame for a second and ends, so the payoff must work as the last frame.

Rules:
- **Standalone.** No mention of the blog, the post, "the article", a series or other episodes, in narration, visuals or captions. No channel or site name on screen.
- **Only claims the post makes.** Same notation, symbols and examples as the post. No new facts.
- Spoken language: short sentences, 8–20 words per beat, 90–130 words in total (≈ 2.4 words/s). Read it aloud in your head: no symbols the voice can't say ("x sub i", not "x_i").
- One idea per Short. Cut anything that needs a second idea to make sense.
- Visuals live in the upper two thirds. The bottom third holds captions.

Then stop and report: the Short(s) with their titles and a one-line summary each, the folder paths, and `/shorts render <slug>` as the next step. The author edits the YAML or asks for changes ("merge 1 and 2", "punchier hook").

## 3. Render

For each approved Short:

1. Run the voice step, `.venv/bin/python scripts/voice.py <short-folder>`, then read `out/timings.json` for each beat's `slot` in seconds. If TTS fails (no key, no network), prefix it with `VOICE_PROVIDER=silent` and pass `--silent` in the render commands below. Silence is sized from the word count, so the timings are close, and the author re-renders with the real voice later.
2. Write `scene.py` next to the storyboard:

   ```python
   from shortstyle import *

   class Short(BeatScene):
       def beat_hook(self):        # one method per beat id, dashes -> underscores
           ...
           self.play(GrowArrow(v), run_time=self.part(0.4))  # share of this beat's slot
   ```

   - Style comes from `scripts/shortstyle.py`: `BG`, `INK`, `MUTED`, `ACCENT`, `RED`, `BLUE`, `GREEN`, `label()`, `tex()`, `board_grid()`. Don't hard-code other colors.
   - Frame is 9 wide × 16 tall, origin in the center. Keep content between y = 6.6 (top margin) and y = −2.6 (captions); x within ±4.
   - Size every `run_time` with `self.part(fraction)`. Fractions in one beat should add up to at most about 0.9. BeatScene waits out the rest and warns if a beat runs over.
   - Carry objects between beats with `self.<name>` attributes. Fade out what the next beat doesn't need.
   - Follow the storyboard's `visual` for each beat. The narration is fixed; the animation serves it.
3. Render: `npm run shorts -- <slug>/<nn> --draft`. Fix errors and any `WARNING: beat ... runs over` lines, then re-run until it prints `ok`.
4. Check the frames: `ffmpeg -v error -ss <t> -i out/short-draft.mp4 -frames:v 1 /tmp/.../f<t>.png` at the middle of each beat (start + slot/2 from timings.json), and look at each with the Read tool. Check: nothing off-frame or under the captions, text is readable, and the picture matches the narration.
5. Final render: `npm run shorts -- <slug>/<nn>` → `out/short.mp4`. Verify with `ffprobe` (1080×1920, ≤ 60 s, has audio).

## 4. Report

One line per Short: path to `out/short.mp4`, its length, and anything you changed from the storyboard. Then the upload text (title, description, tags) from the storyboard, ready to paste. Remind the author they can drop their own recording at `audio/<beat-id>.wav` and re-run `npm run shorts -- <slug>/<nn>`.
