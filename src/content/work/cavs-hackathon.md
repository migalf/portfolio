---
title: Cavaliers Analytics Hackathon (1st Place)
publishDate: 2026-11-09 00:00:00
img: /assets/work/cavs-hackathon.png
img_alt: Past arena shows plotted on two principal components, colored by their four k-means spending groups
description: |
  Segmented Rocket Arena events by guest spending with K-means, then fed the groups into a
  Monte Carlo simulation to recommend revenue-maximizing concession prices.
discipline: ml
kind: competition
featured: true
tags:
  - Machine Learning
  - Python
  - Streamlit
---

The challenge was to set prices for Rocket Arena's five best-selling concession items at nine upcoming shows. We had sales from 36 past shows to work with, all of it fictitious data supplied for the competition. I worked on a team of four, and we took first place.

## Finding the crowds

My part was the segmentation. I grouped the past shows with k-means, using how much of each top-five item guests bought and how much of the total was alcohol. Four kinds of crowd came out:

- **Snack-Led:** family shows and hockey, where alcohol is 18% of units sold
- **Water-Led:** pop concerts, 42% alcohol
- **Cocktail-Led:** hip-hop concerts and comedy, 52% alcohol
- **Full Bar:** rock and country concerts, 58% alcohol

With only 36 shows, I wanted to know the groups weren't a quirk of one algorithm. Louvain community detection, which picks its own number of groups, found the same four. Ward clustering agreed on 31 of the 36 shows.

An upcoming show has no sales yet, so it needs to be placed using only what is known beforehand. A short set of decision rules based on event type, genre, and audience does that, and matches the k-means group for 34 of the 36 past shows.

## Forecasting and pricing

The groups fed a ridge regression that predicts units sold per guest, which we multiplied by expected attendance. On held-out shows the forecast missed by 35.4%, compared with 46.9% for a plain average per item. Given the true attendance, the miss fell to 19.6%, so crowd size is the biggest unknown.

Menu prices never changed across the 36 shows, which means the data can't say how guests react to a price change. We simulated it instead: 10,000 scenarios, each with a different price sensitivity. We only recommended a change if it raised profit in at least 70% of them. The clearest result was beer at Full Bar shows, where going from $16.65 to $19.19 paid off in every scenario.

## Results

Replaying the past shows at our prices raised modeled profit by 1.8%, or about $20,000. That figure depends on assumed price sensitivity and an assumed 15% product cost, so our main recommendation was to run a real price test next season.

We presented the work as a short writeup and an [interactive Streamlit dashboard](https://2016cavshackathonsubmission.streamlit.app/).
