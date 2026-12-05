# Teaching principles

How a note teaches. `docs/voice.md` covers how it sounds; this file covers what goes in, in which order, and how it is shown. Read both before writing or revising a note. Add a rule here each time the author corrects how something is taught.

## The goal

The reader should really understand the key idea and be able to follow every step, without the note turning into a textbook. Intuitive, concise and coherent, with good visuals. Not "explained to a five-year-old": the reader is smart and has read the earlier notes, so trust them and don't spell out every small detail in many sentences.

## Coherence within a note

- **Every new thing is explained where it first appears.** A term, a symbol, a piece of notation or a formula gets a short explanation the first time it is used, in a clause, in parentheses or right after it. Never drop a formula, symbol or concept and leave the reader to guess, and never use a term before the place that explains it.
- **In order.** The note builds step by step, and each step follows from the one before. If something needs another idea first, introduce that idea first.
- **No jumps.** When a result follows from earlier steps, show the step or name the reason in a clause. If a step really is out of scope, say so plainly ("the derivation is longer than this note") instead of asserting it as obvious.
- **Formulas are explained, not just shown.** Say what each new symbol is, then walk through the formula in words or with plain numbers. A formula that the text doesn't use afterwards probably isn't needed.
- **One idea per section, the key idea first.** Each section has one point, and the reader should be able to say what it was.
- **Keep the thread.** Sections connect: a section starts from what the previous one left open. Don't put a side topic between two sections that belong together.

## Coherence across notes

- **Tie new ideas back to earlier ones.** Show how a new mechanism is built from what the reader already knows, e.g. queries, keys and values are just linear transformations of the embeddings; batch norm is the input standardization from the training note, applied inside the network. These links are often the most valuable sentences in a note.
- **Link, don't re-explain.** When an earlier note already explains something, link it and give at most a one-line reminder. If two notes explain the same thing, one of them should link to the other.
- **The story flows from note to note.** A note can open from what the previous one left open, and a phrase linking ahead is fine where it helps (see voice.md).
- **The big picture is built into the story, never restated.** The series teaches a newcomer how modern AI systems and agents work under the hood, and every stage serves that. The stage pages tell each stage's part in that story (what it gives, what it grows out of, what it leaves open). Inside the notes, the thread is carried by the transitions: a stage's first note opens from what the previous stage left open, its last note names what is still missing, and a note opens from the limit the previous one hit where that is natural. Don't repeat the series goal or a "why this matters for agents" line in every note.
- **Classical ML is part of the story, not a detour.** Each classical method solves something linear models can't, and each shows the limit (hand-chosen features, scaling) that makes learned features, and so deep learning, necessary.
- **Keep shared examples consistent.** When notes reuse an example (the wavy-curve toy problem, the toy language with "fish"), the numbers and facts must agree across notes.

## Depth: concise, not complete

- Teach the key ideas. Leave out implementation details, history and caveats that don't help the reader understand the idea. A sentence of history or a short honest caveat is fine; a paragraph of them distracts.
- **One headline number per claim** (also in voice.md). Tables and figures hold the rest.
- When fixing a gap, prefer a clause to a new paragraph, and cut something else if the note grows.
- Typical length is 2,500 to 3,500 words. Longer needs a reason.
- Every section should earn its place. If a passage could be cut without the reader missing anything, cut it.

## Figures and animations

- **No figure budget.** Choose figures and animations by what they teach, separately for each note. Use them wherever they help the reader understand, and especially for the key mechanism of the note.
- **The key mechanism gets a visual.** A simple animation of the core mechanism is often the most valuable part of a note (e.g. the attention grid, batch vs layer norm, the skip connection). The author likes animations and 3D illustrations where they help intuition.
- **Don't repeat earlier notes' figures** or show what the text already makes obvious.
- **A figure must match the text.** It shouldn't show something the text hasn't explained yet, and the text should say what to look at. Captions say what the reader should notice.
- **Colours:** categorical colours must differ clearly in hue and lightness and be colour-blind safe: blue `#0072b2`, orange `#d55e00`, purple `#a0478f`, grey for the uninteresting majority, highlight `#f4c430`. Never green against red.

## Examples and experiments

- **Toy examples designed to show the idea clearly**, not real models or real datasets. Prefer small visual setups (a 2D dataset whose boundary can be drawn, a 5-word sentence, a 5×5 grid).
- **Don't train networks by default.** Build figures and animations from hand-chosen, constructed numbers that make the mechanism obvious. Train only when the point of the note is an empirical result (e.g. deep plain networks failing to train) and the run takes seconds.
- **Constructed numbers are illustrations.** Say so where it matters ("in this made-up example", "chosen by hand") and never present an invented number as measured. Measured numbers must come from a script in the note's `figures/` folder.
