# Teaching principles

How a note teaches. `docs/voice.md` covers how it sounds; this file covers what goes in, in which order, and how it is shown. Read both before writing or revising a note. Add a rule here each time the author corrects how something is taught.

## The goal

The note holds the reader by the hand from the first line to the last. A reader who has read the earlier notes can follow every step, without stopping to wonder what something is, why it is there or where it came from.

The model is the stage 1 notes, e.g. `the-dot-product` and `vectors`. They are easy to follow because each step is small, each formula is tried with numbers, and each new tool arrives as the fix to a problem the reader has just seen. Later topics are harder, so they need the same treatment more, not less. When unsure how a passage should read, open one of those notes and compare.

The main rule: **a detail is either taught properly or left out, never mentioned in passing.** The concepts are what matters. Each concept the note teaches gets a full, step-by-step treatment. A detail that doesn't serve one of those concepts is not in the note at all. A fact dropped in one clause, with no explanation, is the thing to avoid.

Length doesn't matter. A note is as long or as short as its topic needs. What matters is that it is well structured and that every step can be followed.

## Scope first

- **Before writing, list the few concepts the note teaches.** These are the things the reader should be able to explain afterwards. Everything in the note serves one of them. When a note is reworked, this list comes out of the discussion with the author (see `CLAUDE.md`), not from what could be explained.
- **Leave the rest out.** Implementation details, history, variants and caveats that don't help the reader understand a concept are cut, not compressed into a clause. A sentence of history or one short honest caveat is fine where it helps.
- **Filling every gap is not the goal.** A gap can be closed by adding a step or by removing the thing that raised the question. When a note grows with every revision, the scope is too wide. The first diffusion rewrite explained everything properly and got longer and worse; the second kept only what the author's own account of the topic needed.
- **Use the picture the author has.** If the author thinks of the topic in images, the examples are images, not an abstract stand-in such as points in a plane.
- **A big topic becomes a long note with clear sections, or two notes.** Don't fit a big topic into a normal-sized note by teaching each part at half depth.

## How one step is taught

A step is one new idea: a concept, a mechanism, a formula. Teach it in this order, leaving out the parts a step doesn't have:

1. **The problem or question first.** Say what is missing or what goes wrong without the idea, so the reader knows why the step is there. "The problem is that the dot product also grows with the length of the vectors."
2. **The idea in plain words.** "The fix is to divide by the lengths."
3. **The formula**, with every new symbol named.
4. **Plain numbers through the formula.** A small case worked by hand, so the reader sees the formula do something. "Check it with the example above."
5. **What it means.** What the result says, what to look at in the figure, and what it leaves open for the next step.

A mechanism that runs in several stages (a training step, a generation loop) is shown once on a concrete case, before or right after it is stated in general. A figure or an animation of one case usually does this better than a table of numbers.

## Pace

- **One new thing per paragraph.** A sentence that introduces a term doesn't also introduce a second one. A new term gets its own sentence, with its explanation.
- **Show, don't assert.** A claim the note needs is backed by a number, a worked example or a figure. First ask whether the note needs the claim at all: "many small steps of noise add up to one bigger step" was first derived for two steps in the diffusion note and then cut, because the reader never needed it.
- **In order.** Each step follows from the one before. If a step needs another idea first, that idea comes first. Never use a term before the place that explains it.
- **No jumps.** When a result follows from earlier steps, show the step. When a step is out of scope, say so plainly ("the derivation is skipped here") and say what the result means, instead of presenting it as obvious.
- **Why before how.** A design choice (why predict the noise, why shrink the image, why many small steps) is motivated before or as it is made, not afterwards.

## Maths

Enough maths that the idea can be followed and can't be misunderstood, and no more.

- **Every symbol is defined where it first appears**, including its size or range when that helps ("a small number, between 0.0001 and 0.02").
- **Every formula is worked once with numbers**, or shown in a figure with numbers on it.
- **A short derivation that gives insight is shown**, step by step, each line following from the last. A long one is skipped openly, and the note says in words what the result is and why it is believable.
- **A formula the note doesn't use afterwards is cut.** So is a symbol that appears only once.
- **One formula at a time.** Text between two formulas says how the second follows from the first.

## Structure of a note

- **The opening says what the thing is and why it is needed**, in plain words. It is a definition and a reason, not a compressed summary of the whole mechanism. The reader shouldn't meet terms in the opening that only make sense after the note.
- **Each section answers one question**, and the reader should be able to say what the answer was. The key idea of the note gets the most room.
- **Keep the thread.** A section starts from what the previous one left open. Don't put a side topic between two sections that belong together.
- **One running example through the note** where possible, so the reader doesn't have to learn a new setup in every section. Introduce it once, properly, before it is needed.
- **In a long note, tell the reader where they are.** A sentence at a turning point ("That is the whole training. What is left is how to generate with it.") is worth its place.

## Not too much

Holding the reader by the hand means small steps, not repeated ones. The reader is smart and has read the earlier notes.

