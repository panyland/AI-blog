---
name: write
description: Draft or revise the prose of a blog post from the author's spoken direction, in the author's voice. Use when the user runs /write.
disable-model-invocation: true
argument-hint: <what to write or change, dictated freely>
---

# /write

The author directs; you write the prose. Their direction is below (it is often dictated, so expect run-on speech, filler words and transcription slips; take the meaning, not the wording):

$ARGUMENTS

## 1. Before writing

- Read `docs/voice.md` and follow every rule in it. It is the author's voice.
- Find the post: the slug or path the author named, otherwise the post worked on earlier in this conversation, otherwise the most recently modified `src/content/posts/*/index.md`.
- Read the whole post, so new text fits what is already there and doesn't repeat it.

## 2. Write

- Do what was asked and nothing more: one paragraph means one paragraph. Edit the `.md` in place; the author watches it live in VS Code.
- Keep the author's own examples, ideas and phrasing where they gave any. The order and angle are theirs to direct.
- For a revision ("too long", "split that sentence"), change only the part they mean.
- Inline math as `$...$`. Where a formula, table, code block or figure belongs and wasn't asked for, don't write it out; mention it as a suggestion instead. When asked for one, use a `[[math: ...]]` / `[[plot: ...]]` etc. placeholder for `/fill`.
- Don't touch frontmatter or the template comment unless asked.

## 3. Report

- One or two lines on what was written or changed and where.
- Then list anything the author didn't mention but that the post should probably cover (a missing idea, a likely confusion, a figure that would help), so they can decide. Skip this when there's nothing worth raising.
- If the author corrects the tone or style (not the content), add that as a short rule to `docs/voice.md`.
