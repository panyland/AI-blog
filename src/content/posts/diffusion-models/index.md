---
title: "Diffusion Models"
date: 2026-12-03
order: 53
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

A diffusion model generates data by starting from pure noise and removing it a little at a time, with a network trained to remove noise. Training only ever shows the network noisy versions of real examples and asks it to say what noise was added. Run backwards from random noise, the same network then produces new examples, one small step at a time. Diffusion models are the standard way to generate images today.

## Why another generative model

The [previous note](/posts/autoencoders/) ended with two generative models, and both have a catch. A variational autoencoder makes blurry images, because its squared-error loss rewards averaging over what the decoder is unsure of. A GAN makes sharp images, but its two networks have to be trained against each other, and that training is unstable.

A diffusion model has neither problem. It is trained with one plain squared-error loss, like the [denoising autoencoder](/posts/autoencoders/#denoising-autoencoders), with no second network to fight and no balance between two terms. And it makes sharp images, because it never has to produce a whole image in one go. The idea was first published in 2015, but it took until 2020 to make it work well, and within two years it had replaced GANs for generating images.

## Adding noise

The first half of a diffusion model is fixed and has nothing to learn. It takes a clean example and destroys it step by step, by adding a little noise at each step. This is called the forward process.

The examples are the 16×16 blob images from the autoencoder note, with the pixel values rescaled to run from −1 (white) to 1 (black). Each step shrinks the image a little and adds a little [normal](/posts/random-variables-and-distributions/) noise:

$$
\mathbf{x}_t = \sqrt{1 - \beta_t}\, \mathbf{x}_{t-1} + \sqrt{\beta_t}\, \boldsymbol{\epsilon}_t
$$

Here $\mathbf{x}_t$ is the image after step $t$, $\mathbf{x}_0$ is the clean image, $\boldsymbol{\epsilon}_t$ is fresh noise with mean 0 and standard deviation 1 in every pixel, and $\beta_t$ is a small number that sets how much noise step $t$ adds. A common choice is 1,000 steps, with $\beta_t$ growing from 0.0001 at the first step to 0.02 at the last.

The shrinking keeps the values at the same size. Scaling a number by $c$ scales its [variance](/posts/expectation-and-variance/) by $c^2$, and the variances of independent values [add up](/posts/sampling-and-the-law-of-large-numbers/). So if the pixels of $\mathbf{x}_{t-1}$ have variance 1, the pixels of $\mathbf{x}_t$ have variance $(1 - \beta_t) + \beta_t = 1$. Without the shrinking, the noise would pile up and the values would keep growing.

Many small steps of normal noise add up to one bigger step of normal noise, so step $t$ can be reached from the clean image in one go:

$$
\mathbf{x}_t = a_t\, \mathbf{x}_0 + b_t\, \boldsymbol{\epsilon}
$$

The signal factor $a_t$ is the product of all the shrinking factors $\sqrt{1 - \beta_s}$ up to step $t$, and the noise factor is $b_t = \sqrt{1 - a_t^2}$, so that the variance stays 1. As the steps go on, $a_t$ falls from 1 towards 0 and $b_t$ rises from 0 towards 1.

![Six 16 by 16 pixel images in a row. The first is a clean black circle on white, labelled step 0, signal 1.00, noise 0.00. In the next ones, labelled steps 50, 150, 300 and 600, speckled grey noise spreads over the image and the circle fades: still clear at step 150, a faint dark patch at step 300, gone at step 600. The last, step 1000, signal 0.01, noise 1.00, is pure noise](./figures/noise-strip.svg "The forward process on one blob image. Each step shrinks the image a little and adds a little noise. By step 600 nothing of the circle is visible, and at step 1000 only noise is left.")

At step 1,000, the signal factor is 0.006. What is left is, for all practical purposes, pure standard normal noise in every pixel, the same $\mathcal{N}(0, I)$ that a VAE draws its codes from. Every image, circle or square, large or small, ends up as the same kind of noise.

## A toy dataset in two dimensions

A 16×16 image is a point in 256 dimensions, which can't be drawn. The rest of this note uses a toy dataset where every example is a point in two dimensions, like an image with only two pixels. The points lie along two arcs that curl around each other, and nothing else is allowed.

Two dimensions keep everything visible. The forward process works the same, so each point is shrunk towards the origin and mixed with noise, and after enough steps the two arcs have dissolved into one round cloud of standard normal noise. The animation further down shows this happening.

## Learning to remove noise

The second half is the network. It is trained on one simple task, which is to look at a noisy example and say what noise was added. One training step goes like this:

1. Take a clean example $\mathbf{x}_0$ from the training data.
2. Pick a step $t$ at random between 1 and 1,000, and draw the noise $\boldsymbol{\epsilon}$.
3. Make the noisy example $\mathbf{x}_t = a_t \mathbf{x}_0 + b_t \boldsymbol{\epsilon}$.
4. Give the network $\mathbf{x}_t$ and $t$, and let it predict the noise, $\hat{\boldsymbol{\epsilon}}$.
5. Take a gradient step on the squared error between the prediction and the real noise.

The loss is

$$
L = \big\| \boldsymbol{\epsilon} - \hat{\boldsymbol{\epsilon}}(\mathbf{x}_t, t) \big\|^2
$$

and it is the whole training objective. Simply put, a diffusion model is a denoising autoencoder trained at every noise level at once, with the noise level as an extra input. Predicting the noise is the same as predicting the clean example, since one follows from the other, $\mathbf{x}_0 = (\mathbf{x}_t - b_t \boldsymbol{\epsilon}) / a_t$.

What can the best possible network do? A noisy point could have come from many clean points, so no network can know the clean point for sure. The best guess under squared error is the average of all the clean points that could have produced it, each weighted by how likely it is. For two equally likely answers, 0 and 2, guessing 1 costs a squared error of 1 either way, while guessing 0 costs 0 or 4, an average of 2, so the middle wins.

For the toy data, this best guess can be computed exactly, because the data was made by hand from a known formula. All figures and animations below use that exact guess in place of a trained network. They show what a perfectly trained network would do, and nothing in this note is actually trained.

![Three panels, each with the two grey arcs of the data. Blue dots are noisy points and an arrow goes from each to an orange dot, the best guess of its clean point. Left, step 700, noise 1.00: the noisy points are spread far and wide, and every arrow ends at the same spot in the middle, between the two arcs, where there is no data. Middle, step 250, noise 0.69: the guesses spread out towards the arcs but many still land between them. Right, step 60, noise 0.20: the noisy points sit close to the arcs and each guess lands on the arc next to it](./figures/denoiser-guess.svg "The best guess of the clean point at three noise levels. With heavy noise, the guess is the average of all the data, in the empty middle. With little noise, it is the nearest point on an arc.")

The figure shows the catch. With heavy noise, a noisy point says almost nothing about where it came from, so the best guess is the average of the whole dataset, a point in the middle between the two arcs, where there is no data at all. This is the blurry average of the VAE again. With little noise, the guess lands right on the arc nearby, sharp and correct.

## Generating step by step

To generate, run the process backwards. Start from pure noise, a point drawn from $\mathcal{N}(0, I)$, which is where every example ends up at step 1,000. Then repeat for $t = 1000, 999, \dots, 1$:

1. Predict the noise $\hat{\boldsymbol{\epsilon}}$ in the current point.
2. Remove a small part of it, the part that step $t$ of the forward process added.
3. Add a little fresh noise, smaller than what was removed.

After the last step, the point is a new example. The exact amounts in steps 2 and 3 follow from the forward process, and their derivation is longer than this note, but the idea is just to undo one step at a time.

The small steps get around the blurry average. One big jump straight from pure noise to the best guess of the clean point would land every sample in the same place, the average of the data. On the toy data, 2,000 such jumps all land within 0.02 of the centre between the arcs, and not one of them on the data. Step by step, each step only has to move the point a little. The early steps, with heavy noise, move it roughly towards the middle of the data, and the later steps, with less noise, have enough information to pull it onto one arc. With 1,000 small steps, 99.7 % of the 2,000 generated points end up on the arcs.

The fresh noise in step 3 keeps the samples different from each other. Two runs that start from different noise end up in different places on the arcs, and the added noise lets each run still change its mind early on.

The animation shows both halves. First the data dissolves into noise, then fresh noise points are denoised one step at a time.

<figure>
<div class="linear-maps single"><diffusion-plot label="A square plot with two faint grey bands, the arcs where the data lies, one curving over the top left and one under the bottom right. First, 240 blue data points sit on the two arcs. Then noise is added step by step from step 0 to step 1000: the points shrink towards the middle and spread out, and by about step 400 the arcs are gone, leaving a round cloud of noise. Then 240 fresh orange noise points are denoised step by step from step 1000 back to step 0. At first they drift as a round cloud. As the noise falls, the cloud starts to bend, and in the last few hundred steps, with the noise below about 0.5, the points split up and settle onto the two arcs. A readout gives the step, the signal factor and the noise factor."></diffusion-plot></div>
<figcaption>The forward process dissolves the data into noise. Generation runs it backwards from fresh noise, and the points only find the arcs in the last few hundred steps, when the noise is low.</figcaption>
</figure>

Most of the work happens late. For the first half of the generation, the points just drift as a cloud, because with that much noise the best the network can do is head for the middle. The arcs only appear once the noise has fallen to about half.

A thousand network evaluations per sample is slow. Better ways of taking the steps, which take larger steps and add less or no fresh noise, get good samples in 20 to 50 steps from the same trained network.

## Arrows towards the data

There is a second way to see what the network has learned. The predicted noise points from the clean data towards the noisy point, so its negative, $-\hat{\boldsymbol{\epsilon}}$, points from the noisy point back towards where the data is likely. Drawn at every point of the plane, these directions form a field of arrows.

![Two panels of arrows on a grid, each arrow showing the direction of minus the predicted noise. Left, step 500, noise 0.96: the data, shrunk towards the origin, is a small grey patch in the middle, and every arrow points roughly straight at it, like a funnel. Right, step 40, noise 0.14: the two grey arcs are full size, and the arrows point towards the nearest arc, turning around the arcs' ends and converging on them from both sides](./figures/score-field.svg "The direction the best denoiser pushes each point. With heavy noise, all arrows point at the middle. With little noise, they point at the nearest arc. The grey points are the data, shrunk by the same signal factor as the noisy points.")

These arrows have a precise meaning. Up to a factor of $1 / b_t$, $-\hat{\boldsymbol{\epsilon}}$ is the [gradient](/posts/partial-derivatives-and-the-gradient/) of the logarithm of the probability density of the noisy data, called the score. Like any gradient, it points in the direction where the function grows fastest, here towards points that are more likely.

So generation is close to [gradient ascent](/posts/gradient-descent/) on the log-probability, with some noise added. Each step climbs a little towards more likely examples, and the noise keeps the samples spread out instead of all climbing to the single most likely point. The landscape changes as the noise falls. With heavy noise it is one broad hill in the middle, and with little noise it has ridges along the arcs.

## Steering with a condition

So far the model makes any example that looks like the data. Usually you want a particular kind, a square instead of a circle, or an image that matches a sentence. The network then gets the condition as one more input, next to the noisy example and the step, and it learns to predict the noise of examples that match the condition.

A trick called classifier-free guidance makes the condition count more. During training, the condition is left out at random, say one time in ten, so the same network also learns to predict the noise without it. When generating, the network predicts the noise twice, once with the condition, $\hat{\boldsymbol{\epsilon}}_{\text{c}}$, and once without, $\hat{\boldsymbol{\epsilon}}_{\text{u}}$, and the step uses

$$
\hat{\boldsymbol{\epsilon}} = \hat{\boldsymbol{\epsilon}}_{\text{u}} + w \big( \hat{\boldsymbol{\epsilon}}_{\text{c}} - \hat{\boldsymbol{\epsilon}}_{\text{u}} \big)
$$

The difference $\hat{\boldsymbol{\epsilon}}_{\text{c}} - \hat{\boldsymbol{\epsilon}}_{\text{u}}$ is the direction the condition adds, and the guidance strength $w$ sets how far to go in it. With $w = 0$ the condition is ignored, with $w = 1$ the model follows it as trained, and with $w > 1$ it goes further than trained.

On the toy data, the condition is "the upper left arc".

![Three panels of generated points, blue on the upper left arc and orange on the lower right arc, with the arcs drawn as faint grey bands. Left, w = 0: points cover both arcs about equally. Middle, w = 1: all points are on the upper left arc, spread along its whole length. Right, w = 4: all points are on the upper left arc, packed more tightly, and the end of the arc that reaches towards the other arc is almost empty](./figures/guidance.svg "Guidance towards the upper left arc. Without guidance, half the points land on each arc. With w = 1, all of them follow the condition. With w = 4, they also crowd away from the other arc, so the variety shrinks.")

Without guidance, 51 % of the points land on the upper left arc, about half, as in the data. With $w = 1$, all of them do. With $w = 4$, all of them still do, but they now crowd towards the part of the arc furthest from the other one, and the end that reaches towards it empties. Strong guidance pushes away from everything the condition doesn't describe, which makes the results match the condition more clearly but also makes them more alike. Image generators usually use a guidance strength somewhere between 3 and 10.

For images from text, the condition is a sentence, such as "a red square in the top corner". The network can't read words, so the sentence first has to become a list of numbers, and how words become vectors that carry their meaning is the subject of the [next note](/posts/embeddings/).

## Diffusion at scale

Real images are far larger than 16×16, and running 20 to 50 network passes over every pixel of a large image is expensive. Most image generators therefore run the diffusion in the latent space of an autoencoder. An encoder first squeezes each training image into a much smaller grid of latent codes, the diffusion model learns to generate those codes, and the decoder turns a generated code into the final image. This is the autoencoder from the [previous note](/posts/autoencoders/) put to work, as a compressor in front of the diffusion model.

The network itself takes an image and returns something of the same size, the predicted noise. For a long time the standard choice was a U-Net, a [CNN](/posts/convolutional-neural-networks/) that first shrinks the image in several steps and then grows it back, with long [skip connections](/posts/residual-networks/) that carry the fine details from each shrinking step straight to the growing step of the same size. Newer models often use a transformer on small patches of the image instead. The step $t$ and the condition enter as extra inputs to every layer.

A close relative of diffusion, called flow matching, learns the way from noise to data more directly. It connects each noise point to a data point by a straight line and trains the network to predict the direction of travel along it. Generation then follows these directions from noise to data, and since the paths are nearly straight, fewer and larger steps are enough. Many recent image models are trained this way, but the idea is the same, learning to turn noise into data a little at a time.

## Limits

Generating is slow compared with a GAN. A GAN's generator makes an image in one pass, while a diffusion model needs a pass for every step, at least a few dozen even with good step methods.

The model can only make what its training data contained. It learns the distribution of the training images, so it has no way of making a kind of image it never saw, and anything common in the training data, good or bad, is common in what it generates.

And a diffusion model learns the shape of the data, not its meaning. On the toy data, it knows where the arcs lie, but it doesn't know that they are arcs. For images, it knows which pixel patterns appear together. Connecting those patterns to words, so that "a red square" means something, needs the condition from outside, as a vector that captures the meaning of the sentence.

## Summary

A diffusion model has two halves. The forward process, fixed and with nothing to learn, adds a little normal noise at each of many steps, shrinking the signal so that the variance stays 1, until only standard normal noise is left. The network is trained with a plain squared-error loss to predict the noise in a noisy example at a random step. The best possible prediction corresponds to the average of the clean examples that could have produced the noisy one, which is a blurry average at heavy noise and sharp at low noise. Generation starts from pure noise and removes it step by step, adding a little fresh noise each time. On a toy dataset of two arcs, one big jump lands every sample in the empty middle, while step by step 99.7 % of the samples land on the arcs. Minus the predicted noise is, up to a factor, the gradient of the log-probability, so generation is like noisy gradient ascent towards likely examples. A condition steers what is generated, and classifier-free guidance strengthens it at the cost of variety. Real image generators run the diffusion on an autoencoder's latent codes, with a U-Net or a transformer as the network, and flow matching is a close relative that takes straighter paths.
