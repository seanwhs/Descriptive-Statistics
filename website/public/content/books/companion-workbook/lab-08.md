# Lab 8 — Capstone: A Complete Descriptive Analysis of 979 Films

**Objectives.** Execute the full pipeline — verify, clean, classify, describe, visualise, decide, disclose — on the real IMDB top-1000 dataset, and assemble the deliverable as a one-page summary plus an honest limitations section, exactly as Chapter 13 models for the real-estate data.

**Prerequisites.** All previous labs. This is the final exam of the workbook.

**Estimated time.** 2–3 hours (worth it).

## Setup

Dataset: `data/imdb_1000.csv` — 979 top-rated films, 6 columns: `star_rating` (7.4–9.3), `title`, `content_rating`, `genre`, `duration` (minutes), `actors_list`. The data is real; your analysis should read as if a stakeholder asked: *"What does a top-rated film look like, and where — if anywhere — does length relate to quality?"*

## Exercise 1 — Verify (guided)

Load and run the full inspection ritual. Record: shape, dtypes, missingness, duplicate rows, duplicate titles. Confirm duration's mean (120.98) and median (117.0).

## Exercise 2 — Describe the two headline variables (independent)

For `duration` and `star_rating`, compute: mean, median, SD, IQR, range, skewness, excess kurtosis, and the percentiles P5/P25/P50/P75/P95. Present as a two-row summary table. Then write the one-sentence headline for each (median-first if skewed).

## Exercise 3 — Composition (independent)

1. Build the genre frequency table. What share do the top three genres cover?
2. Build the content-rating table. Which rating dominates, and what does "NOT RATED" (65 films) suggest about the dataset's vintage?

## Exercise 4 — Shape (guided)

Draw the duration histogram (Sturges bins: k = ⌈log₂ 979⌉ + 1 = 11; raw width (242−64)/11 ≈ 16.2 → round to 15 or 20 minutes — justify your pick). Annotate mean and median. Then answer: which tail is longer, and what does the mean-median gap (120.98 vs 117.0) say?

## Exercise 5 — The outlier court, real-data edition (independent)

Apply Tukey fences to duration (Q1 = 102, Q3 = 134). Compute the fences, count the flagged films, and list the five longest. Then deliver verdicts: are epics like *Gone with the Wind* (238 min) errors or genuine? What action do you take, and what does the flagged set's mean duration tell you the fences caught (long epics at one end — and what at the other)?

## Exercise 6 — Relationships (independent)

1. Compute Pearson and Spearman for star_rating vs duration (+0.2271 expected for Pearson).
2. Compute mean runtime and mean rating by genre (groupby). Which genre runs longest (n ≥ 5)? Which has the highest mean rating (n ≥ 5)?
3. Answer the stakeholder's question in three sentences with the r, the group means, and an explicit no-causal-claim sentence.

## Exercise 7 — The one-page summary (the deliverable)

Assemble: (a) a four-panel figure — duration histogram, rating histogram, genre Pareto, runtime-by-genre box plots; (b) five bullet findings, each with its number and its n; (c) a limitations paragraph covering: real data of uncertain vintage (NOT RATED, PASSED eras), top-rated-only selection (no flops to describe), genre self-labeling, and the descriptive-only status of every claim.

## Exercise 8 — Architecture worksheet: the analysis contract

Fill in the contract table that documents *decisions*, not just numbers — the artifact auditors actually read:

| Decision | Your choice | Recorded where |
|---|---|---|
| Unit of analysis | | |
| Duplicate definition | | |
| Outlier rule + action | | |
| Headline centre for skewed columns | | |
| Chart for genre composition | | |
| Causal language policy | | |

## Debugging corner

```python
# broken_lab8.py
import pandas as pd

imdb = pd.read_csv("data/imdb_1000.csv")
print(imdb["genre"].mean())                       # A
print(imdb.sort_values("duration").tail(1))       # B
print(imdb[imdb.duration > 134].star_rating.mean())  # C
```

Line A crashes. Line B works but answers "which film is longest" in a fragile way. Line C runs but has a subtle sampling bug for the question "how do epic films rate?". Diagnose all three.

## Completion checklist

- [ ] Verification ritual on real data completed
- [ ] Two headline summaries with shape numbers
- [ ] Genre + content-rating composition tables
- [ ] Duration histogram with justified bins and mean/median lines
- [ ] Fences computed; flagged set adjudicated with verdicts
- [ ] Relationship answered with r, group means, and causal hygiene
- [ ] One-page summary assembled (figure + findings + limitations)
- [ ] Architecture contract table completed
- [ ] All three debugging diagnoses written

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Pipeline discipline | steps in random order | full order, some logs | full order, logged decisions |
| Shape reading | quotes skew only | skew + mean-median link | skew + tails + reporting impact |
| Verdicts | flags = errors | verdicts, weak evidence | verdicts with domain evidence |
| Final report | numbers only | numbers + chart | one-page package with limitations |

---

## Answer Key — Lab 8

**Exercise 1.** Shape **(979, 6)**. All dtypes: `star_rating` float64, others object except `duration` float64 (in the file it loads as int64 on some pandas versions — either is fine; it *is* numeric). Missing values: **zero**. Duplicate rows: **zero**. Duplicate titles: **four title pairs** (two films each named *The Girl with the Dragon Tattoo*, *True Grit*, *Dracula*, and *Les Misérables*, with different ratings and durations — remakes, not double entries); they are legitimate distinct observations, not recording errors — the unit of analysis is "a film", not "a title".

