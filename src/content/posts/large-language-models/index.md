---
title: "Large Language Models"
date: 2026-12-03
order: 56
description: ""
tags: []
stage: deep-learning
draft: false
---

<!--
Write prose normally. Where you want something generated, drop in a placeholder and run /fill in Claude Code:
  [[math: softmax of z_i over K classes]]          display math ([[math inline: ...]] inside a sentence)
  [[table: model vs parameters vs accuracy]]        markdown table
  [[code python: stable softmax with numpy]]        code block
  [[plot: three gaussians with different sigma]]    figure, drawn by figures/<name>.py
  [[fig: ./photo.jpg, what the reader should see]]  existing image with a caption
Published posts (draft: false) can't contain placeholders: the build stops and names them.
-->

A large language model (LLM) is a transformer trained on a huge amount of text to predict the next token. Given "the cat eats", it gives a probability to every token that could come next. Picking one of them, adding it to the text and repeating writes new text one token at a time. Everything such a model can do comes from this one task, done at a very large scale.

## Predicting the next token

The [embeddings note](/posts/embeddings/) already trained a network on this task, predicting the next word from the current word alone. A language model predicts it from all the words before, using the transformer from the [previous note](/posts/attention-and-transformers/).

A language model gives a probability to any piece of text. It does this one token at a time. For now, a token is a word. By the [product rule](/posts/probability/), the probability that two things both happen is the probability of the first times the [conditional probability](/posts/probability/) of the second given the first. Applied again and again, it splits the probability of a text of $n$ tokens into a product of next-token probabilities:

$$
\begin{aligned}
P(x_1, x_2, \dots, x_n) &= P(x_1) \, P(x_2 \mid x_1) \, P(x_3 \mid x_1, x_2) \cdots P(x_n \mid x_1, \dots, x_{n-1}) \\
&= \prod_{t=1}^{n} P(x_t \mid x_{<t})
\end{aligned}
$$

Here $x_{<t}$ stands for all tokens before position $t$. This step is exact, with no assumption about the language. So a model that can predict the next token from the ones before it can give a probability to a whole text, and nothing more is needed.

Take "the cat eats fish ." from the small made-up language of the [embeddings note](/posts/embeddings/). Say a model gives $P(\text{the}) = 0.5$ for the first word, $P(\text{cat} \mid \text{the}) = 0.2$, $P(\text{eats} \mid \text{the cat}) = 0.25$, $P(\text{fish} \mid \text{the cat eats}) = 0.38$ and $P(. \mid \text{the cat eats fish}) = 0.6$. The probabilities are made up for the example. The sentence then has probability $0.5 \cdot 0.2 \cdot 0.25 \cdot 0.38 \cdot 0.6 = 0.0057$.

Training uses [maximum likelihood](/posts/maximum-likelihood-estimation/). The best model is the one that makes the training text most probable. Taking the logarithm turns the product into a sum, and flipping the sign gives a loss to minimize, the average surprise of each next token:

$$
L = -\frac{1}{n} \sum_{t=1}^{n} \ln P(x_t \mid x_{<t})
$$

This is the [cross-entropy](/posts/entropy/) between the text and the model's predictions, the same loss as in classification with a [softmax](/posts/linear-models/). Each position is a classification problem whose classes are all the tokens in the vocabulary, and the correct class is the token that actually comes next. Simply put, a language model is a classifier that answers "which token comes next?" at every position of every text it reads.

## Tokens

Words make a poor choice of token in practice. A language has hundreds of thousands of words, plus names, numbers, typos and new words every day. Any word missing from the vocabulary can't be read or written at all. Single characters fix that, since a few hundred of them cover almost every text, but then a sentence becomes a very long sequence, and each token carries little meaning on its own.

Subword tokens sit in between. Common words get a token of their own, and rare words are built from a few pieces. The usual way to find the pieces is byte-pair encoding (BPE). It starts with single characters and then repeats one step. Count every pair of neighbouring tokens in the training text, and merge the most frequent pair into a new token. Each merge adds one token to the vocabulary and makes the text shorter.

Here is BPE run for real on a tiny corpus of 12 sentences in the toy language, extended with a few plural forms like "cats", "birds" and "chase" that aren't among its 19 tokens, such as "the cat chases the mouse", "the cats chase the birds" and "the dog eats meat". Each word starts with a marker `_` for the space in front of it, so the start of a word stays different from the middle. The table shows the first 14 merges.