- **Say each thing once.** Don't restate a point in other words, and don't summarise a section at its end.
- **Don't explain in words what the example just showed.** The numbers or the figure did the work.
- **Link, don't re-explain.** What an earlier note taught gets a link and at most a one-line reminder.
- **No padding steps.** Arithmetic the reader can do in their head isn't spelled out line by line.

## The revising test

Go through the note paragraph by paragraph and ask what the reader would wonder at that point: what is this, why is it done this way, where did that come from, what does this number mean.

- If the next sentence doesn't answer the question, there is a gap. Fill it with a step, or remove the thing that raised the question.
- If a sentence answers a question nobody would ask, cut it.
- **An addition is worked into the story, not dropped in.** When something is added to a written note, rewrite the sentences around it so it follows from what comes before and leads into what comes after. Put it where the example already shows it (after the numbers or the table it explains), not in a new paragraph that interrupts the thread. Reread the whole section afterwards.

## Coherence across notes

- **Tie new ideas back to earlier ones.** Show how a new mechanism is built from what the reader already knows, e.g. queries, keys and values are just linear transformations of the embeddings; batch norm is the input standardization from the training note, applied inside the network. These links are often the most valuable sentences in a note.
- **Link, don't re-explain.** If two notes explain the same thing, one of them should link to the other.
- **Say what a network is built from.** Don't leave "a network" abstract. Where a note brings in a network that does some job (a reward model, a policy, a denoiser, an encoder), say what it could be, using what earlier notes taught: an MLP, a convolutional network, a transformer with a new output layer. If any kind would do, say so and still give one concrete example ("it could be an MLP that takes the vector in and gives one number out"), and say what goes in and what comes out.
- **The story flows from note to note.** A note can open from what the previous one left open, and a phrase linking ahead is fine where it helps (see voice.md).
- **The big picture is built into the story, never restated.** The series teaches a newcomer how modern AI systems and agents work under the hood, and every stage serves that. The stage pages tell each stage's part in that story (what it gives, what it grows out of, what it leaves open). Inside the notes, the thread is carried by the transitions: a stage's first note opens from what the previous stage left open, its last note names what is still missing, and a note opens from the limit the previous one hit where that is natural. Don't repeat the series goal or a "why this matters for agents" line in every note.
- **Classical ML is part of the story, not a detour.** Each classical method solves something linear models can't, and each shows the limit (hand-chosen features, scaling) that makes learned features, and so deep learning, necessary.
- **Keep shared examples consistent.** When notes reuse an example (the wavy-curve toy problem, the toy language with "fish"), the numbers and facts must agree across notes.

## Figures and animations

- **No figure budget.** Choose figures and animations by what they teach, separately for each note. Use them wherever they help the reader understand, and especially for the key mechanism of the note.
- **The key mechanism gets a visual.** A simple animation of the core mechanism is often the most valuable part of a note (e.g. the attention grid, batch vs layer norm, the skip connection). The author likes animations and 3D illustrations where they help intuition.
- **Draw what the text describes.** When the text describes a system or a procedure (which model reads what, where the data comes from, who produces it, what is frozen and what is trained, what goes back as an update), a figure or an animation shows exactly that: the parts as boxes, the data moving between them, and the example's own values on the arrows. Every workflow a note explains gets such a picture. A bar chart or a table of numbers can back up a result, but it doesn't give the intuition and doesn't replace the picture of how the thing works.
- **Don't repeat earlier notes' figures** or show what the text already makes obvious.
- **One point per figure or animation.** Don't add a second row or panel that compares against something else unless the comparison is the point. A comparison the reader has to work out is confusing.
- **Slow enough to read.** When panels or labels appear in turn, the reader needs time to read each one. About ten seconds for a row of five panels, not four.
- **A figure must match the text.** It shouldn't show something the text hasn't explained yet, and the text should say what to look at. Captions say what the reader should notice.
- **Colours:** categorical colours must differ clearly in hue and lightness and be colour-blind safe: blue `#0072b2`, orange `#d55e00`, purple `#a0478f`, grey for the uninteresting majority, highlight `#f4c430`. Never green against red.

## Examples and experiments

- **Toy examples designed to show the idea clearly**, not real models or real datasets. Prefer small visual setups (a 2D dataset whose boundary can be drawn, a 5-word sentence, a 5×5 grid).
- **Don't train networks by default.** Build figures and animations from hand-chosen, constructed numbers that make the mechanism obvious. Train only when the point of the note is an empirical result (e.g. deep plain networks failing to train) and the run takes seconds. Where a formula gives what a trained network would output (e.g. the best possible noise prediction for the toy images in the diffusion note), use the formula, even if a small real network would also work. It is simpler and the pictures are cleaner.
- **Constructed numbers are illustrations.** Say so where it matters ("in this made-up example", "chosen by hand") and never present an invented number as measured. Measured numbers must come from a script in the note's `figures/` folder.
- **One headline number per reported result** (also in voice.md). Tables and figures hold the rest. This is about results, not worked examples: a worked example shows every number it needs.
