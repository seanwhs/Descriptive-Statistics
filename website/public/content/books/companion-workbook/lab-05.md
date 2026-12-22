# Lab 5 — Dispersion and Shape: Measuring the Wobble

**Objectives.** Compute every spread measure by hand on calculator-verifiable data, compare the CV across units, choose histogram bins with a rule, and read skewness two ways (moments and quartiles) — then reconcile them.

**Prerequisites.** Main book Chapters 7–8; Labs 0–4.

**Estimated time.** 75 minutes.

## Setup

Tiny data again, on purpose: you must be able to check every number with a calculator. Dataset V: `[4, 8, 6, 10, 12]`.

## Exercise 1 — Variance by hand, both denominators (guided)

1. Compute the mean of V by hand.
2. Fill the deviation table:

| Value | Deviation (x − mean) | Squared deviation |
|---|---|---|
| 4 | | |
| 8 | | |
| 6 | | |
| 10 | | |
| 12 | | |

3. Sum the squared deviations; divide by n − 1 (sample) and by n (population). Two variances.
4. Take square roots: sample SD and population SD.
5. Verify in Python: `statistics.variance` (sample) and `pvariance` (population).

## Exercise 2 — Why n − 1 matters more when n is small (independent)

Using your Exercise 1 numbers, compute the *relative* difference between sample and population SD: (sd_sample − sd_pop) / sd_pop. Then compute the same relative difference for `price_usd` (n = 267: sample SD 138,816.92, population SD 138,556.72). Write one sentence: why does the choice matter more for V than for 267 prices?

## Exercise 3 — The CV cross-check (independent)

Compute the coefficient of variation (sample SD / mean × 100) for V, and then for the real columns `price_usd` (36.2%) and `area_sqft` (22.7%). For V, also state explicitly why CV is legal here (ratio scale, positive mean). Which is more *relatively* variable: prices or areas?

![Figure L5.1 — Goldilocks and the three bins: the bin count is a lens — too wide hides the story, too narrow invents one.](comics/cartoon-goldilocks-bins.png)

## Exercise 4 — Bins by rule (independent)

For a new column, `lot_size_sqft` (n = 267, min 1,981, max 15,235):

1. Compute Sturges' k. (⌈log₂(267)⌉ + 1)
2. Compute the raw width (max − min)/k, then round **up** to a clean edge (suggest: nearest 500).
3. Draw the histogram with your bins, then with 5 and 40 bins. Which shows the shape best, and what shape is it?

## Exercise 5 — Two skews, one column (independent)

For `lot_size_sqft`: the moment skewness is **+0.681**; compute the Bowley (quartile) skewness: (Q3 + Q1 − 2·median)/(Q3 − Q1) — quartiles Q1 = 4,364.5, median = 5,908, Q3 = 8,194.5. Then answer in writing: the two numbers disagree in strength (0.68 vs 0.19) — what does that disagreement tell you about *where* the asymmetry lives in this distribution?

## Exercise 6 — The independent challenge

Write `shape_report(series)` that prints, for any numerical column: mean, median, SD, IQR, moment skewness, excess kurtosis, and a one-line verdict chosen by rules (|skew| > 1 → "strongly skewed — median-first reporting"; 0.5 < |skew| ≤ 1 → "noticeably skewed — median-first"; else "approximately symmetric"). Run it on `price_usd`, `lot_size_sqft`, and `buyer_age`.

## Debugging corner

A teammate's dashboard shows "SD = 0" for satisfaction. Inspect the snippet and diagnose.

```python
# broken_lab5.py
import pandas as pd

df = pd.read_csv("data/real_estate.csv")
sub = df[df["satisfaction"] == df["satisfaction"].max()]   # "the happy buyers"
print(sub["satisfaction"].std())
```

## Completion checklist

