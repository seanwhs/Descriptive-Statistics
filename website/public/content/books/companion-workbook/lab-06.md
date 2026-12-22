# Lab 6 — Percentiles, Z-Scores and the Outlier Court

**Objectives.** Convert values to ranks and to standard-deviation units, apply both outlier rules to the price and area columns, and run the four-action decision framework on every flagged row — with the audit language Chapter 10 demands.

**Prerequisites.** Main book Chapters 9–10; Labs 0–5.

**Estimated time.** 75 minutes.

## Setup

You are the analyst; every flagged row is a defendant. The rules nominate candidates; *you* deliver the verdict. Reference numbers: price mean $383,607, sample SD $138,817; area mean 1,720.63, sample SD 390.58; buyer age mean 41.79, sample SD 10.06.

## Exercise 1 — Percentile lookups, both directions (guided)

1. From the price percentiles (P5 = 190,896; P25 = 282,843; P50 = 375,394; P75 = 465,168; P90 = 567,578; P95 = 632,512), answer: a $500k budget sits above which percentile?
2. Compute the percentile *rank* of the sale priced $632,512 (count of values ≤ it, over n, × 100) in code and confirm it matches P95.
3. For `buyer_age`, find the age at P90 (the "older than 90% of buyers" age) and the age at P10.

## Exercise 2 — Z-scores, by formula (guided)

Compute by hand (then verify in code):

1. z of a $522,424 sale (one SD above the mean — check you get ≈ +1.0).
2. z of a $244,790 sale.
3. z of the oldest buyer (72) and the youngest buyer (24) on the age column.

## Exercise 3 — Normal-lens cross-check (independent)

Compute the share of prices within ±1 SD and ±3 SD of the mean (values: 182/267 and 264/267). Compare to the 68-95-99.7 rule. Which band fits theory, and which band carries *more* extreme values than theory predicts? Name the three sales beyond z = 3.

## Exercise 4 — The outlier court (independent)

Fill the court worksheet for BOTH rules on BOTH columns:

| Column | Rule | Fence/threshold | # flagged | Sale IDs |
|---|---|---|---|---|
| price | Tukey 1.5×IQR | | | |
| price | \|z\| > 3 | | | |
| area | Tukey 1.5×IQR | | | |
| area | \|z\| > 3 | | | |

Then, for each flagged price row, write the verdict line in Chapter 10's format: *"Sale N: $X, Type, City — [genuine/data error/unknown]; action: [keep / separate / fix / investigate]; because …"* Use the row's other columns (property_type, city, area) as evidence.

![Figure L6.1 — The outlier at the party: the mean walks toward every point, the median stays with the crowd.](comics/cartoon-outlier-party.png)

## Exercise 5 — What the outliers do to the numbers (independent)

Compute mean, median, and sample SD of price with all rows, and with the Tukey-flagged rows removed. Fill the table and answer: which statistic moves most, and what reporting change does that motivate?

| Statistic | All rows | Without outliers | Change |
|---|---|---|---|
| Mean | | | |
| Median | | | |
| SD | | | |

## Exercise 6 — The independent challenge

Write `outlier_audit(df, column)` that returns a DataFrame of flagged rows (Tukey rule) with columns: sale identifier, value, z-score, fence violated (upper/lower), and one *automatic* evidence field — the row's rank of `area_sqft` among all rows (a proxy for "big house?"). Print the audit for price. Your function must refuse to run on a column with fewer than 10 values (fail loudly, Chapter 12 style).

## Debugging corner

```python
# broken_lab6.py
import pandas as pd

df = pd.read_csv("data/real_estate.csv")
z = (df["price_usd"] - df["price_usd"].mean()) / df["price_usd"].std(ddof=0)
outliers = df[z.abs() > 3]
print(len(outliers), "outliers by z>3 (population SD)")
```

The teammate says "I get fewer outliers than the book — so the book is wrong." Diagnose the real cause.

## Completion checklist

- [ ] Percentile lookups both directions correct
- [ ] Four z-scores by hand matched code
- [ ] 68-95-99.7 cross-check with the three beyond-3σ sales named
- [ ] Court worksheet filled for 4 rule/column combinations
- [ ] Verdict lines written for every flagged row
- [ ] Before/after table completed with reporting conclusion
- [ ] `outlier_audit` function built with the loud failure
- [ ] ddof diagnosis written

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Percentiles | reads tables | reads + computes ranks | uses both directions fluently |
| Z-scores | formula errors | correct by hand | correct + normal-lens caveat |
| Verdicts | flags without verdicts | verdicts, thin evidence | verdicts with row evidence |
| Rule choice | uses one rule blindly | knows both | knows when they disagree and why |

---

## Answer Key — Lab 6

