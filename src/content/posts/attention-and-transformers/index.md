---
title: "Attention and Transformers"
date: 2026-12-03
order: 55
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

Attention is a way for each position in a sequence to look directly at every other position and take a weighted average of what it finds there. The weights are computed from the data itself, so each word decides for itself which other words matter to it. A transformer is a neural network built from attention layers and small MLPs, stacked many times, and it has become the standard network for text and many other kinds of sequences.

## Why not an RNN

The [previous note](/posts/embeddings/) ended with one vector per word. "fish" gets the same vector in "the cat eats fish" and in "the fish sees the cat", because the lookup never sees the other words. To tell the two apart, a word's vector has to take in the rest of the sentence.

An [RNN](/posts/recurrent-neural-networks/) already does this, reading a sequence one item at a time and carrying what it has read in a hidden state, but its "Limits" section named two problems. Step $t$ has to wait for step $t - 1$, so the steps can't run in parallel, and everything about the past has to squeeze into one fixed-size vector, however long the sequence is.

Attention removes both. Instead of passing information along a chain, every word gets direct access to every other word. A word at position 50 can use the word at position 2 as easily as the one at position 49, and nothing has to survive 48 steps of a hidden state on the way. All positions are computed at the same time, since none of them waits for another.

Attention was first added to RNNs in 2014, for translation. In 2017, a paper showed that attention alone, without any recurrence, translates better and trains much faster, and the architecture it introduced is the transformer.

## A toy sentence

The examples use the small made-up language of the [embeddings note](/posts/embeddings/), with sentences like "the cat eats fish" and "the fish sees the cat". The word "fish" is deliberately both an animal and a food, and a model has to work out from the sentence which one is meant.

Each word starts as its embedding vector. Learned embeddings have dozens or hundreds of dimensions with no readable meaning, but here the vectors are made by hand, with 5 dimensions that each mean something, so every step of the arithmetic can be followed:

| word | noun | verb | animal | food | function word |
| --- | ---: | ---: | ---: | ---: | ---: |
| the | 0 | 0 | 0 | 0 | 1 |
| cat | 1 | 0 | 1 | 0 | 0 |
| fish | 1 | 0 | 1 | 1 | 0 |
| eats | 0 | 1 | 0 | 1 | 0 |
| sees | 0 | 1 | 1 | 0 | 0 |

"fish" has both the animal and the food entry, since one vector per word can't choose between them. The verbs carry a hint of what they go with, the way words used in the same contexts get similar vectors: "eats" sits near foods and "sees" near animals.

## Queries, keys and values

Attention gives every word three new vectors, each computed from its embedding $\mathbf{x}$ with its own weight matrix:

- the **query** $\mathbf{q} = W_Q \mathbf{x}$, which describes what the word is looking for,
- the **key** $\mathbf{k} = W_K \mathbf{x}$, which describes what the word offers to others who look at it,
- the **value** $\mathbf{v} = W_V \mathbf{x}$, which is the information the word hands over when someone does look at it.

Simply put, a word compares its query with every key to decide where to look, and then collects the values of the words it looks at. The three matrices are learned like any other weights, and one such set of three is called an attention head. Here they are chosen by hand, each with 2 rows, so the queries, keys and values have $d = 2$ dimensions:

$$
\begin{aligned}
W_Q &= \begin{bmatrix} 2 & 0 & 0 & 0 & 0 \\ 0 & 2 & 0 & 0 & 0 \end{bmatrix} \\[4pt]
W_K &= \begin{bmatrix} 0 & 2 & 0 & 0 & 0 \\ 2 & 0 & 0 & 0 & 0 \end{bmatrix} \\[4pt]
W_V &= \begin{bmatrix} 0 & 0 & 1 & 0 & 0 \\ 0 & 0 & 0 & 1 & 0 \end{bmatrix}
\end{aligned}
$$

Each matrix picks out a few entries of the embedding. The query is (2 × noun, 2 × verb), and the key is the same two entries the other way round, (2 × verb, 2 × noun). A noun's query therefore matches a verb's key, and a verb's query matches a noun's key, so in this made-up head, nouns look for their verb and verbs look for their nouns.

