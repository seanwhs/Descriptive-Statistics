# Lab 1 — First Contact: Loading, Classifying and Describing

**Objectives.** Load the real-estate file, classify its columns by type and level of measurement, compute your first sample statistics, and internalise the population/sample discipline that keeps every later claim honest.

**Prerequisites.** Lab 0 complete (environment verified).

**Estimated time.** 60–75 minutes.

## Setup

Work in `stats-practice/scripts/` with `data/real_estate.csv` in place. Create `lab1_answers.md` next to your scripts and jot answers as you go — the answer key at the end of this lab is separated by a rule, so attempt everything first.

## Exercise 1 — Load and verify (guided)

```python
# lab1_load.py
import pandas as pd

df = pd.read_csv("data/real_estate.csv")
print(df.shape)
print(df.columns.tolist())
print(df.head(3).to_string())
```

Confirm the shape, then answer: how many *observations* are there, and what does one row represent?

## Exercise 2 — The sampling sentence (guided)

Write one sentence per pattern that states what this file can and cannot support:

1. "The sample mean price is $383,607, so the average price of all California transactions in those years is $383,607." — Is this sentence correct? What is wrong with it?
2. Rewrite the sentence so a statistician would sign off on it.

## Exercise 3 — Classify ten columns (independent)

Classify each column below as categorical/nominal, categorical/ordinal, numerical/discrete, or numerical/continuous, and name one legal summary and one illegal operation for each:

| Column | Your classification | Legal summary | Illegal operation |
|---|---|---|---|
| `status` | | | |
| `satisfaction` | | | |
| `bedrooms` | | | |
| `price_usd` | | | |
| `year_of_sale` | | | |
| `zip_code` | | | |
| `mortgage` | | | |
| `agent_rating` | | | |
| `buyer_age` | | | |
| `sale_id` | | | |

## Exercise 4 — Three first statistics (independent)

Compute, for the `price_usd` column: the mean, the median, and the share of sales with a mortgage (as a proportion). Then answer: why is the proportion a *mean*, mathematically?

```python
# lab1_stats.py — your turn: fill in the three computations
```

## Exercise 5 — The independent challenge

Take the population versus sample figure from Chapter 1 as a mental model and apply it to a *new* domain: a hospital holds records for all 4,812 patients it treated last year. For each claim below, name the population, the sample (if any), and whether the claim is descriptive or inferential:

1. "Of our 4,812 patients last year, 38% were readmitted within 30 days."
2. "Hospitals nationally see about 38% 30-day readmission."

## Debugging corner

This script was meant to print the share of mortgaged sales. It prints something absurd instead. Diagnose and fix.

```python
# broken_lab1.py
import pandas as pd

df = pd.read_csv("data/real_estate.csv")
df["mortgage"] == "yes"          # share of Yes
share = df["mortgage"].mean()
print(share)
```

## Completion checklist

- [ ] Shape and columns verified
- [ ] Sampling sentence corrected with population/sample language
- [ ] Ten columns classified with reasons
- [ ] Three statistics computed and matched against the key
- [ ] Hospital claims dissected into population/sample/status
- [ ] Debugging fault found and fixed

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Classification | 6+ columns correct | 8+ correct | all 10 with reasons |
| Sampling discipline | vague on sample vs population | correct rewrite | dissects novel domain |
| Statistics | values computed, unexplained | computed + units | computed, explained, sanity-checked |

---

## Answer Key — Lab 1

**Exercise 1.** Shape `(267, 25)`. One row = one recorded transaction (a sale event with its property, sale and buyer attributes). 267 observations.

**Exercise 2.** Sentence 1 is wrong: it reports a *sample* statistic as if it were the *population* parameter. The 267 transactions are (at best) a sample of the wider market; the sentence over-claims. A sign-off version: *"In this sample of 267 transactions, the mean price was $383,607; if the sample fairly represents the market, the market mean is likely close to, but not exactly, that value."* Descriptive statistics reports the sample; inferring the population is a further, explicitly-stated argument.

**Exercise 3.** Reference classifications:

| Column | Classification | Legal summary | Illegal operation |
|---|---|---|---|
| `status` | categorical / nominal | mode, frequency table | mean of the labels |
| `satisfaction` | categorical / ordinal | median, frequency table | mean without caveat; ratios |
| `bedrooms` | numerical / discrete (ratio) | mean, SD | (nothing illegal — but CV is odd on counts) |
| `price_usd` | numerical / continuous (ratio) | everything incl. CV | mean of zip-code-style misuse: none |
| `year_of_sale` | numerical / interval (discrete) | mean, SD, differences | ratios ("2017 is twice 1008.5") |
| `zip_code` | categorical / nominal | mode, counts | mean → 92118.7 nonsense |
| `mortgage` | categorical / nominal (binary) | proportion (= mean of indicator) | treating Yes as 1 more than No |
| `agent_rating` | categorical / ordinal | median, percentiles | SD-based rarity without caveat |
| `buyer_age` | numerical / continuous (ratio) | everything | nothing illegal |
| `sale_id` | categorical / nominal (identifier) | counts only — do not analyse | any summary |

**Exercise 4.** Mean **$383,607**, median **$375,394**, mortgage proportion **0.6217** (62.2%). The proportion is a mean because a Yes/No column *is* a 1/0 indicator, and the average of 1s and 0s equals the fraction of 1s — the bridge between categorical shares and numerical means.

**Exercise 5.** Claim 1: population = the hospital's 4,812 patients last year; sample = the same set (it *is* the population, so no sampling gap); descriptive. Claim 2: population = all patients nationally; sample = this hospital's 4,812; inferential — and only as strong as the argument that one hospital resembles the nation.

**Debugging corner.** Two faults. First, the comparison `df["mortgage"] == "yes"` is computed and discarded — and it would be False for *every* row anyway, because the data uses `"Yes"` with a capital Y. Second, `.mean()` is applied to the *text column* itself, which raises (`TypeError: Could not convert YesNo... to numeric`). The fix:

```python
share = (df["mortgage"] == "Yes").mean()   # 0.6217
print(share)
```

The discarded-comparison line is the classic "forgot to assign" bug; the capitalisation is the classic "exact match required" bug — both live in real codebases everywhere.
