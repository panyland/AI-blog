---
name: fill
description: Expand [[math/table/code/plot/fig: ...]] placeholders in a blog post into KaTeX, Markdown tables, code blocks and generated figures. Use when the user runs /fill, or asks to fill, expand or generate the placeholders, formulas, tables, code or plots in a post.
---

# /fill

Replace the shorthand placeholders in one post with finished content. The author writes the prose; you only produce what each placeholder asks for.

## 1. Find the post

- If the user gave a slug or path, use `src/content/posts/<slug>/index.md`.
- Otherwise use the most recently modified post: `ls -t src/content/posts/*/index.md | head -1`.
- If the user selected a single placeholder (or said "just this one"), fill only that one.

Read the whole post first. Match its notation (symbols, variable names, indexing), its tone and its level.

## 2. Placeholder forms

A placeholder is `[[kind: request]]`, usually on its own line. Ignore any placeholder inside a code block, inline code or an HTML comment: those are examples.

| Placeholder | Replace with |
| --- | --- |
| `[[math: ...]]` | Display math on its own lines: `$$`, newline, the formula, newline, `$$`. Use `\begin{aligned}` for multi-line derivations, aligned on `=`. |
| `[[math inline: ...]]` | Inline math `$...$`, keeping it in the same sentence. |
| `[[table: ...]]` | A Markdown table. Right-align numeric columns (`---:`). Put units in the header, not in every cell. |
| `[[code <lang>: ...]]` | A fenced code block with that language. Short, runnable, idiomatic, with no comments that just restate the code. |
| `[[plot: ...]]` | A generated figure (see section 3). |
| `[[fig: <path>, <caption>]]` | `![<alt>](<path> "<caption>")` for an image that already exists. Write the alt text from what the image shows. |

### Content rules

- **Never** change the author's prose, headings or existing blocks, only the placeholder text itself.
- Math must be KaTeX-compatible (https://katex.org/docs/supported.html): no `\newcommand` across blocks, no `\label`, no `align` environment (use `aligned` inside `$$`).
- A display formula must fit the text column (about 680 px) so the page gets no horizontal scroll bar: break long formulas over lines with `aligned`.
- Tables and numbers must be correct. If a placeholder asks for results you can't know (for example, "my accuracy on dataset X"), leave the placeholder in place and say so in the report rather than inventing numbers. Well-known reference values (published benchmark figures, standard constants) are fine.
- If a request is ambiguous, pick the most standard reading for the post's topic and mention the choice in the report.

## 3. Plots

For `[[plot: ...]]`:

1. Choose a short kebab-case name from the request, for example `softmax-temperature`.
2. Write `src/content/posts/<slug>/figures/<name>.py`:

   ```python
   from plotstyle import plt, np, COLORS, HIGHLIGHT, save

   fig, ax = plt.subplots()
   # draw it: label axes, add a legend only when there is more than one series
   save(fig, __file__)
   ```

   - The style (fonts, colors, grid, white background) comes from `scripts/plotstyle.py`. Don't override it unless the request needs it.
   - Use `COLORS` for lines and `HIGHLIGHT` for shaded areas. Use mathtext (`r"$\sigma$"`) for symbols in labels.
   - For vectors, arrows or anything drawn in a coordinate system, import `origin_axes` from `plotstyle` and call `origin_axes(ax)` after setting limits and ticks (it replaces `set_xlabel`/`set_ylabel`). The axes then cross at the origin and arrows start there. If the figure goes below zero, pass `negative_x=True` and/or `negative_y=True` so the axes run through the middle. Use `ax.set_aspect("equal")` so arrows keep their true angles. Plain data plots (scatter, histograms, curves) keep the normal axes.
   - Fix any random seed (`np.random.default_rng(0)`), so re-rendering gives the same figure.
3. Render it with `npm run figures -- src/content/posts/<slug>/figures/<name>.py`. Fix and re-run until it prints `ok`.
4. Look at the SVG (open it with the Read tool) and check that it shows what was asked.
5. Replace the placeholder with `![<alt describing the plot>](./figures/<name>.svg "<one-sentence caption>")`.
   - The title becomes a visible caption under the figure.
   - Write the caption as a statement of what the reader should notice, not "Figure showing...".

## 4. Check

1. Run `npm run build` (run `source ~/.nvm/nvm.sh && nvm use` first if Node is older than 22). It must pass.
2. Check the rendered post for KaTeX errors. Drafts aren't in the build, so read the page from the dev server:
   - If `curl -s -o /dev/null localhost:4321` fails, start it with `npx astro dev`.
   - Then `curl -s localhost:4321/AI-blog/posts/<slug>/ | grep -o 'katex-error[^>]*title="[^"]*"'` should print nothing.
   - Fix any formula it reports.
3. Confirm no placeholders are left outside code and comments, unless you deliberately left one (see the content rules).

## 5. Report

Keep it short: one line per placeholder you filled (its kind and what you produced), then anything you left unfilled and why. Don't paste the filled content back. The author is looking at the document.