Each of the three matrices is a [linear transformation](/posts/linear-transformations/). It maps the 5-number embedding to a new 2-number vector, keeping some directions and dropping others. Attention needs nothing new beyond that, just three linear maps, dot products and a softmax.

The value is (animal, food), the part of the meaning that gets passed on to whoever looks.

For the sentence "the cat eats fish", multiplying each embedding by the three matrices gives:

| word | query $\mathbf{q}$ | key $\mathbf{k}$ | value $\mathbf{v}$ |
| --- | ---: | ---: | ---: |
| the | (0, 0) | (0, 0) | (0, 0) |
| cat | (2, 0) | (0, 2) | (1, 0) |
| eats | (0, 2) | (2, 0) | (0, 1) |
| fish | (2, 0) | (0, 2) | (1, 1) |

## Scores, weights and the output

Take "fish" as the word doing the looking. Its query is compared with the key of every word in the sentence, itself included, by the [dot product](/posts/the-dot-product/). A large dot product means the key points the same way as the query, so that word is a good match:

$$
s_j = \frac{\mathbf{q}_{\text{fish}} \cdot \mathbf{k}_j}{\sqrt{d}}
$$

The dot products of $(2, 0)$ with the four keys are 0, 0, 4 and 0, and only "eats" matches. Dividing by $\sqrt{d} = \sqrt{2} \approx 1.41$ gives the scores 0, 0, 2.83 and 0. The reason for this division gets its own section below.

The [softmax](/posts/linear-models/) turns the scores into weights that are positive and add up to 1:

$$
a_j = \frac{e^{s_j}}{\sum_k e^{s_k}}
$$

Here $e^0 = 1$ and $e^{2.83} = 16.9$, which add up to 19.9. So "fish" gives "eats" a weight of $16.9 / 19.9 = 0.85$, and each of the other three words $1 / 19.9 = 0.05$.

The output for "fish" is the weighted average of all the values:

$$
\begin{aligned}
\mathbf{o}_{\text{fish}} = \sum_j a_j \mathbf{v}_j &= 0.05 \cdot (0, 0) + 0.05 \cdot (1, 0) + 0.85 \cdot (0, 1) + 0.05 \cdot (1, 1) \\
&= (0.10, 0.90)
\end{aligned}
$$

The value of "fish" alone was (1, 1), animal and food equally. After attention, its output is almost all food, because it took most of its information from "eats". This is the whole mechanism. Scores from dot products, weights from a softmax, and an output that is a weighted average of values.

Every word does the same at the same time, and the computation fits in one line. Stack the queries of all $n$ words as the rows of a matrix $Q$, the keys as the rows of $K$ and the values as the rows of $V$. Then $QK^\top$ is the $n \times n$ table of all dot products, the softmax is applied to each row, and multiplying by $V$ takes the weighted averages:

$$
\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d}}\right) V
$$

The animation puts all of these steps into one picture. The words run down the side as queries and along the top as keys, the grid is the table $QK^\top / \sqrt{d}$, and each row becomes one word's weights and then its output.

<figure>
<div class="linear-maps single"><attention-grid-plot label="A grid for the sentence the cat eats fish. The four words run down the left side and along the top, each with its embedding drawn as five small squares for noun, verb, animal, food and function word. First the query matrix turns each row word's embedding into a query: the (0, 0), cat (2, 0), eats (0, 2), fish (2, 0). Then the key matrix turns each column word's embedding into a key: the (0, 0), cat (0, 2), eats (2, 0), fish (0, 2). Each grid cell then gets its score, the row's query dotted with the column's key and divided by the square root of 2, for example fish with eats gives 4 divided by 1.41, which is 2.83. A softmax along each row turns the scores into weights and the cells are shaded by weight: the row the gets 0.25 everywhere, cat and fish give eats 0.85 and the others 0.05, eats gives cat and fish 0.47 each. The value matrix then gives each word a value under the grid: the (0, 0), cat (1, 0), eats (0, 1), fish (1, 1). Finally each row's output appears on the right, the weighted average of the values: fish gets (0.10, 0.90)."></attention-grid-plot></div>
<figcaption>Self-attention on one sentence. Three linear maps give each word a query, a key and a value. Each cell scores a query against a key, a softmax turns each row into weights, and each word's output is the weighted average of the values.</figcaption>
</figure>

