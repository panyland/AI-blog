# Blog

Static blog built with [Astro](https://astro.build). Posts are Markdown with KaTeX math. Deploys to GitHub Pages.

Requires Node 22+ (`nvm use` picks up `.nvmrc`).

## Writing a post

```sh
npm run dev                                  # live preview at http://localhost:4321
npm run new "Bias-variance tradeoff"         # creates src/content/posts/bias-variance-tradeoff/index.md
npm run new "Eigenvalues" -- --tags math,linear-algebra
npm run new "Momentum" -- --stage optimization  # puts the post on the learning path
```

New posts start as `draft: true`: they show up in `npm run dev` but not on the published site. Set `draft: false` to publish.

In a post:

- **Math:** `$inline$` and `$$display$$` (KaTeX syntax, [supported functions](https://katex.org/docs/supported.html))
- **Images:** drop the file into the post's folder, then `![alt text](./plot.png)`
- **Code:** fenced blocks with a language, e.g. ```` ```python ````
- **Frontmatter:** `title`, `date`, `description`, `tags`, `draft`, plus optional `stage` and `cover`
- **Learning path:** `stage` is one of `foundations`, `statistics`, `optimization`, `classical-ml`, `deep-learning`, `llms-agents` (defined in `src/consts.ts`). Posts without a stage still appear in Notes and Tags.
- **Cover:** `cover: ./image.png` replaces the generated cover drawing

## Writing with /fill

Keep three things open: the post's `index.md` in VS Code, `npm run dev` in the browser (it reloads on save), and Claude Code.

Write the prose yourself. Wherever you want a formula, table, code block or figure, type a placeholder and keep going:

```md
[[math: softmax of z_i over K classes]]
[[math inline: the gradient of L with respect to theta]]
[[table: logistic regression vs MLP vs CNN on MNIST, params and accuracy]]
[[code python: stable softmax with numpy]]
[[plot: softmax output for temperatures 0.5, 1 and 2]]
[[fig: ./whiteboard.jpg, the derivation from the lecture]]
```

Then run `/fill` in Claude Code. It replaces each placeholder in place and leaves your prose alone. Plots become a script in the post's `figures/` folder plus the SVG it draws, embedded with a caption.

- **Captions:** any standalone image with a title, `![alt](./figures/x.svg "Caption")`, renders with a caption under it.
- **Plot style:** `scripts/plotstyle.py` matches the site's colours. After changing it (or a figure script), run `npm run figures` to redraw every figure, or `npm run figures -- <slug>` for one post.
- **Safety net:** a post with `draft: false` that still contains a placeholder fails the build, naming the file and the placeholder.

## Making Shorts

Each post can become one or more vertical YouTube Shorts: AI narration, Manim animation, burned-in captions, in a series numbered along the learning path.

```sh
/shorts vectors                      # in Claude Code: proposes the split, writes shorts/<nn-idea>/storyboard.yaml
/shorts render vectors               # after you've reviewed the storyboards: writes scene.py, renders out/short.mp4
npm run shorts -- vectors/01         # re-render one Short yourself
npm run shorts -- vectors --draft    # fast low-res render of all of a post's Shorts
npm run shorts -- vectors --silent   # silence instead of TTS, to check timing for free
```

- **Files:** `src/content/posts/<slug>/shorts/<nn-idea>/` holds `storyboard.yaml` (title, beats with narration and visuals, upload text) and `scene.py` (Manim, one `beat_<id>()` method per beat). Everything generated goes to `out/` (gitignored).
- **Your own voice:** record a beat as `audio/<beat-id>.wav` and re-render. It replaces the TTS for that beat, and the animation re-times to fit.
- **Voice:** the storyboard's `voice:` block picks the TTS (`openai` by default, needs `OPENAI_API_KEY`; `OPENAI_TTS_BASE_URL` overrides `OPENAI_BASE_URL` for speech only).
- **Style:** `scripts/shortstyle.py` holds the palette, the vertical frame and `BeatScene`, which gives every beat exactly its narration's length.
- **Setup (once):** `sudo apt install libpango1.0-dev`, then `python3 -m venv .venv && .venv/bin/pip install manim pyyaml openai`. Needs `ffmpeg` and LaTeX.

## Deploying to GitHub Pages

1. In `astro.config.mjs`, set `site` (and `base: '/<repo>'` if the repo is not `<user>.github.io`). Change the site title in `src/consts.ts`.
2. Push to a GitHub repo on `main`.
3. In the repo, go to **Settings → Pages → Source** and pick **GitHub Actions**.

Every push to `main` then rebuilds and publishes the site.
