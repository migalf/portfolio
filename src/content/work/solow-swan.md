---
title: Solow-Swan Growth Model
publishDate: 2025-12-01 00:00:00
img: /assets/work/solow-swan.png
img_alt: Capital per worker converging to its steady state for saving rates of 15, 33 and 50 percent
description: |
  An object-oriented, discrete-time growth model that derives the capital steady state and
  simulates how savings rates trade off against long-run consumption.
discipline: math
kind: project
featured: false
tags:
  - Python
  - NumPy
  - Economics
---

The Solow-Swan model asks a simple question: if a country saves a fixed share of its income every year, how rich does it eventually get? I built a version in Python for a computational economics course.

## The model

Output per worker depends on capital per worker, with diminishing returns. Each period, saving adds new capital, while depreciation and population growth wear it thin:

```text
y = a · k^α
k(t+1) = ((1 − δ) · k(t) + s · y(t)) / (1 + n)
```

Here `k` is capital per worker, `s` is the saving rate, `δ` is depreciation, `n` is population growth, and `a` is productivity. Because returns diminish, growth slows until new investment only just covers what is lost. That resting point is the steady state, and it has an exact formula:

```text
k* = (s · a / (n + δ))^(1 / (1 − α))
```

The code wraps this in a class that holds the parameters, simulates any number of periods, and solves for the steady state directly. That gives two independent routes to the same answer, so the simulation can be checked against the formula. Starting from almost no capital, it covers about 96% of the distance to the steady state in 100 periods.

## Does saving more make people better off?

Only up to a point. I compared three saving rates, with `α` = 1/3, `δ` = 5%, and `n` = 0.2%:

| Saving rate | Capital per worker | Output per worker | Consumption per worker |
|---|---|---|---|
| 15% | 4.90 | 1.70 | 1.44 |
| 33% | 15.99 | 2.52 | 1.69 |
| 50% | 29.82 | 3.10 | 1.55 |

Saving half of all income produces the most output, but people consume less than they would at 33%, because so much goes toward maintaining the larger capital stock. Consumption peaks when the saving rate equals `α`, here one third. Economists call this the golden rule.
