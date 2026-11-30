---
title: "The Jacobian"
date: 2026-11-30
order: 13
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

The Jacobian is the derivative of a function that takes a vector and returns a vector. The derivative of an ordinary function of one number is a single number, a slope. The [gradient](/posts/partial-derivatives-and-the-gradient/) of a function that takes a vector and returns one number is a vector. A function with several outputs needs one more step up, and its derivative is a matrix.

Take a function $F$ that takes a point $(x, y)$ in the plane and returns another point in the plane:

$$
F(x, y) = (x^2 - y, \; x + y^2)
$$

It is a transformation of the plane, like the ones in the [linear transformations note](/posts/linear-transformations/), but not a linear one, so it bends the grid. The question is how its outputs change when its inputs change a little.

## Building the Jacobian

Each output of $F$ is an ordinary function of $x$ and $y$, so each one has a gradient. The first output is $x^2 - y$, with gradient $(2x, -1)$. The second output is $x + y^2$, with gradient $(1, 2y)$. Write the gradients as the rows of a matrix, and the result is the Jacobian of $F$:

$$
J = \begin{pmatrix} \dfrac{\partial F_1}{\partial x} & \dfrac{\partial F_1}{\partial y} \\[2ex] \dfrac{\partial F_2}{\partial x} & \dfrac{\partial F_2}{\partial y} \end{pmatrix} = \begin{pmatrix} 2x & -1 \\ 1 & 2y \end{pmatrix}
$$

Each row belongs to one output, and each column to one input. So a function with $n$ inputs and $m$ outputs has an $m \times n$ Jacobian. Like the derivative and the gradient, it is different at every point. At $(1, 1)$ it is

$$
J = \begin{pmatrix} 2 & -1 \\ 1 & 2 \end{pmatrix}
$$

The earlier cases fit in as well. A function with one output has a Jacobian with a single row, which is its gradient, and a function of one number with one output has a $1 \times 1$ Jacobian, which is its ordinary derivative.

## A matrix up close

The reason for writing the derivative as a matrix is the zoomed-in picture from the [derivatives note](/posts/derivatives/). Near a point $\mathbf{p}$, a small step $\mathbf{h}$ changes the output by about the Jacobian times the step:

$$
F(\mathbf{p} + \mathbf{h}) \approx F(\mathbf{p}) + J \mathbf{h}
$$

So close to a point, a curved, non-linear function acts like a linear transformation, the one given by its Jacobian. Everything from the matrices and linear transformations notes applies to it locally. By the column view from the [matrices note](/posts/matrices/), the columns of $J$ show where small steps along the axes go. At $(1, 1)$, a small step along $x$ is turned into a step along $(2, 1)$, and a small step along $y$ into a step along $(-1, 2)$.

Check it with numbers. $F(1, 1) = (0, 2)$, and a step $\mathbf{h} = (0.1, 0.05)$ gives

$$
J \mathbf{h} = \begin{pmatrix} 2 & -1 \\ 1 & 2 \end{pmatrix} \begin{pmatrix} 0.1 \\ 0.05 \end{pmatrix} = \begin{pmatrix} 0.15 \\ 0.2 \end{pmatrix}
$$

so the estimate is $(0.15, 2.2)$. The true value is $F(1.1, 1.05) = (1.21 - 1.05, \; 1.1 + 1.1025) = (0.16, 2.2025)$, very close.

![Left: a small square grid around the point (1, 1). Right: the same grid after F, slightly curved, drawn solid, and after the Jacobian, perfectly straight, drawn dashed. The two match closely near the centre and drift apart towards the edges](./figures/local-linear.svg "Near (1, 1), the function F and its Jacobian move a small grid almost the same way. Further from the point, F's curves pull away from the Jacobian's straight lines.")

The determinant from the [Ax = b note](/posts/solving-ax-b/) carries over too. At $(1, 1)$, $\det J = 2 \cdot 2 - (-1) \cdot 1 = 5$, so $F$ makes small areas near that point about 5 times bigger.

## The chain rule with matrices

The [chain rule note](/posts/the-chain-rule/) showed that the derivative of a chain is the product of the slopes of its links. With vectors, each link is zoomed in to a matrix, and applying one matrix after another is the matrix product, as in the [linear transformations note](/posts/linear-transformations/). So if $F$ is applied first and then $G$,

$$
J_{G(F(\mathbf{x}))} = J_G(F(\mathbf{x})) \; J_F(\mathbf{x})
$$

It is the same rule as before. The Jacobian of the outer function is taken at the point where it is used, and the order is read from right to left, $F$ first.

For example, let $G(u, v) = u \, v$, which takes two numbers and returns one, so its Jacobian is the single row $(v, \; u)$. After $F$, the point $(1, 1)$ has become $(u, v) = (0, 2)$, where $G$'s Jacobian is $(2, \; 0)$. Multiply:

$$
\begin{pmatrix} 2 & 0 \end{pmatrix} \begin{pmatrix} 2 & -1 \\ 1 & 2 \end{pmatrix} = \begin{pmatrix} 4 & -2 \end{pmatrix}
$$

That is the gradient of the whole chain, $G(F(x, y)) = (x^2 - y)(x + y^2)$, at $(1, 1)$. Working out its partial derivatives directly gives the same, $4$ and $-2$.

A longer chain works the same way, with one Jacobian per link, all multiplied together. The order of multiplication can make a big difference to the amount of work, though. When the final output is a single number, starting the multiplication from the output end keeps every partial result a single row, which is far cheaper than multiplying the large matrices in the middle together first.

## Any number of dimensions

None of this depends on the plane. A function from $\mathbb{R}^n$ to $\mathbb{R}^m$ has an $m \times n$ Jacobian, one row per output and one column per input. A function from 1000 numbers to 1000 numbers has a $1000 \times 1000$ Jacobian, and up close it still acts like that matrix.

Simply put, the Jacobian is the derivative for functions with vectors going in and coming out. Up close, every smooth function is a linear transformation, and the Jacobian is its matrix.