| step | merged pair | new token | times in the text |
| ---: | :--- | :--- | ---: |
| 1 | `h` + `e` | `he` | 19 |
| 2 | `_` + `t` | `_t` | 18 |
| 3 | `_t` + `he` | `_the` | 18 |
| 4 | `a` + `t` | `at` | 15 |
| 5 | `_` + `c` | `_c` | 11 |
| 6 | `s` + `e` | `se` | 10 |
| 7 | `e` + `at` | `eat` | 8 |
| 8 | `_c` + `at` | `_cat` | 7 |
| 9 | `_` + `eat` | `_eat` | 6 |
| 10 | `_` + `m` | `_m` | 5 |
| 11 | `_` + `b` | `_b` | 4 |
| 12 | `_b` + `i` | `_bi` | 4 |
| 13 | `_bi` + `r` | `_bir` | 4 |
| 14 | `_bir` + `d` | `_bird` | 4 |

After 14 merges, the corpus is 124 tokens long instead of 257 symbols. The most frequent word, "the", became one token within three steps, and "cat", "eat" and "bird" followed.

The pieces are found by counting alone, and some of them make sense. "cats" becomes `_cat` `s`, "birds" becomes `_bird` `s` and "eats" becomes `_eat` `s`, so the plural and the verb ending get split off without anyone saying what an ending is. Others don't make sense. "meat" becomes `_m` `eat`, because "eat" is frequent and "meat" contains it. BPE knows nothing about meaning, only about which letters often stand side by side.

A new text is tokenized by applying the same merges in the same order. A word that never appeared in the corpus, like "likes", simply stays in smaller pieces, here single letters, `_` `l` `i` `k` `e` `s`. Nothing is ever unknown, because every word can be spelled with the alphabet.

Real tokenizers do the same on a large amount of text, with tens of thousands of merges. They usually start from bytes instead of letters, so every possible text, in any language, can be written with them. The vocabulary ends up with roughly 50,000 to 200,000 tokens. In English, a common word is usually one token, and on average a token is about three quarters of a word.

## Pretraining