**Exercise 1.** 1) $500,000 sits between P75 ($465,168) and P90 ($567,578) — above the 75th percentile, in the top quarter of the market. 2) Rank of 632,512 = 254/267 ≈ **95.1%** ≈ P95 (the small gap is interpolation; `quantile` uses linear interpolation between order statistics). 3) Age P90 = **55**, P10 = **27** — "older than 90% of buyers" means 55 or above.

**Exercise 2.** 1) (522,424 − 383,607)/138,817 = **+1.00**. 2) (244,790 − 383,607)/138,817 = **−1.00**. 3) Age: (72 − 41.79)/10.06 = **+3.00**; (24 − 41.79)/10.06 = **−1.77**. The oldest buyer is three SDs above the age mean — unusual by the normal lens, though age's near-symmetric shape (skew +0.07) makes the lens fair here.

**Exercise 3.** Within ±1 SD: 182/267 = **68.2%** vs theory 68% — textbook. Within ±3 SD: 264/267 = **98.9%** vs theory 99.7% — *more* beyond-3σ values than theory predicts. The three sales beyond z = 3: **sale 247 ($853,893, z = +3.39)**, **sale 17 ($839,336, z = +3.28)**, **sale 118 ($833,374, z = +3.24)**.

**Exercise 4.** Court worksheet:

| Column | Rule | Threshold | # flagged | Sale IDs |
|---|---|---|---|---|
| price | Tukey | upper $738,655 | 5 | 17, 69, 118, 186, 247 |
| price | \|z\| > 3 | 3.0 | 3 | 17, 118, 247 |
| area | Tukey | upper 2,684.75 sq ft | 3 | 186, 191, 247 |
| area | \|z\| > 3 | 3.0 | 1 | 247 |

Reference verdict lines (price rows): *Sale 17: $839,336, Multi-Family, Los Angeles — genuine (Multi-Family is the priciest type, LA the priciest city; area 2,621 is itself large); action: keep and describe; because removal would misdescribe the luxury segment the client invests in.* *Sale 69: $750,200, Multi-Family, LA — genuine; keep.* *Sale 118: $833,374, Single Family, San Jose — genuine; keep (San Jose's median $478,902 is the highest in the file).* *Sale 186: $749,864, Single Family, LA — genuine; keep.* *Sale 247: $853,893, Single Family, San Jose — genuine; keep and report separately as the file's maximum; because it is extreme on both price and area (z +3.39 and +3.15) it is a pattern, not an error.* The disagreement between the rules (5 vs 3 on price) is expected: the z-rule uses the mean/SD, which the outliers themselves inflate — Tukey's quartile fences do not.

**Exercise 5.** All rows: mean $383,607, median $375,394, SD $138,817. Without the five Tukey rows: mean **$381,204** (−0.6%), median **$369,843** (−1.5%), SD **$120,827** (−13.0%). The **SD moves most** — the outliers' leverage is on spread. Reporting change: quote median + IQR as the headline (robust), give mean ± SD as secondary, and say so explicitly.

**Exercise 6.** Reference implementation:

```python
def outlier_audit(df: pd.DataFrame, column: str) -> pd.DataFrame:
    if len(df) < 10:
        raise ValueError("outlier_audit: need >= 10 rows for fences to mean anything")
    s = df[column]
    q1, q3 = s.quantile(.25), s.quantile(.75)
    hi, lo = q3 + 1.5*(q3-q1), q1 - 1.5*(q3-q1)
    z = (s - s.mean()) / s.std()
    flagged = df[(s > hi) | (s < lo)].copy()
    flagged["z"] = z[flagged.index]
    flagged["fence"] = ["upper" if v > hi else "lower" for v in flagged[column]]
    flagged["area_rank"] = flagged["area_sqft"].rank(ascending=False)
    idcol = "sale_id" if "sale_id" in flagged.columns else flagged.index
    return flagged[[c for c in (["sale_id"] if "sale_id" in flagged.columns else []) +
                    [column, "z", "fence", "area_rank"]]

print(outlier_audit(pd.read_csv("data/real_estate.csv"), "price_usd"))
```

All five flagged prices show strong area ranks (top ~20) — the automatic evidence confirms "expensive *and* big", the pattern-not-error conclusion.

**Debugging corner.** The teammate used `ddof=0` (population SD, 138,556.72) where the book uses `ddof=1` (sample SD, 138,816.92). A slightly smaller denominator lowers every z-score — sales 17 and 118 (z = +3.28 and +3.24 under ddof=1) slip just under 3.0, leaving only sale 247. Nothing is "wrong"; the two runs used different estimators. Chapter 7's rule exists precisely for this: **declare ddof in code** (`std(ddof=1)` for samples) and never compare z-tables computed under different conventions.
