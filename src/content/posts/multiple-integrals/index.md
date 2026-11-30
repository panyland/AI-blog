---
title: "Multiple Integrals"
date: 2026-11-30
order: 14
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

A multiple integral adds up a function of several variables. The [integrals note](/posts/integrals/) found the area under a curve $y = f(x)$. For a function of two variables, $f(x, y)$, the graph is a surface, and the integral over a region $R$ of the $x$–$y$ plane is the volume between that region and the surface above it. It is written with two integral signs:

$$
\iint_R f(x, y) \, dA
$$

where $dA$ stands for a tiny piece of area in the plane. For the simplest case, a flat surface, this is just the volume of a box. The constant function $f(x, y) = 2$ over the rectangle from 0 to 1 in $x$ and 0 to 3 in $y$ gives a box with base area 3 and height 2, so the integral is 6.

## Columns instead of strips

For a curved surface, the idea from the [integrals note](/posts/integrals/) carries over directly. There, the area was cut into thin strips. Here, the region is cut into small squares, and each square gets a column as tall as the surface above one of its corners. The volume of a column is its base area times its height, so the total is easy to add up, and as the squares get smaller, the total settles on the true volume.

Take $f(x, y) = x + y$ over the square from 0 to 1 in both $x$ and $y$. With the square cut into $n \times n$ pieces, each column as tall as $f$ at its corner nearest the origin, the totals are

| Grid | Total volume |
| ---: | ---: |
| $2 \times 2$ | 0.5 |
| $10 \times 10$ | 0.9 |
| $100 \times 100$ | 0.99 |

and they settle on 1, the true volume.

![Left: the tilted plane f = x + y over the unit square, with a 5 × 5 grid of yellow columns under it. Right: the same surface cut by a vertical slice at y = 0.6, shaded red](./figures/columns-slices.svg "Left: the volume under the surface approximated by columns. Right: a single slice at a fixed y, whose areas are added up one after another.")

## One variable at a time

As with partial derivatives in the [gradient note](/posts/partial-derivatives-and-the-gradient/), the practical way to work out a multiple integral is to handle one variable at a time and treat the others as constants.

Fix $y$, and the surface becomes an ordinary curve in $x$. Cutting the volume at that $y$ gives a flat slice, as on the right of the figure, and its area is an ordinary integral. For $f(x, y) = x + y$, with $y$ held fixed,

$$
\int_0^1 (x + y) \, dx = \frac{1}{2} + y
$$

using the antiderivative $\frac{x^2}{2} + xy$ from the [integrals note](/posts/integrals/). Each slice has its own area, which grows with $y$. Adding up the areas of all the slices from $y = 0$ to $y = 1$ gives the volume:

$$
\int_0^1 \left( \frac{1}{2} + y \right) dy = \frac{1}{2} + \frac{1}{2} = 1
$$

the same as the columns were heading for. For well-behaved functions the order doesn't matter. Slicing at fixed $x$ first and adding up along $y$ gives the same volume, just as a loaf of bread has the same amount of bread whichever way it is sliced.

## Any number of variables

The same works for functions of three or more variables, with one integral sign per variable, even though the "volume" can no longer be drawn. Work from the inside out, one variable at a time, and each step is an ordinary integral.

Numerically, the grid of columns runs into trouble as the number of variables grows. A grid with 10 points per variable has 100 points in 2 dimensions, but $10^{10}$ points in 10 dimensions, far too many to add up. In many dimensions, computers instead evaluate the function at a large number of randomly chosen points and average the results, which gives a good estimate without filling the whole space with a grid.

## Volume as a total

As with the [integrals note](/posts/integrals/), the volume is the picture, but the meaning is "add up". If a surface shows how common each combination of two values is in some data, high where combinations are common and low where they are rare, then the volume above a region measures what share of the data falls in that region.

Simply put, a multiple integral adds up a function over a region with more than one dimension, by cutting it into small pieces, and in practice it is worked out one variable at a time.