The first stage of training, on huge amounts of raw text, is called pretraining. The model is a stack of [transformer blocks](/posts/attention-and-transformers/#the-transformer-block) with the [causal mask](/posts/attention-and-transformers/#the-causal-mask), so each position can only look at itself and the positions before it. The first transformer, from 2017, was built for translation and had two parts, an encoder that read the source sentence and a decoder that wrote the translation one token at a time. A language model only needs the writing part, so this design is called decoder-only.

The tokens go in as [embeddings](/posts/embeddings/), one vector per token plus its [position vector](/posts/attention-and-transformers/#positional-encoding). After the last block, each position's vector is multiplied by a matrix that gives one score per token in the vocabulary, and a softmax turns the scores into the next-token probabilities.

As the [previous note](/posts/attention-and-transformers/#the-causal-mask) showed, the mask lets one pass through a sentence of $n$ tokens give $n$ predictions at once, each made without seeing its answer, and all of them count towards the loss.

![A row of four input tokens at the bottom, the, cat, eats and fish, in blue boxes. Each sends an arrow up into a wide box labelled transformer blocks, causal mask. Inside the box, thin lines connect each input position to its own output position and to all later ones, never to earlier ones. Above the box, four target tokens in orange boxes, cat, eats, fish and a full stop, the input shifted by one. Above each target, the probability the model gives it, 0.20, 0.25, 0.38 and 0.60](./figures/next-token-training.svg "One sentence gives one prediction per position. The targets are the inputs shifted by one place, and the causal mask makes sure no position sees its own target.")

The first word has nothing before it, so here it is simply given. With the made-up probabilities from before, the four losses are $-\ln 0.20 = 1.61$, $-\ln 0.25 = 1.39$, $-\ln 0.38 = 0.97$ and $-\ln 0.60 = 0.51$, so the loss for this sentence is their average, 1.12. Training computes this for every position of a mini-batch of texts, and [backpropagation](/posts/backpropagation/) and a gradient step, usually with [Adam](/posts/momentum-and-adam/), update all the weights.

The training text is a large share of the public text on the internet plus books, articles and program code, adding up to trillions of tokens. Reading that much is only practical because a transformer computes all positions of a text in parallel, where an [RNN](/posts/recurrent-neural-networks/) would read them one after another. No one labels anything, since the next token is the label, and every text provides its own.

The loss is often reported as perplexity, $e^{L}$, the exponential of the average loss. It turns the loss back into a number of choices. A model that spreads its probability evenly over $k$ tokens has loss $\ln k$ and perplexity $k$. The 19-word language of the embeddings note gives a model that guesses all words equally a perplexity of 19. The example sentence has perplexity $e^{1.12} = 3.06$.

Simply put, a perplexity of 3 means the model is, on average, as unsure as if it were choosing among 3 equally likely tokens. Lower is better, and 1 would mean every next token is predicted with certainty. Perplexities can only be compared between models that use the same tokenizer, since longer tokens make each prediction harder but the text shorter.

## Bigger is better, smoothly

The striking thing about language models is how reliably they improve with size. Studies from 2020 on measured the test loss of many models, from small to very large, and found that it falls smoothly as the number of parameters, the amount of training text and the computation grow. Plotted with both axes on a logarithmic scale, the loss lies close to a straight line over many powers of ten, which is called a power law. The figure shows the shape, with made-up numbers.

![A log-log plot of test loss against training compute. Seven blue points, one per model, go from small models at the top left to large models at the bottom right, and all lie close to one straight orange line falling from left to right](./figures/scaling-illustration.svg "An illustration with made-up numbers. Each point is one model, and on logarithmic axes the losses lie close to a straight line, so the loss of a larger model can be read off the line before it is trained.")

This made progress predictable. A lab could train a series of small models, fit the line, and estimate the loss of a model a hundred times larger before training it. A later study found that, for a fixed amount of computation, the parameters and the training text should grow together.

The result has limits. The line describes the loss, not directly what a model can do, and it is a fit that may bend outside the measured range. Text of good quality is also finite, and the largest models already use a good part of it.

Each step up costs a lot. Because the line is straight on logarithmic axes, every fixed drop in loss needs many times more computation than the one before. Large models today have billions to hundreds of billions of parameters, and training one takes thousands of graphics cards for weeks or months.

## Generating text

A trained model writes by predicting, picking a token, appending it and predicting again. Start with "the cat eats", get the probabilities for the next token, pick one, say "fish", and feed "the cat eats fish" back in to get the probabilities after that. This loop goes on until the model produces an end token or reaches a length limit. The text the model starts from is called the prompt.

The simplest way to pick is greedy decoding, always taking the most likely token. It is predictable, but it tends to give dull text that gets stuck repeating a phrase, since a likely phrase makes itself likely again.

The other way is to [sample](/posts/random-variables-and-distributions/) the next token from the distribution, like drawing a new example from any [generative model](/posts/autoencoders/). After "the cat eats", "fish" then comes out 38 % of the time and "meat" 21 % of the time, so each run can give a different text.

Plain sampling has the opposite problem. Most of the probability sits on a few sensible tokens, but thousands of unlikely tokens each have a tiny probability, and together they have a real chance of being picked. One odd token can send the rest of the text in a strange direction. Three common settings reshape the distribution before sampling.

Temperature divides every score by a number $T$ before the softmax:

$$
p_i = \frac{e^{z_i / T}}{\sum_j e^{z_j / T}}
$$

With $T = 1$, nothing changes. A $T$ below 1 stretches the differences between the scores, so the likely tokens get even more likely, and as $T$ goes towards 0, sampling turns into greedy decoding. A $T$ above 1 shrinks the differences, so the distribution gets flatter and the text more varied and more error-prone.

Top-k sampling keeps only the $k$ most likely tokens, sets the others to 0 and renormalizes, so the kept probabilities add up to 1 again. Top-p sampling, also called nucleus sampling, keeps the smallest set of most likely tokens whose probabilities add up to at least $p$, and renormalizes those. The animation shows all three on a made-up distribution over 10 tokens after "the cat eats", with scores chosen by hand.

<figure>
<div class="linear-maps single"><llm-sampling-plot label="A bar chart of next-token probabilities after the cat eats, for 10 tokens: fish, meat, cheese, the, seeds, mouse, a, milk, bird and a full stop. At temperature 1, fish has 0.38, meat 0.21, cheese 0.13, the 0.08, seeds 0.07, mouse 0.05, a 0.03, milk 0.03, bird 0.02 and the full stop 0.01. The temperature first falls to 0.5, where fish rises to 0.65 and meat to 0.20 while the rest shrink towards 0, then rises to 2, where the bars flatten, fish 0.22 and the full stop 0.03, then returns to 1. Next, top-k with k equal to 3 highlights fish, meat and cheese, greys out and zeroes the other 7, and renormalizes the three to 0.53, 0.29 and 0.18. Last, top-p with p equal to 0.9 adds tokens from the most likely down with a running total, 0.38, 0.58, 0.71, 0.79, 0.86 and 0.91, stops after 6 tokens, zeroes the other 4 and renormalizes the 6, fish to 0.41."></llm-sampling-plot></div>
<figcaption>Temperature sharpens or flattens the whole distribution. Top-k and top-p cut off the unlikely tail and share its probability among the tokens that are left.</figcaption>
</figure>

Lowering the temperature to 0.5 lifts "fish" from 0.38 to 0.65, while raising it to 2 lets even the full stop come out now and then. With $k = 3$, only "fish", "meat" and "cheese" can be picked.

Top-p adapts to the shape of the distribution, and top-k doesn't. With $p = 0.9$, the distribution at $T = 1$ keeps 6 tokens, but the sharper one at $T = 0.5$ reaches 0.9 after only 3. When the model is sure, few tokens remain, and when many continuations are reasonable, many remain. In practice, temperature is often combined with top-p or top-k, and the best settings depend on whether the text should be exact or varied.

## Transfer learning

A pretrained model is useful far beyond predicting text. To predict the next token well across trillions of tokens, the model has to pick up spelling, grammar, which words mean similar things, facts that appear often, and some of the reasoning that links one sentence to the next. All of that is stored in its weights, and it can be reused for other tasks. Reusing a model trained on one task for another is [transfer learning](/posts/embeddings/), the same idea the embeddings note showed with a CNN's last hidden layer.

The usual way is fine-tuning. Start from the pretrained weights instead of random ones, and continue training on a small labelled dataset for the new task, usually with a small [learning rate](/posts/training-neural-networks/) so the existing knowledge isn't overwritten.

Say the task is to tell whether a sentence is about food. A new output layer reads the vector at the last position, the only one that has seen the whole sentence through the causal mask, and gives two probabilities, and a few hundred labelled sentences can be enough, where a model trained from scratch would need far more.

The same idea was common with [CNNs](/posts/convolutional-neural-networks/) years before language models.

## A base model continues text

A model straight out of pretraining is called a base model. It continues text the way its training data would. Given the start of a story, it writes more story, and given a list, it adds items. Given a question, it may answer it, but it may just as well write three more questions, because in its training text a question is often followed by more questions. A base model is a text continuer, not an assistant that follows instructions. Further training on examples of instructions and answers, and with [reinforcement learning](/posts/reinforcement-learning/), turns it into one.

## Limits

The model can only see a fixed number of tokens at once, called the context window. It is set before training, since the positions and the attention cost depend on it, and attention's cost grows with the square of the length, as the [attention note](/posts/attention-and-transformers/) showed. Anything outside the window doesn't exist for the model. Context windows have grown from about a thousand tokens in early models to hundreds of thousands or more, but they remain a hard limit.

The model also makes up facts. It is trained to produce probable text, not true text. When the training data contained a fact many times, the probable continuation is usually the true one. When it didn't, the model still produces a fluent continuation, such as a plausible date, a plausible name or a plausible reference, with the same confident tone.

Asked for the source of a quote, for example, it may name a book and a page that don't exist.

Finally, the knowledge is frozen at training time. The model knows only what was in its training text, up to the date the text was collected. Events after that date are unknown to it, and it has no way of noticing that its information is out of date.

And the model only predicts text. It never acts, and nothing in pretraining tells it whether an answer was useful, only which token came next. Learning from the outcome of actions is the subject of the [reinforcement learning note](/posts/reinforcement-learning/), where the next stage starts.

## Summary

A large language model is a decoder-only transformer, with a causal mask, trained to predict the next token. By the product rule, next-token probabilities multiply into the probability of a whole text, so training by maximum likelihood is minimizing the cross-entropy on every next token, and perplexity, $e^{L}$, reports the loss as an effective number of choices. Tokens are subwords found by byte-pair encoding, which merges the most frequent pairs. On the toy corpus, it found `_the`, `_cat`, `_eat` and `_bird` and split "cats" into `_cat` `s`. The loss falls smoothly with more parameters, data and computation. Text is generated one token at a time, by sampling from the predicted distribution, reshaped by temperature, top-k or top-p, and a pretrained model can be fine-tuned for new tasks with little data. A base model continues text rather than following instructions, it sees only its context window, it can produce fluent falsehoods, and its knowledge stops at its training data.