Since each word attends to the words of its own sentence, this is called self-attention.

## Why divide by √d

The scaling keeps the softmax from saturating. In a real model, $d$ is often 64 or more, and a dot product adds up $d$ products. If the entries of the queries and keys are independent with mean 0 and variance 1, each product has variance 1, and the [variances add up](/posts/sampling-and-the-law-of-large-numbers/), so the dot product has variance $d$ and a standard deviation of $\sqrt{d}$. With $d = 64$, scores of $\pm 8$ and more are normal.

The softmax of such large scores is nearly all-or-nothing. With scores 8 and 0, the weights are 0.9997 and 0.0003. One word takes almost all the weight, and small changes to the scores barely change the weights, so the gradient that flows back through the softmax is close to zero, and the query and key matrices learn slowly. Dividing by $\sqrt{d}$ brings the scores back to a standard deviation of about 1, where the softmax still responds to changes.

## Self-attention on two sentences

The animation runs the hand-made head on "the cat eats fish" and then on "the fish sees the cat". One word at a time is the query, the arcs show how much weight it gives each word, and the table on the right fills in row by row. The readout above gives the query's output, its weighted average of the values.

<figure>
<div class="linear-maps single"><attention-weights-plot sentences="the cat eats fish|the fish sees the cat" label="The words of a sentence in a row, with one word at a time highlighted as the query. Arcs go from the query to every word, thicker for larger attention weights, and the weights are written under the words. A table on the right, one row per query word, fills in as the query moves along. In the cat eats fish, the gives every word 0.25, cat and fish each give eats 0.85 and the other words 0.05, and eats gives cat and fish 0.47 each. The output of fish is animal 0.10, food 0.90. Then, in the fish sees the cat, the words the give every word 0.20, fish and cat each give sees 0.81, and sees gives fish and cat 0.46 each. The output of fish is now animal 0.90, food 0.05."></attention-weights-plot></div>
<figcaption>Nouns look at their verb and verbs look at their nouns. "fish" has the same embedding in both sentences, but its output depends on which verb it finds.</figcaption>
</figure>

In both sentences, "the" gives every word the same weight. Its query is (0, 0), so all its scores are 0, and a softmax of equal scores is uniform. The verb splits its attention between the two nouns, 0.47 each in the first sentence, and the nouns give most of their weight to the verb.

In the second sentence, "fish" finds "sees" instead of "eats", and the value of "sees" is (1, 0), animal. Its output becomes (0.90, 0.05). The same word with the same embedding comes out of attention as a food in one sentence and an animal in the other.

![Arrows from the origin in a plane with axes animal and food. A dashed grey arrow to (1, 1) is the value of fish on its own. A blue arrow to (0.10, 0.90), almost straight up the food axis, is fish's output in the cat eats fish. An orange arrow to (0.90, 0.05), almost along the animal axis, is fish's output in the fish sees the cat](./figures/fish-context.svg "The value of fish on its own is half animal, half food. After attention, the context pulls it towards food in one sentence and towards animal in the other.")

This answers the problem from the start of the note, where a word had one vector whatever its context. The outputs of attention are contextual embeddings, vectors for a word in this particular sentence. A transformer computes them layer after layer, and each layer can refine them further using what the others found.

The head is far from perfect, though. In "the cat eats fish", "cat" also gives 0.85 of its weight to "eats", so its output is (0.10, 0.90) too, as if the cat were food. The head only knows which verb is nearby, not whether a word comes before or after it, a problem that returns below.

## Multi-head attention

