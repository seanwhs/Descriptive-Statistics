# Lab 7 — Relationships: Covariance, Correlation and the Comparison Toolkit

**Objectives.** Compute covariance and Pearson r by hand on a five-point dataset, reproduce the book's price–area correlation, compare Pearson with Spearman, build cross tables with deliberate normalisation, and write comparison sentences that survive an audit.

**Prerequisites.** Main book Chapters 5 and 11; Labs 0–6.

**Estimated time.** 75 minutes.

## Setup

Hand dataset for the first exercise (x = area in hundreds of sq ft, y = price in tens of thousands): x = [2, 4, 6, 8, 10], y = [31, 33, 36, 34, 41].

## Exercise 1 — Covariance and r by hand (guided)

1. Compute x̄ and ȳ.
2. Fill the deviation-product table:

| xᵢ | yᵢ | xᵢ − x̄ | yᵢ − ȳ | product |
|---|---|---|---|---|
| 2 | 31 | | | |
| 4 | 33 | | | |
| 6 | 36 | | | |
| 8 | 34 | | | |
| 10 | 41 | | | |

3. Sum the products; divide by n − 1: sample covariance.
4. Compute sample SDs of x and y; multiply; divide covariance by the product: Pearson r.
5. Verify: `pd.Series(x).cov(pd.Series(y))` and `.corr(...)`.

## Exercise 2 — The real pair (independent)

On the dataset: compute Pearson r and Spearman rₛ for price vs area. Both should come out near +0.68 and +0.63. Then compute price vs bedrooms, price vs buyer age, price vs building year, and agent rating vs satisfaction. Fill:

| Pair | Pearson | Spearman | One-line reading |
|---|---|---|---|
| price–area | | | |
| price–bedrooms | | | |
| price–buyer_age | | | |
| price–building_year | | | |
| agent_rating–satisfaction | | | |

## Exercise 3 — Cross tables with one chosen normalisation (independent)

Build purpose × mortgage as counts, then as row percentages. Then answer:

1. Which purpose finances most often, and at what rate?
2. Which normalisation would you use to answer "are investment buyers a large share of *all* purchases?" — and why is that a different question?

## Exercise 4 — Side-by-side box plots (independent)

Draw price by city (five boxes, n printed per group). Answer: which two cities have the highest medians, what is Fresno's n, and how should that n shape the confidence of any sentence about Fresno?

## Exercise 5 — The causation-writing drill (independent)

Agent rating correlates with satisfaction (r = +0.61). Write the four possible explanations (Chapter 11's list) applied to *this* pair, then write the one honest descriptive sentence a report may contain.

## Exercise 6 — The independent challenge

Write `corr_scan(df)` that, for every numerical column pair in a given list, returns a table of Pearson and Spearman plus a flag when they differ by more than 0.05 (a tail/curvature hint). Run it on `["price_usd", "area_sqft", "bedrooms", "buyer_age", "building_year"]` and interpret the flagged pair, if any.

## Debugging corner

```python
# broken_lab7.py
import pandas as pd

df = pd.read_csv("data/real_estate.csv")
print(df["purpose"].corr(df["mortgage"]))          # correlation of two text columns
ct = pd.crosstab(df["purpose"], df["mortgage"], normalize="all") * 100
print("financing rate for primary residences:", ct.loc["Primary Residence", "Yes"])
```

Two faults: one crashes, one silently answers the wrong question. Diagnose both.

## Completion checklist

- [ ] Deviation-product table completed; covariance and r by hand
- [ ] Five real pairs computed with readings
- [ ] Row-percentage cross table with two question-answer distinctions
- [ ] City box plots drawn; Fresno caveat stated
- [ ] Four explanations + honest sentence written
- [ ] `corr_scan` built and interpreted
- [ ] Both debugging faults diagnosed

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Hand pipeline | one formula right | covariance right | covariance + r right unaided |
| Readings | quotes numbers | numbers + direction | numbers + strength + caveats |
| Normalisation | mixes them | picks correctly | articulates the question behind the choice |
| Causation drill | one explanation | two-three | all four + honest sentence |

---

## Answer Key — Lab 7

**Exercise 1.** x̄ = 6, ȳ = 35. Deviations x: −4, −2, 0, +2, +4; y: −4, −2, +1, −1, +6. Products: +16, +4, 0, −2, +24 → sum **42**. Covariance = 42/4 = **+10.5**. sₓ = 3.5355, s_y = 3.8079 (sample). r = 10.5/(3.5355 × 3.8079) = 10.5/13.4646 = **+0.780** with population SDs, **+0.872** with sample SDs (10.5/12.0416). State your convention: with pandas' default (sample), r = **0.8721**. Positive and strong — the five points climb together with one wobble at x = 8.

**Exercise 2.** Reference table:

| Pair | Pearson | Spearman | Reading |
|---|---|---|---|
| price–area | +0.6825 | +0.6276 | strong-ish positive; Spearman slightly lower → tails stretch r |
| price–bedrooms | +0.6173 | +0.5773 | strong-ish; bedrooms proxy for area |
| price–buyer_age | −0.0603 | −0.0784 | nothing here — wealth does not track age in this sample |
| price–building_year | −0.0910 | −0.1006 | nothing here — location dominates vintage |
| agent_rating–satisfaction | +0.6098 | +0.5991 | experiences correlate; ordinal caveat applies |

**Exercise 3.** Row percentages: Investment 52.8% No / 47.2% Yes; Primary Residence 24.8% / **75.2%**; Vacation 67.6% / 32.4%. 1) Primary Residence finances most often, at **75.2%**. 2) For "large share of all purchases", use `normalize="all"` (cell over grand total): Primary Residence is 161/267 = 60.3% of the file. The two normalisations answer different questions — conditional behaviour (row) versus composition (all) — and mixing them is how dashboards mislead.

**Exercise 4.** Highest medians: **San Jose ($478,902)** and **Los Angeles ($430,031)**. Fresno's n = 34 (San Jose 30 is smaller still). Small-n groups get wider boxes and wider whiskers — any sentence about Fresno should carry "(n = 34)" and softer language ("suggests", not "shows").

**Exercise 5.** The four explanations for rating↔satisfaction: 1) better agents cause happier buyers (plausible part); 2) happier buyers rate agents higher (mood halo, reverse arrow); 3) a third factor — renovated homes (Chapter 5 showed renovated buyers are more satisfied) may also come with more attentive agents (confounder); 4) chance in a 267-row sample. Honest sentence: *"Agent rating and satisfaction move together (r = +0.61); this dataset cannot separate whether attentive agents raise satisfaction, whether pleased buyers rate more generously, or whether both track property quality."*

**Exercise 6.** Reference output: every pair's |Pearson − Spearman| is below 0.05 *except* price–area (+0.6825 vs +0.6276, gap 0.055). Interpretation: the five luxury outliers stretch the Pearson upward (they are extreme on both axes, inflating the linear signal); Spearman, built on ranks, discounts them. When the gap exceeds the flag, look at the scatter before quoting either number alone.

**Debugging corner.** Fault 1 (crash): `.corr()` on two non-numeric columns raises `ValueError: could not convert string to float` — correlation is defined on numbers; for categorical association use cross tables (and, beyond this book, chi-square or Cramér's V). Fault 2 (silent wrong answer): `normalize="all"` computes the cell's share of the *whole table* (Primary-Residence-Yes = 121/267 ≈ 45.3%) and labels it "financing rate" — but the financing rate is *conditional*: 121/161 = **75.2%** (`normalize="index"`). The printed number is real and the label is wrong — the most dangerous kind of bug in reporting.
