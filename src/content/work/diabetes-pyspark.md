---
title: Diabetes Risk Prediction at Scale
publishDate: 2026-05-01 00:00:00
img: /assets/work/diabetes-pyspark.png
img_alt: PySpark inference speedup versus serial Python at 1, 2 and 4 cores; only Random Forest passes the serial baseline
description: |
  Benchmarked four classifiers trained on 922K CDC BRFSS records with a PySpark distributed
  inference pipeline on the university HPC cluster, and diagnosed why each one scaled differently.
discipline: systems
kind: research
featured: true
tags:
  - PySpark
  - XGBoost
  - Distributed Systems
---

Many diabetes prediction studies use the Pima Indians dataset, which has 768 rows. For a data science systems course, our team of six used the CDC's national health survey instead. After cleaning, the 2011, 2013, and 2015 surveys gave us 922,356 complete records. At that size, we could ask a systems question as well as a modeling one: does spreading predictions across more cores make them faster?

## Approach

We trained logistic regression, k-nearest neighbors, random forest, and XGBoost on the university's computing cluster. We then scored the full dataset with a serial Python baseline and with PySpark on one, two, and four cores of a single node. Spark split the data into 16 partitions, and each worker loaded the model and predicted in batches of 512 rows.

KNN never made it into the Spark runs. It compares every new row against the whole training set, and we projected about 70 hours for the benchmark.

## Results

Prediction time in seconds:

| Model | Serial | 1 core | 2 cores | 4 cores |
|---|---|---|---|---|
| Logistic regression | 0.12 | 12.2 | 6.9 | 5.3 |
| Random forest | 54.0 | 117.9 | 146.9 | 52.5 |
| XGBoost | 1.6 | 19.1 | 15.8 | 26.5 |

Adding cores mostly didn't help, and the likely reason was different for each model:

- **Logistic regression** is too cheap to parallelize. Spark's fixed overhead costs far more than the prediction itself.
- **Random forest** has enough work to share, but the model is about 1.8 GB and every worker loads its own copy. Two cores were slower than one, and four only just beat the serial run.
- **XGBoost** already uses multiple threads. Adding Spark workers on top left them competing for the same cores.

## What to keep in mind

The comparison is tilted against Spark. Its timer includes reading the file and loading the model, while the serial timer covers prediction only. The four-core random forest run also needed a rerun with more memory.

Random forest scored 97% accuracy, but on the full dataset, which includes the rows it was trained on, so that number overstates how it would do on new patients. Logistic regression and XGBoost both reached 87% accuracy while catching fewer than one in five diabetes cases. Most people in the survey don't have diabetes, so accuracy alone says little here.