- [ ] Deviation table completed; two variances and two SDs by hand
- [ ] n − 1 relative difference computed for V and for prices; sentence written
- [ ] CV computed for V; prices-vs-areas answered
- [ ] Sturges bins computed; three histograms compared; shape named
- [ ] Bowley skewness computed; disagreement interpreted
- [ ] `shape_report` built and run on three columns
- [ ] SD = 0 mystery diagnosed

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Hand variance | arithmetic errors | correct with table | correct unaided, both ddof |
| n − 1 reasoning | recites the rule | quantifies the difference | explains degrees of freedom |
| Bins | arbitrary bins | Sturges + rounding | bins + shape reading |
| Skew interpretation | quotes numbers | compares two skews | localises asymmetry (bulk vs tail) |

---

## Answer Key — Lab 5

**Exercise 1.** Mean = 40/5 = **8**. Deviations: −4, 0, −2, +2, +4 (sum = 0 — the balance-point check). Squared: 16, 0, 4, 4, 16 → sum **40**. Sample variance 40/4 = **10.0**; population variance 40/5 = **8.0**. Sample SD = √10 = **3.1623**; population SD = √8 = **2.8284**.

**Exercise 2.** V: (3.1623 − 2.8284)/2.8284 = **+11.8%**. Prices: (138,816.92 − 138,556.72)/138,556.72 = **+0.19%**. Sentence: with n = 5, one degree of freedom out of five is a fifth of the information, so the correction is material; with n = 267 the single degree of freedom is diluted — the choice matters more for honesty on small samples than for magnitude on large ones.

**Exercise 3.** V: CV = 3.1623/8 = **39.53%** (legal: dollars/units on a ratio scale with positive mean). Prices 36.2% vs areas 22.7% → **prices** are relatively more variable than areas: per dollar, the market varies more than per square foot.

**Exercise 4.** k = ⌈log₂ 267⌉ + 1 = ⌈8.06⌉ + 1 = **9**. Raw width = 13,254/9 ≈ **1,472.67** → round up to **1,500**. With 5 bins the histogram is a lumpy hill; with 40 it is a noisy skyline; with 9–10 bins of 1,500 the right-skewed, single-hump shape with a long right tail reads clearly. Shape: **right-skewed** (consistent with mean 6,504 > median 5,908).

**Exercise 5.** Bowley = (8,194.5 + 4,364.5 − 2×5,908)/(8,194.5 − 4,364.5) = (12,559 − 11,816)/3,830 = 743/3,830 = **+0.194**. The disagreement localises the asymmetry: the central half of lot sizes (between the quartiles) is nearly symmetric (Bowley ≈ 0.19), while the *tails* carry the strong right pull (moment 0.681). Same distribution, different neighbourhoods — that is why the main book reports both.

**Exercise 6.** Reference implementation:

```python
def shape_report(s: pd.Series) -> str:
    q1, q3 = s.quantile(.25), s.quantile(.75)
    skew = s.skew()
    verdict = ("strongly skewed - median-first reporting" if abs(skew) > 1 else
               "noticeably skewed - median-first" if abs(skew) > 0.5 else
               "approximately symmetric")
    print(f"mean {s.mean():,.2f} | median {s.median():,.2f} | SD {s.std():,.2f} | "
          f"IQR {q3-q1:,.2f} | skew {skew:+.3f} | kurt {s.kurt():+.3f}\nverdict: {verdict}")
```

Outputs: `price_usd` → skew +0.722, "noticeably skewed — median-first"; `lot_size_sqft` → skew +0.681, "noticeably skewed — median-first"; `buyer_age` → skew +0.072, "approximately symmetric".

**Debugging corner.** The subset `satisfaction == max` keeps only rows equal to 5 — a column of identical values. The SD of a constant is **0** (every value equals the mean). The dashboard did not find a data problem; it filtered away all variation and then asked about variation. Fix: compute SD on the unfiltered column (0.86), and label the panel "SD among *all* buyers" — panels must state their filter.