One head computes one pattern of weights, but a word usually needs several kinds of information at once. A verb wants to know who does the action and what it is done to, and those are different words. Multi-head attention runs several heads side by side, each with its own $W_Q$, $W_K$ and $W_V$, so each can learn its own pattern.

In the made-up example below, with weights chosen by hand, two heads look at the sentence "the dog eats meat" from the word "eats". One head has learned to find the animal and the other to find the food:

| head | the | dog | eats | meat |
| --- | ---: | ---: | ---: | ---: |
| head 1, "who" | 0.05 | 0.85 | 0.05 | 0.05 |
| head 2, "what" | 0.05 | 0.05 | 0.05 | 0.85 |

Each head produces its own output vector for every word. These are put one after another into one long vector and multiplied by one more learned matrix $W_O$, which mixes the heads and brings the result back to the size of the embedding:

$$
\mathbf{o} = W_O \begin{bmatrix} \mathbf{o}^{(1)} \\ \vdots \\ \mathbf{o}^{(h)} \end{bmatrix}
$$

The heads don't make the layer much more expensive, because each one works in a smaller space. With 8 heads, each head's queries, keys and values have an eighth of the embedding's dimensions, so together they cost about as much as one head of full size. In trained models, different heads do end up with visibly different patterns, though few of them are as tidy as the two above.

## Positional encoding

Attention by itself ignores word order. The score between two words depends only on their two vectors, not on where they stand, and the weighted average is a sum, which gives the same result in any order. In "the dog chases the cat" and "the cat chases the dog", "chases" gives "dog" exactly the same weight and gets exactly the same output, even though the two sentences mean opposite things.

The fix is to add a position vector to each embedding before the first layer. The word at position $t$ enters as $\mathbf{x}_t + \mathbf{p}_t$, where $\mathbf{p}_t$ has the same size as the embedding and is different for every position. Now "dog" at position 2 and "dog" at position 5 are different vectors, and the queries and keys can tell them apart.

The position vectors can be learned, as one more lookup table with one row per position, just like the embedding matrix. The 2017 transformer used fixed waves instead. Each pair of dimensions holds a sine and a cosine of the position, and each pair has its own speed. The first dimensions change quickly from one position to the next and the last ones very slowly, a bit like the digits of a clock, so every position gets its own pattern. Both kinds work about equally well.

![A heatmap with one row per position, 0 to 49, and one column per dimension, 32 in all, coloured from orange for minus 1 to purple for plus 1. In the left columns the colour flips from row to row, and further right it changes more and more slowly, until the rightmost columns hardly change at all](./figures/position-vectors.svg "Position vectors made of sines and cosines, one row per position. The left dimensions change from one position to the next, like the seconds of a clock, the right ones barely move, like the hours, and together they give every row its own pattern.")

With positions, a head can learn rules like "look at the verb after you" or "look at the noun before you", which is what the hand-made head above was missing. It could then treat "cat" before "eats" differently from "fish" after it.

## The causal mask

Some tasks need a word to look only backwards. A model that predicts the next word must not see that word while predicting it, or the task becomes trivial copying. The causal mask enforces this. Before the softmax, every score where position $t$ would look at a later position $j > t$ is set to $-\infty$, and since $e^{-\infty} = 0$, those words get weight 0.

The animation runs the same head on "the cat eats fish" with the mask. The table now has zeros above the diagonal.

<figure>
<div class="linear-maps single"><attention-weights-plot sentences="the cat eats fish" mask="causal" label="The same head on the cat eats fish with a causal mask. Each word can only look at itself and the words before it, and the cells above the diagonal of the table are greyed out. The gives all its weight, 1.00, to itself. Cat splits its weight between the and cat, 0.50 each, since its verb is not visible yet. Eats gives cat 0.89 and the and itself 0.05 each. Fish, the last word, sees the whole sentence and gives eats 0.85, as without the mask."></attention-weights-plot></div>
<figcaption>With the causal mask, each word only sees the words up to itself. "cat" can't find its verb yet, while "fish", the last word, sees everything.</figcaption>
</figure>

