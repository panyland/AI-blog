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

- Read `docs/voice.md` (the author's voice) and `docs/teaching.md` (how a note teaches) and follow every rule in them. The technical conventions are in `CLAUDE.md`.
- Find the post: the slug or path the author named, otherwise the post worked on earlier in this conversation, otherwise the most recently modified `src/content/posts/*/index.md`.
- Read the whole post, so new text fits what is already there and doesn't repeat it.

## 2. Write

- Do what was asked and nothing more: one paragraph means one paragraph. Edit the `.md` in place; the author watches it live in VS Code.
- A rework of a written note starts with the discussion described in `CLAUDE.md` (the author explains the topic, the core and structure are agreed), and only then the note is rewritten.
- A whole new note (after the author approved its outline in chat) is written in one go, complete: prose, maths, tables, figures and animations, made directly as described in `CLAUDE.md`.
- Keep the author's own examples, ideas and phrasing where they gave any. The order and angle are theirs to direct.
- For a revision ("too long", "split that sentence"), change only the part they mean.
- Inline math as `$...$`. When revising a part of a note, don't add a formula, table, code block or figure that wasn't asked for; mention it as a suggestion instead.
- Don't touch frontmatter unless asked.

## 3. Report

- One or two lines on what was written or changed and where.
- Then list anything the author didn't mention but that the post should probably cover (a missing idea, a likely confusion, a figure that would help), so they can decide. Skip this when there's nothing worth raising.
- If the author corrects the tone or style, add that as a short rule to `docs/voice.md`. If they correct how something is taught (order, depth, figures, examples), add it to `docs/teaching.md`.