**Exercise 2.** Reference summary:

| Statistic | duration | star_rating |
|---|---|---|
| mean | 120.98 | 7.89 |
| median | 117.0 | 7.8 |
| SD (sample) | 26.22 | 0.336 |
| IQR | 32.0 | 0.5 |
| range | 178 (64–242) | 1.9 (7.4–9.3) |
| skewness | +1.045 | +0.770 |
| excess kurtosis | +1.736 | +0.404 |
| P5 / P25 / P50 / P75 / P95 | 87 / 102 / 117 / 134 / 170.2 | 7.49 / 7.6 / 7.8 / 8.1 / 8.5 |

(*Percentiles from linear interpolation; verify in code.) Headlines: duration is **strongly right-skewed** (skew > 1, mean 4 minutes above median) → "a typical top film runs about **117 minutes**; the central half spans 102–134"; ratings are mildly right-skewed but on a narrow high band (7.4–9.3 by construction of the dataset) → "typical rating **7.8**, spread tiny (IQR 0.5)".

**Exercise 3.** Genre: Drama 278 (28.4%), Comedy 156 (15.9%), Action 136 (13.9%), Crime 124 (12.7%), Biography 77 (7.9%) — top three cover **58.2%**. Content rating: **R dominates with 460 (47.0%)**, then PG-13 189 (19.3%), PG 123 (12.6%); "NOT RATED" holds 65 films (6.6%) and "PASSED"/"APPROVED"/"UNRATED" another 92 — legacy-era labels indicating the list spans many decades of classification systems.

**Exercise 4.** Either binning is defensible: 15 minutes gives 12 bins (finer, some thin tail bars), 20 minutes gives 9 (cleaner tail, slightly coarser peak). Reference verdict: **20-minute bins** for readability on a skewed distribution with a long tail. The histogram is right-skewed: the right tail (epics) is longer and thinner; mean 120.98 > median 117.0 confirms it numerically — exactly the Chapter 8 signature.

**Exercise 5.** Fences: lower 102 − 1.5×32 = **54**; upper 134 + 1.5×32 = **182**. Flagged: **28 films** — all *upper* (nothing runs under 54 minutes). Five longest: *Hamlet* (242), *Gone with the Wind* (238), *Once Upon a Time in America* (229), *Lagaan: Once Upon a Time in India* (224), *The Ten Commandments* (220). Verdicts: **genuine, keep** — these are celebrated epics; a "data error" reading would be laughable in a court of film history. Action: keep and describe; report median-first. The fenced set is one-sided (long epics only), which itself is a finding: top-rated films rarely risk being *too short*.

**Exercise 6.** 1) Pearson **+0.2271**, Spearman **+0.166**. The 0.06 gap between them is a mild tail hint (a few very long, well-rated epics stretch the Pearson), but both agree the association is weak: longer top-rated films rate only slightly higher. 2) Longest genre (n ≥ 5): **Western, mean 136.7 min** (n = 9); Adventure 134.8 (n = 75) and Biography 131.8 (n = 77) close behind; shortest: **Animation, 96.6 min** (n = 62). Highest mean rating (n ≥ 5): **Western, 8.26** (n = 9 — small n caveat), then Film-Noir 8.03 (n = 3, excluded by the n ≥ 5 rule), Mystery 7.98 (n = 16). 3) Reference answer: *"Top-rated films cluster at 117 minutes (IQR 102–134). Length and rating show a weak positive association (r = +0.23): the longest films are not systematically the best-rated, though Westerns — the longest genre — also carry the highest mean rating on this list (8.26, n = 9, too few to lean on). Nothing here shows length *causes* quality; genre, era and selection effects are unseparated in descriptive data."*

**Exercise 7.** No single right figure — the rubric is completeness: four panels, every group claim with n, every share with its base, limitations naming at least: selection (only top-rated films), vintage (legacy rating labels), self-labeled genre, descriptive-only claims, and the one-sided outlier set kept in analysis.

**Exercise 8.** Reference contract (yours may differ — that is fine if recorded): unit = one film (not one title); duplicate = identical full row (none found; duplicate titles retained); outlier rule = Tukey 1.5×IQR, action = keep & describe (median-first); headline centre = median for duration (skew > 1), median for rating (ordinal-adjacent, narrow band); chart = Pareto for genre composition; causal language = banned — every association sentence carries "moves together", never "causes".

**Debugging corner.** A: `.mean()` on a text column raises `TypeError: Could not convert DramaComedy... to numeric` — genre needs `value_counts()`, not a mean. B: `sort_values(...).tail(1)` answers "longest film" correctly *today* but is fragile: ties return several rows silently, and it recomputes a full sort for one value — `imdb.loc[imdb.duration.idxmax()]` is the explicit, tie-safe idiom. C: `duration > 134` is the *raw* upper quartile boundary, not the Tukey fence (134 + 1.5×32 = 182): the code answers "how do above-median-long films rate", not "how do *epics* rate" — the fence, not the quartile, defines the flagged population. Always derive thresholds from the rule you declared in the architecture contract.
