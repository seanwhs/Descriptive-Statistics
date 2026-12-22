# Lab 3 — Central Tendency Under Pressure

**Objectives.** Compute mean, median and mode until the formulas feel like reflexes; then break them deliberately — with an injected extreme value — and observe exactly which measures flinch and which hold.

**Prerequisites.** Main book Chapter 6; Labs 0–2.

**Estimated time.** 60 minutes.

## Setup

This lab uses two tiny datasets you can verify with a calculator — that is the point. Small data exposes what big data hides.

## Exercise 1 — By hand first (guided)

Dataset A: `[8, 11, 13, 15, 19]`.

1. Compute the mean by hand. Show the sum, the division, the result.
2. Compute the median by hand (sort, take the middle).
3. What is the mode? (Think before you answer — check for repeats.)
4. Verify all three in Python (`statistics.mean`, `median`, `mode` — note what `mode` does when there are no repeats).

## Exercise 2 — Inject the outlier (guided)

Dataset A′: A plus one fantasy value `[60]`, appended at the end.

1. Recompute the mean of A′ by hand.
2. Recompute the median of A′ by hand (sort all six, average the two middles).
3. Fill the worksheet: which measure moved, by how much, in *relative* terms?

| Measure | A | A′ | Change | Relative change |
|---|---|---|---|---|
| Mean | | | | |
| Median | | | | |

4. One-sentence conclusion about robustness, written for a manager.

## Exercise 3 — Dispersion under the same pressure (independent)

For datasets A and A′ compute the range and the standard deviation (sample, ddof=1). Add rows for range and SD to the worksheet above. Which spread measure is the *most* fragile here, and why (think: how many values does each use)?

## Exercise 4 — Which centre for which question? (independent)

Answer with the measure and one sentence of justification, for our real `price_usd` column (mean $383,607, median $375,394, skew +0.72, five high-end outliers):

1. A relocation brochure: "what does a typical home cost?"
2. A tax authority projecting total revenue from 100k sales.
3. A size-report for an ordinal satisfaction column (1–5).
4. A dashboard tile that must survive a data glitch where one price is entered as $38,360,700.

## Exercise 5 — The trimmed mean bridge (independent)

Compute the 5% trimmed mean and the 10% trimmed mean of `price_usd` (hint: `scipy.stats.trim_mean(prices, 0.05)` or sort-and-slice by hand). Then answer: which trimmed fraction makes the trimmed mean closest to the median, and *why* does trimming close the mean-median gap?

## Exercise 6 — The independent challenge

Build a two-line "centre report" function: `centre_report(series)` that prints the mean with SD, the median with IQR, and *chooses the headline automatically* — median-first if `abs(skew) > 0.5`, mean-first otherwise. Test it on `price_usd` (skewed) and `buyer_age` (symmetric). Headline choice is the deliverable, not the arithmetic.

## Debugging corner

A colleague reports: "the mean satisfaction of our buyers is 3.93, so our buyers are 'satisfied-ish', evenly spread across the scale." Two claims, both shaky. What does the satisfaction frequency table (Chapter 8's summary: skew −0.475, left-skewed) tell you about each claim?

## Completion checklist

- [ ] Dataset A: mean, median, mode by hand and by code
- [ ] A′ outlier experiment completed with worksheet filled
- [ ] Range/SD fragility ranked with reasons
- [ ] Four "which measure" scenarios answered with justification
- [ ] Trimmed means computed; gap-closing explained
- [ ] `centre_report` function built and tested on two columns
- [ ] Debugging corner's two shaky claims diagnosed

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Hand computation | errors in arithmetic | correct with tools | correct unaided |
| Outlier experiment | observed changes | quantified changes | quantified + explained mechanism |
| Measure choice | names a measure | measure + reason | measure + reason + failure mode |
| centre_report | prints numbers | prints + chooses headline | headline rule justified with skew |

---

## Answer Key — Lab 3

**Exercise 1.** Sum 66 → mean **13.2**. Sorted: 8, 11, 13, 15, 19 → median **13**. Mode: no repeats — with distinct continuous-style values there is *no* mode; `statistics.mode([8, 11, 13, 15, 19])` returns 8 in modern Python (first-encountered of the maximal count when all counts tie at 1), which is exactly why for continuous data you use the histogram's peak bin instead of `mode()`.

**Exercise 2.** A′ = [8, 11, 13, 15, 19, 60]: sum 126 → mean **21.0**; sorted middles (13, 15) → median **14.0**. Worksheet: Mean 13.2 → 21.0 (+7.8, **+59%**); Median 13.0 → 14.0 (+1.0, **+7.7%**). Manager sentence: *"One extreme value moved the mean by more than half, but moved the median by less than one unit — report the median when outliers may be present."*

**Exercise 3.** Range: A 11 → A′ 52 (**+373%** — two values, maximally fragile). Sample SD: A **4.147** → A′ **19.463** (**+369%** — every value feeds it, and squares amplify the outlier). Both are fragile here; the SD at least uses all values *fairly*, which is why pairing SD with mean, and IQR with median, matters. The most fragile single measure is the **range**.

**Exercise 4.** 1) **Median** — skewed distribution, brochure describes a typical buyer (median $375,394). 2) **Mean** — revenue is a total, and means add: mean × count = sum ($383,607 × 100,000). 3) **Median** (with the frequency table) — ordinal data; the mean of ranks wears false precision. 4) **Median** (and fix the glitch) — a $38M entry would detonate the mean and the SD; the median survives long enough for the audit trail to catch it.

**Exercise 5.** 5% trimmed mean **$376,260**, 10% trimmed mean **$373,402**; median $375,394. The 5% trim lands nearest the median. Trimming deletes exactly the tail observations that pull the mean toward the skew — with the tails' votes removed, the remaining mean and the middle rank converge.

**Exercise 6.** Reference implementation:

```python
import pandas as pd

def centre_report(s: pd.Series) -> str:
    skew = s.skew()
    line_mean = f"mean {s.mean():,.2f} (SD {s.std():,.2f})"
    line_med  = f"median {s.median():,.2f} (IQR {s.quantile(.75)-s.quantile(.25):,.2f})"
    if abs(skew) > 0.5:
        return f"[median-first, skew {skew:+.2f}]\n{line_med}\n{line_mean}"
    return f"[mean-first, skew {skew:+.2f}]\n{line_mean}\n{line_med}"

df = pd.read_csv("data/real_estate.csv")
print(centre_report(df.price_usd))    # median-first, skew +0.72
print(centre_report(df.buyer_age))    # mean-first,     skew +0.07
```

**Debugging corner.** Claim 1 ("3.93 = satisfied-ish") half-survives: 3.93 on a 1–5 scale is high, but satisfaction is *ordinal* — quoting the mean to two decimals manufactures precision the ranks do not have. Claim 2 ("evenly spread") is flat wrong: the skew is **−0.475 (left-skewed)** — buyers cluster at 4–5 and a tail trails down to 1; the mean sits *below* the median (3.93 vs 4.0) because the unhappy tail drags it. "Evenly spread" would be skew ≈ 0. The frequency table is the honest view for this column.
