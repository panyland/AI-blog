---
title: "Integrals"
date: 2026-11-30
order: 11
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

An integral adds up a quantity that changes continuously. On a graph, the integral of $f$ from $a$ to $b$ is the area between the curve $y = f(x)$ and the $x$ axis, from $x = a$ to $x = b$. It is written

$$
\int_a^b f(x) \, dx
$$

For simple shapes the area can be found directly. The line $f(x) = x$ from 0 to 2 encloses a triangle with base 2 and height 2, so its area is $\tfrac{1}{2} \cdot 2 \cdot 2 = 2$, and $\int_0^2 x \, dx = 2$. A curved edge is harder, and that is where the integral comes in.

## Area from thin strips

The trick is the same as in the [derivatives note](/posts/derivatives/), which is to approximate and then make the approximation better and better. Cut the area into thin vertical strips and treat each strip as a rectangle, as tall as the curve at its left edge. The area of a rectangle is just width times height, so the total is easy to add up.

Take $f(x) = x^2$ from 0 to 1. With 4 strips, each is 0.25 wide, and their heights are $0$, $0.0625$, $0.25$ and $0.5625$, so the total is $0.25 \cdot (0 + 0.0625 + 0.25 + 0.5625) \approx 0.219$. The rectangles leave out the small curved pieces above them, so this is a bit too small. More strips leave out less:

| Strips | Total area |
| ---: | ---: |
| 4 | 0.2188 |
| 10 | 0.2850 |
| 100 | 0.3284 |
| 1000 | 0.3328 |

<figure>
<div class="linear-maps single">
<curve-plot mode="strips" fn="x*x" from="0" to="1" n="256" view="-0.1,1.15,-0.08,1.1" label="The area under y = x squared from 0 to 1, filled with rectangles. As the number of rectangles doubles from 2 to 256, they fit the curve better and the total area approaches one third"></curve-plot>
</div>
<figcaption>As the strips get thinner, they fill the area under x² more and more exactly, and the total settles on ⅓.</figcaption>
</figure>

As the strips get thinner, the total settles on $\tfrac{1}{3}$, and that limit is the integral. The notation comes from this picture. The $\int$ sign is a stretched S, for sum, $f(x)$ is the height of a strip, and $dx$ is its width, which shrinks towards zero.

## Integrals undo derivatives

Adding up strips works, but it is slow by hand. A much faster way comes from a surprising link between the area and the derivative.

Let the area start at $a$ and end at a point $x$ that can move, and call it $A(x)$. Now move $x$ a small step $h$ to the right. The area grows by a thin strip, which is $h$ wide and about $f(x)$ tall, so

$$
A(x + h) - A(x) \approx f(x) \, h
$$

![The area under a curve from a up to x, shaded and labelled A(x), with a thin extra strip of width h and height f(x) just to the right of x](./figures/area-grows.svg "Moving x a small step h to the right adds a strip of width h and height f(x), so the area grows at the rate f(x).")

Divide both sides by $h$, and the left side is exactly the slope from the [derivatives note](/posts/derivatives/). As $h$ goes to zero, the approximation becomes exact, and the derivative of the area is the height of the curve:

$$
A'(x) = f(x)
$$

Simply put, the area grows fastest where the curve is tallest. This result is called the fundamental theorem of calculus, and it means that integrating is the opposite of taking the derivative, in the same way that $\ln x$ undoes $e^x$ in the [functions note](/posts/functions/).

## Working it out

So to integrate $f$, look for a function $F$ whose derivative is $f$, called an antiderivative. The area from $a$ to $b$ is then how much $F$ grows between the two points:

$$
\int_a^b f(x) \, dx = F(b) - F(a)
$$

The rules from the derivatives note give antiderivatives when read backwards. The derivative of $x^{n+1}$ is $(n + 1)x^n$, so an antiderivative of $x^n$ is $\frac{x^{n+1}}{n+1}$, for any power except $n = -1$. And $e^x$ is its own derivative, so it is also its own antiderivative.

For $x^2$, an antiderivative is $\frac{x^3}{3}$, so

$$
\int_0^1 x^2 \, dx = \frac{1^3}{3} - \frac{0^3}{3} = \frac{1}{3}
$$

the same value the strips were heading for. The triangle from the start checks out too, since an antiderivative of $x$ is $\frac{x^2}{2}$, and $\frac{2^2}{2} - 0 = 2$. Adding a constant to $F$ gives another antiderivative, since a constant has derivative 0, but it cancels in $F(b) - F(a)$, so it doesn't change the area.

Area below the $x$ axis counts as negative, because there $f(x)$ is negative and so is each strip's height times width. For example, $\int_{-1}^{1} x \, dx = 0$, since the triangle below the axis on the left cancels the one above it on the right.

For more complicated functions there are several methods for finding an antiderivative by hand, such as substitution and integration by parts, but they are not needed here. Many functions have no antiderivative that can be written as a formula at all. A well-known example is $e^{-x^2}$, the shape of the bell curve.

## Numerical integration

When there is no formula, a computer goes back to the strips. Adding up many thin pieces is exactly how numerical integration works, and with enough strips the answer can be made as accurate as needed.

Better shapes help. Instead of flat-topped rectangles, the trapezoid rule joins the curve's height at both edges of each strip with a straight line, which follows the curve much more closely. For $x^2$ from 0 to 1 with only 10 strips, rectangles give 0.285, while trapezoids give 0.335, already within 0.002 of the true $\tfrac{1}{3}$.

## Area as a total

Area is the picture, but the meaning is "add up". If $f(t)$ is a rate, for example how many requests a server gets per second at time $t$, the integral of $f$ over a minute is the total number of requests in that minute. Each thin strip is the rate times a tiny slice of time, and the integral adds all of them.

The same idea is used for data. If a curve shows how the values in some data are spread out, high where values are common and low where they are rare, then the area under the curve between two points measures what share of the values fall in that range.
