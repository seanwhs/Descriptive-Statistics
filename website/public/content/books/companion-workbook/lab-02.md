# Lab 2 — Frequency Tables and the Three Categorical Charts

**Objectives.** Build frequency distribution tables from scratch, verify their arithmetic identities, draw bar/pie/Pareto charts with a deliberate purpose, and choose charts the way Chapter 2's chooser does.

**Prerequisites.** Labs 0–1; main book Chapters 2–3.

**Estimated time.** 60 minutes.

## Setup

Same workspace. This lab is table-heavy: for every exercise, attempt by reasoning *first* (predict the output), then run, then reconcile. Predicting is where the learning happens.

## Exercise 1 — Build the country table with your own arithmetic (guided)

Using `value_counts()` and elementary pandas, reproduce Chapter 3's table exactly:

```python
# lab2_freq.py
import pandas as pd

df = pd.read_csv("data/real_estate.csv")
n = len(df)
counts = df["country"].value_counts()
shares = (counts / n * 100).round(1)
cum_counts = counts.cumsum()
cum_shares = (cum_counts / n * 100).round(1)
print(pd.DataFrame({"count": counts, "share": shares,
                    "cum_count": cum_counts, "cum_pct": cum_shares}))
```

Then verify the two identities by hand: counts sum to n? shares sum to 100 (within rounding)?

## Exercise 2 — The status table (independent)

Build the same four-column table for `status` (three categories). Predict before running: which status dominates, and what is its share? Then state the cumulative share after the second row.

## Exercise 3 — Chart chooser drills (independent)

For each scenario, name the single best chart and justify in one sentence (fill the worksheet):

| Scenario | Your chart | Why |
|---|---|---|
| Shares of a 3-category market | | |
| 16 product categories, hunting the vital few | | |
| Satisfaction 1–5 distribution | | |
| Comparing median rent across 6 districts | | |
| Company revenue by quarter, 8 quarters | | |
| A pie chart someone drew with 12 slices | | |

## Exercise 4 — Draw, then critique (independent)

1. Draw the Pareto diagram for `purpose` (bar + cumulative % line) with the Chapter 3 listing, changing only the column name.
2. Read it like a board member: what share of purchases do the top two purposes cover?

## Exercise 5 — The independent challenge

One question, three levels of answer. "Do international buyers behave differently from USA buyers?" — answer with (a) the cross table of `country_group` (USA vs non-USA) × `mortgage`, with row percentages, and (b) one carefully-worded sentence comparing the two financing rates. You will need to create `country_group` first.

## Debugging corner

The intern's Pareto is wrong in a subtle way. Find it.

```python
# broken_lab2.py
import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv("data/real_estate.csv")
counts = df["city"].value_counts()
cum = (counts.cumsum() / len(df) * 100)

fig, ax = plt.subplots()
counts.plot(kind="bar", ax=ax, color="#15857A")
ax2 = ax.twinx()
ax2.plot(sorted(cum), color="#FF6A3B", marker="o")   # sorted for a "nicer" line
ax2.set_ylim(0, 105)
plt.savefig("pareto_city.png", dpi=200)
```

## Completion checklist

- [ ] Country table reproduced with identities verified
- [ ] Status table built with a prediction recorded first
- [ ] Six chart-chooser scenarios answered with reasons
- [ ] Purpose Pareto drawn; top-two share stated
- [ ] International-buyer comparison table + sentence done
- [ ] Sorting fault in the debugging corner diagnosed

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Table mechanics | copied listing wholesale | adapted listing | rebuilt from memory |
| Identities | did not check | checked counts | checked both, caught rounding |
| Chart choice | chart by habit | chart with reasons | chart + anti-pattern callouts |
| Comparison sentence | share numbers dumped | rates compared | rates compared, caveat included |

---

## Answer Key — Lab 2

**Exercise 1.** Table (should match exactly): USA 198 / 74.2%, UK 21 / 7.9% (cum 219 / 82.0%), RUS 19 / 7.1% (cum 238 / 89.1%), IND 17 / 6.4% (cum 255 / 95.5%), AUS 12 / 4.5% (cum 267 / 100.0%). Identities: counts sum to 267 ✓; shares sum to 100.0 with 0.1 rounding wobble (74.2+7.9+7.1+6.4+4.5 = 100.1 — the classic rounding artefact; note it, never "fix" it by editing counts).

**Exercise 2.** Status table: Sold 227 / 85.0%, Pending 28 / 10.5% (cum 255 / 95.5%), Withdrawn 12 / 4.5% (cum 267 / 100.0%). Sold dominates; cumulative share after the second row: **95.5%**.

**Exercise 3.** Reference answers: shares of a 3-category market → **pie** (parts of a whole, few slices); 16 categories hunting the vital few → **Pareto**; satisfaction 1–5 → **ordered bar chart** (ordinal keeps its order; a pie hides it); median rent across 6 districts → **bar chart** (compare magnitudes); revenue by 8 quarters → **line chart** (time is ordered — bars imply unordered categories); a 12-slice pie → **not another pie** — bar or Pareto; the critique sentence: "beyond four slices, angle comparison fails".

**Exercise 4.** Purpose Pareto: Primary Residence 161, Investment 72, Vacation 34; cumulative %: 60.3 → 87.3 → 100. Top two purposes cover **87.3%** of purchases.

**Exercise 5.** Reference solution:

```python
df["country_group"] = (df["country"] == "USA").map({True: "USA", False: "International"})
ct = pd.crosstab(df.country_group, df.mortgage, normalize="index") * 100
print(ct.round(1))
print(pd.crosstab(df.country_group, df.mortgage))
```

Counts: USA 198 (No 74, Yes 124), International 69 (No 27, Yes 42). Row percentages: USA ≈ **37.4% No / 62.6% Yes**; International ≈ **39.1% No / 60.9% Yes**. The sentence: *"Financing rates are nearly identical for domestic and international buyers (62.6% vs 60.9% mortgaged); on this sample, buyer origin shows no meaningful association with financing choice."* The honest finding is a null result — and stating it plainly is the skill.

**Debugging corner.** `sorted(cum)` sorts the *cumulative percentages by value*, decoupling them from the category order on the x-axis — the line no longer corresponds to the bars beneath it, so the "cumulative" reading is nonsense. The fix is `ax2.plot(counts.index, cum, ...)` — plot in the bars' index order (counts is already sorted descending by `value_counts`). A Pareto line must always move *with* the bars.