The first word can only look at itself, so its weight is 1. "cat" can't see "eats" yet, so its two visible scores are both 0, and it splits its weight evenly between "the" and itself. "eats" now finds only one noun, "cat", and gives it 0.89. "fish" is last, sees the whole sentence, and gets the same weights as without the mask.

The mask has a useful side effect. Since no position sees its future, one pass over a sentence trains the prediction at every position at once, each from the words before it, as an RNN does by reading in order. The [large language models note](/posts/large-language-models/) trains a transformer exactly this way.

## The transformer block

A transformer is a stack of identical blocks. Each block has two parts. Multi-head self-attention lets every position collect information from the others, and an [MLP](/posts/multilayer-perceptron/) then processes each position on its own, with the same weights at every position. Typically the MLP has one hidden layer four times wider than the embedding.

Each part is wrapped in a skip connection with layer normalization, the two tools that made deep networks trainable in the [residual networks note](/posts/residual-networks/). For the vectors $\mathbf{h}_1, \dots, \mathbf{h}_n$ of one sentence, a block computes

$$
\begin{aligned}
\mathbf{h}'_t &= \mathbf{h}_t + \text{MultiHead}\big(\text{norm}(\mathbf{h}_1), \dots, \text{norm}(\mathbf{h}_n)\big)_t \\
\mathbf{h}''_t &= \mathbf{h}'_t + \text{MLP}\big(\text{norm}(\mathbf{h}'_t)\big)
\end{aligned}
$$

![A flow diagram from left to right. Embeddings plus positions go into a dashed frame labelled transformer block, repeated N times. Inside, the input splits: one path goes through a layer norm box and a multi-head self-attention box, the other, an orange skip connection, goes around both, and they meet at a plus sign. The result splits again: one path through a layer norm box and an MLP box, the other an orange skip connection around them, meeting at a second plus sign. Out of the frame come contextual vectors](./figures/transformer-block.svg "A transformer block. Attention mixes information between positions, the MLP works on each position separately, and each one adds its result to its input through a skip connection.")

Layer normalization fits here better than batch normalization, because each position of each sentence is normalized on its own, whatever the length of the sentence.

The skip connections also explain the fish example. The block doesn't replace the vector of "fish" with the attention output, it adds the output to it. "fish" keeps its own embedding, half animal and half food, and gains a push towards food or towards animal from its context, and each further block can add more.

The 2017 transformer had 6 blocks, and large models today have dozens, but the block stays the same. Attention moves information between positions, the MLP works on what each position has gathered, and the skip connections carry everything upwards.

## Parallel, but quadratic

A transformer computes all positions at once. The queries, keys and values of every word come from three matrix multiplications, the scores from one more, and the MLP works on all positions side by side. Nothing waits for a previous step, so a whole sentence, or thousands of them, fills the many parallel units of a graphics card. Even the two words furthest apart are one attention step away, where an RNN needs as many steps as there are words between them.

The price is the table of scores. A sequence of $n$ words has $n^2$ pairs, and every head in every block computes a score for each pair. With 1,000 words, that is a million scores, and doubling the length makes the attention four times as expensive.

An RNN's cost grows only in proportion to the length. The $n^2$ cost is the main limit on how long a sequence a transformer can read at once.

## Summary

Attention lets each position in a sequence take a weighted average of information from every other position. Each word gets a query, a key and a value, computed from its embedding with learned matrices. The weights come from the dot products of one word's query with all keys, divided by $\sqrt{d}$ so the softmax doesn't saturate, and the output is the weighted sum of the values, $\text{softmax}(QK^\top / \sqrt{d})\,V$. In a hand-made example, "fish" comes out as food in "the cat eats fish" and as an animal in "the fish sees the cat", so its output is a contextual embedding. Several heads run side by side to find different relations, position vectors are added because attention alone ignores order, and a causal mask stops a word from looking ahead. A transformer stacks blocks of multi-head attention and an MLP, each wrapped in a skip connection with layer normalization. It computes all positions in parallel, unlike an RNN, but its cost grows with the square of the sequence length.
