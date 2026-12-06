---
title: "Functions"
date: 2026-11-30
order: 8
description: ""
tags: []
stage: foundations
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

A function is a rule that takes an input and gives back exactly one output. The function $f(x) = x^2$ takes a number $x$ and returns its square, so it turns 3 into 9 and $-2$ into 4. The input is usually called $x$, and the output is written $f(x)$, read "f of x".

The rule has to give one clear answer for every input, so the same input always gives the same output. Two different inputs can still share an output, as 2 and $-2$ both give 4. Some functions also only accept certain inputs. The square root, for example, only works for numbers that are 0 or larger.

Functions are where calculus starts. The [least squares note](/posts/least-squares/) found its best line with geometry and mentioned that making the sum of squared misses as small as possible with calculus gives the same line. Calculus is the maths of how functions change, and the next notes build it up from here.

A function of one number can be drawn as a graph. For every input $x$, mark the point $(x, f(x))$, and all these points together form a curve. To read the output for some input, go up from $x$ on the horizontal axis until you hit the curve, and read the height.

![The curve y = x² with the points (−2, 4), (2, 4) and (3, 9) marked, and dashed lines from each point down to the x axis and across to the y axis](./figures/graph-square.svg "The graph of x². Each input x on the horizontal axis has one height on the curve, and 2 and −2 share the same height.")

## Functions that keep coming back

A few kinds of functions show up again and again.

**Polynomials** are sums of powers of $x$, each with a number in front, like $3x^2 + 5x - 2$. The simplest are straight lines, $y = mx + c$, where $m$ is the slope and $c$ is where the line crosses the $y$ axis. Higher powers bend the graph. The curve $x^2$ is a bowl, and $x^3$ falls on the left and rises on the right.

**The exponential function** $e^x$ uses a special number $e \approx 2.718$ as its base. Each step of 1 to the right multiplies the output by the same factor $e$, so $e^1 \approx 2.7$, $e^2 \approx 7.4$, and $e^3 \approx 20$. To the left it shrinks by the same factor each step, so $e^{-1} \approx 0.37$, and it gets closer and closer to 0 without ever reaching it. The output is always positive. Any positive number can be the base, like $2^x$ or $10^x$, but $e$ is the standard choice in maths and in AI.

**The natural logarithm** $\ln x$ undoes the exponential. It answers the question "what power of $e$ gives $x$?", so $\ln e^2 = 2$ and $\ln 1 = 0$. It only accepts positive numbers, because $e^x$ never gives anything else, and it grows very slowly, with $\ln 1000 \approx 6.9$. Its most useful property is that it turns multiplication into addition:

$$
\ln(a \, b) = \ln a + \ln b
$$

![The curves e^x and ln x, mirror images of each other across the dashed line y = x. e^x passes through (0, 1), and ln x passes through (1, 0)](./figures/exp-log.svg "The exponential and the logarithm undo each other, so their graphs are mirror images across the line y = x.")

## Vectors in, numbers or vectors out

Inputs and outputs don't have to be single numbers. Many useful functions take a vector and return a number. The length $\|\mathbf{v}\|$ from the [vectors note](/posts/vectors/) is one, and so is the dot product $\mathbf{w} \cdot \mathbf{v}$ with a fixed vector $\mathbf{w}$, from the [dot product note](/posts/the-dot-product/). Both take a whole vector in and give back one number.

A function of two numbers can be drawn too, but its graph needs a third dimension. Take

$$
f(x, y) = x^2 + 3y^2
$$

Above each point $(x, y)$ of the plane, mark a point at height $f(x, y)$, and all these points together form a surface. This one is a bowl, lowest at $(0, 0)$, and it rises faster in the $y$ direction than in the $x$ direction, because $y^2$ is multiplied by 3.

A surface is hard to read on a flat page, so it is often drawn from above as a map instead. A contour line joins all the points where the function has the same value, like the height lines on a hiking map. For the bowl, $f = 4$ along an ellipse through $(1, 1)$, $(2, 0)$ and $(0, 1.15)$, and higher values give larger ellipses around it. Where the contour lines are close together, the function changes quickly, and where they are far apart, it is nearly flat.

![Left: the bowl-shaped surface f = x² + 3y², with the ellipse where f = 4 drawn on it at height 4 and the point f(1, 1) = 4 marked. Right: the same function from above as nested ellipses, the contour lines for f = 1, 2, 4, 6 and 8, with the f = 4 ellipse drawn thick and the point (1, 1) on it](./figures/surface-contours.svg "The same function twice. Each contour line on the right is the set of points at one height on the surface, so the thick ellipse is the ring at height 4.")

With more than two inputs there is no picture left, but the idea stays the same. A function of $n$ numbers gives one value for every point of an $n$-dimensional space, and it can still be thought of as a landscape, with high and low places.

Functions can also take a vector and return a vector. Every transformation in the [linear transformations note](/posts/linear-transformations/) was a function like that, with a vector in $\mathbb{R}^2$ going in and a vector in $\mathbb{R}^2$ coming out. The linear ones are a special, very well-behaved kind of function, the kind that keeps adding and scaling intact. The shift and the bend from the same note were functions too, just not linear ones.

To say which kind of input and output a function has, an arrow is often used. A function from $\mathbb{R}^n$ to $\mathbb{R}^m$, written $f: \mathbb{R}^n \to \mathbb{R}^m$, takes vectors with $n$ components and returns vectors with $m$ components. The length of a 3D vector is a function $\mathbb{R}^3 \to \mathbb{R}$, and a $3 \times 2$ matrix is a function $\mathbb{R}^2 \to \mathbb{R}^3$.

## One after another, and undoing

Two functions can be applied one after the other, which is called composition. First apply $g$ to $x$, then apply $f$ to the result, and the combined function is written $f(g(x))$. As with the matrix product $AB$ in the [linear transformations note](/posts/linear-transformations/), it is read from the inside out, so $g$ acts first.

The order matters here too. With $g(x) = x + 1$ and $f(x) = x^2$, adding first and squaring after turns 2 into $f(g(2)) = 3^2 = 9$. Squaring first and adding after turns it into $g(f(2)) = 4 + 1 = 5$.

Some functions can also be undone. The inverse of $f$, written $f^{-1}$, takes each output back to the input it came from, so $f^{-1}(f(x)) = x$, just as $A^{-1}$ undid $A$ in the [Ax = b note](/posts/solving-ax-b/). The exponential and the logarithm are inverses of each other, which is why their graphs are mirror images across the line $y = x$, because swapping input and output swaps the two axes.

Not every function has an inverse, for the same reason a projection didn't. The function $x^2$ turns both 2 and $-2$ into 4, so given the output 4 there is no way to tell which input it came from. Simply put, a function can only be undone if no two inputs share an output.
