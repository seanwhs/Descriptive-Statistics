# Lab 4 — Data Cleaning: The Inspection Ritual and the Cleaning Funnel

**Objectives.** Run the five-command inspection ritual on a deliberately messy file, execute a logged cleaning funnel from 30 raw rows to 25 clean ones, verify the result with assertions, and practice the same ritual on a *real* dataset (IMDB).

**Prerequisites.** Main book Chapter 12; Labs 0–3.

**Estimated time.** 75–90 minutes.

## Setup

This lab's specimen is `data/vendor_quotes.csv` — 30 rows of construction-supplier quotes with seeded faults: 3 business-key duplicates, one missing quantity, one missing region, two missing contacts, one `N/A` price, one negative quantity, three non-ISO dates, and a region in mixed case. Everything you repair must be **logged**; the log is graded, not just the clean file.

## Exercise 1 — Inspect before you clean (guided)

```python
# lab4_inspect.py
import pandas as pd

vq = pd.read_csv("data/vendor_quotes.csv")
print(vq.shape)
print(vq.dtypes)
print(vq.isna().sum())
print("full-row duplicates:", vq.duplicated().sum())
dup_keys = vq.duplicated(subset=["vendor", "item", "unit_price",
                                 "quantity", "region", "quote_date"])
print("business-key duplicates:", vq.loc[dup_keys, "quote_id"].tolist())
print(vq["region"].value_counts(dropna=False))
```

Predict first: why does `unit_price` come back as `object` dtype even though every value looks numeric?

## Exercise 2 — The cleaning funnel (independent)

Implement the funnel as a sequence of **logged** steps (main book Listing 12.2 is your reference, but write it from your own diagnosis of Exercise 1): drop business-key duplicates (keep first), normalise region case, parse dates, coerce prices to numeric and drop the failures, impute the missing quantity with the median *before* the non-positive filter, drop the negative quantity, mark missing contacts as `"unknown"`. Final row count must be **25**. Print the log with row counts after every step.

## Exercise 3 — Assert the contract (guided)

Write the post-clean audit from Chapter 12: after re-reading the cleaned CSV, re-parse the dates, then assert zero duplicates, float price dtype, all quantities positive, regions within {East, West, Central}, dates parsed. All five must pass.

## Exercise 4 — The imputation debate (independent)

Two analysts disagree about the missing quantity in Q-003: one drops the row, one imputes the median. Write three sentences: which choice keeps more information, what each risks, and what *your* pipeline does (and why the log makes either defensible).

## Exercise 5 — The independent challenge: the real-world ritual

Run the full inspection ritual on `data/imdb_1000.csv` (979 rows × 6 columns, real data). Answer:

1. Which column's dtype surprises you, and why? (Look at `actors_list`.)
2. Does `duration` have missing values? Compute mean and median duration.
3. Are there duplicate movie *titles*? Are duplicate titles duplicate *rows*? What is the difference, and what should a duplicate-title row mean for analysis?

## Debugging corner

This cleaner silently corrupts the data. Find the corruption before running it.

```python
# broken_lab4.py
import pandas as pd

vq = pd.read_csv("data/vendor_quotes.csv")
vq = vq.dropna()                                # "remove gaps"
vq["quantity"] = vq["quantity"].fillna(0)       # "fill the rest"
vq = vq.drop_duplicates()                       # "remove repeats"
print(len(vq))
```

## Completion checklist

- [ ] All five inspection commands run with predictions recorded
- [ ] Funnel implemented with a step log; final count 25
- [ ] Five assertions pass on the clean file
- [ ] Imputation debate answered in writing
- [ ] IMDB ritual completed with the three answers
- [ ] Silent-corruption bug in the debugging corner explained

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Inspection | ran commands | ran + interpreted | predicted first, then reconciled |
| Cleaning | got 25 rows, no log | 25 rows with log | log + per-step rationale |
| Auditing | ran asserts | asserts + dtype round-trip note | asserts + contract language |
| Judgment | imputation by instinct | one-sided argument | both sides + decision + logging |

---

## Answer Key — Lab 4

**Exercise 1.** Shape `(30, 8)`. `unit_price` is `object` because at least one value is not a clean number — the `1,204.50` comma in Q-001 forces the whole column to strings (and `N/A` in Q-016 is a second non-numeric). Missing: `unit_price` 1, `quantity` 1, `region` 1, `contact` 2. Full-row duplicates **0**; business-key duplicates **['Q-008', 'Q-014', 'Q-021']** (each repeats an earlier quote's vendor/item/price/quantity/region/date while carrying a different quote ID or contact — duplicates for counting purposes). Region counts: East 11, West 10, Central 7, `west` 1, NaN 1.

**Exercise 2.** Reference funnel (log and counts):

```text
load                       30
drop business-key dupes    27
normalise region case      27
parse dates                27
coerce + drop bad prices   26   (Q-016's N/A gone)
impute median quantity     26   (Q-003 imputed, not dropped)
drop non-positive quantity 25   (Q-019's −5 gone)
mark contacts unknown      25
```

The order matters: imputing the quantity *before* the positivity filter is what keeps the count at 25 — filter-first would turn the NaN into 0 and silently drop the row (24), a bug the main book itself catches and fixes.

**Exercise 3.** All five assertions pass on `vendor_quotes_clean.csv` after `pd.to_datetime` re-parsing. The dtype re-parse is required because CSV is text: saving and re-loading loses the datetime type — hence the assert exists *after* the round trip, not just before saving.

**Exercise 4.** Dropping keeps only fully-observed rows (clean arithmetic, risks bias if missingness correlates with anything real — here we lose a whole East-region steel quote); imputing keeps the row's other five fields at the cost of inventing one plausible value (risks understating spread slightly). This pipeline **imputes the median** — one missing cell does not justify discarding a row — and the log entry `impute median quantity 26` makes the choice reviewable and reversible. Either decision is defensible; an *unlogged* one is not.

**Exercise 5.** 1) `actors_list` is `object` — it stores a Python-list-shaped *string* like `"[u'Tim Robbins', u'Morgan Freeman', ...]"`, not an actual list; parse it only if a question needs actor-level data. 2) `duration` has **no missing values**; mean **120.98 min**, median **117.0 min**. 3) Duplicate titles exist (remakes/reissues share names, e.g. two versions of *The Three Musketeers*); they are **not** duplicate rows — different films with different ratings/durations. A duplicated *row* would be a recording error to drop; a duplicated *title* is two legitimate observations. Always define "duplicate" on the unit of analysis.

**Debugging corner.** `dropna()` deletes every row with *any* gap — here it silently removes 5 of 30 rows (quantity, region, contacts, and the N/A price), then `fillna(0)` runs on a column that no longer has NaNs (dead code — a lie about what the pipeline does), and `drop_duplicates()` without `subset` uses all columns, so a repeat quote with a different contact survives. The pipeline "works" (prints a number) while answering a different question on a different population. The corruption: silent row loss. The fix: targeted, logged operations with an explicit `subset=` and per-step counts.
