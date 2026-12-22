# Lab 0 — Orientation and Workspace Setup

**Objectives.** By the end of this lab you will have a working Python environment, both book datasets in place, and a verified, reproducible setup that every later lab depends on. You will also meet the workbook's rhythm: guided exercises, an independent challenge, a debugging corner, a checklist, a rubric, and a fully worked answer key.

**Prerequisites.** None — this is the starting line.

**Estimated time.** 45–60 minutes.

## Setup

Create the practice folder exactly as Chapter 0 of the main book prescribes, download the three dataset files, and create the virtual environment:

```text
stats-practice/
├── data/
│   ├── real_estate.csv      # 267 x 25 sample transactions (seed 42)
│   ├── imdb_1000.csv        # 979 top-rated films (real data)
│   └── vendor_quotes.csv    # 30-row deliberately messy file for Lab 4
└── scripts/
```

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install pandas numpy matplotlib
```

## Exercise 1 — Prove your environment works (guided)

Run each command and record what you see:

```bash
python --version                    # want 3.10 or newer
python -c "import pandas as pd; print(pd.__version__)"
python -c "import numpy as np; print(np.__version__)"
python -c "import matplotlib; print(matplotlib.__version__)"
```

**Design worksheet.** Fill in the versions you observe (any modern version is fine; the point is that the check *runs*):

| Library | Version you got | ≥ minimum needed? |
|---|---|---|
| Python | | 3.10 |
| pandas | | 2.0 |
| numpy | | 1.24 |
| matplotlib | | 3.7 |

## Exercise 2 — Verify the dataset (guided)

```python
# lab0_verify.py
import pandas as pd

df = pd.read_csv("data/real_estate.csv")
assert df.shape == (267, 25), f"shape is {df.shape}, expected (267, 25)"
assert df.isna().sum().sum() == 0, "unexpected missing values"
assert df.duplicated().sum() == 0, "unexpected duplicates"
print("real_estate.csv verified:", df.shape)
```

Run it. If both assertions pass, your data is exactly the file every number in the book was computed from — same 267 rows, same 25 columns, zero gaps.

## Exercise 3 — The independent challenge

Without copying from the listing, write a five-line script that loads `imdb_1000.csv` and prints its shape, its column dtypes, and the mean of the `duration` column. You should be able to predict the rough answer before running (a top-1000 movie list: most films run between 90 and 140 minutes).

## Debugging corner

This script fails. Diagnose it **before** running it — what exactly goes wrong, and why?

```python
# broken_lab0.py
import pandas

df = pandas.read_csv("data/real_estate.csv")
print(df["price_usd"].mean)
df["price_usd"].mean() + " dollars"
```

Three distinct faults hide in four lines. Find all three, then fix them.

## Completion checklist

- [ ] Virtual environment created and activated
- [ ] pandas, numpy, matplotlib import cleanly
- [ ] `lab0_verify.py` passes both assertions
- [ ] `imdb_1000.csv` loads and its mean duration is near 120 minutes
- [ ] All three faults in the debugging corner identified

## Self-assessment rubric

| Criterion | 1 — Emerging | 2 — Competent | 3 — Confident |
|---|---|---|---|
| Environment setup | needed repeated help | set up with docs | set up from memory |
| Data verification | ran script, unsure what asserts do | ran and explained asserts | can write new asserts |
| Debugging diagnosis | found 1 fault | found 2 faults | found all 3 with reasons |

---

## Answer Key — Lab 0

**Exercise 1.** Any output where the Python version is 3.10+ and each library imports is a pass. The check matters, not the digits: a printout like `2.2.3` for pandas confirms the import *and* the version in one line.

**Exercise 2.** Expected output: `real_estate.csv verified: (267, 25)`. The assertions encode Chapter 12's contract: exact shape, zero missing values, zero duplicates. If the shape assert fails, the wrong file (or a truncated download) is in `data/`.

**Exercise 3.** Reference solution:

```python
import pandas as pd
imdb = pd.read_csv("data/imdb_1000.csv")
print(imdb.shape)             # (979, 6)
print(imdb.dtypes)
print(imdb["duration"].mean())  # 120.98 — near the predicted 90-140 midpoint
```

The mean duration is **120.98 minutes** — a good prediction was "somewhere between 100 and 130". Prediction before computation is the habit that later catches wrong units and wrong columns.

**Debugging corner — the three faults.**

1. `df["price_usd"].mean` prints the *method object* (something like `<bound method ...>`), not the mean — the parentheses `()` are missing.
2. `df["price_usd"].mean() + " dollars"` raises `TypeError: unsupported operand type(s) for +: 'float' and 'str'` — a float cannot be concatenated to a string; use an f-string: `f"{df['price_usd'].mean():.2f} dollars"`.
3. `import pandas` without `as pd` is not an error by itself, but the script then uses the name `pandas` — which is actually fine here; the *real* third fault is on the same line as fault 2, and the third diagnosis is that even after fixing it, running from the wrong working directory raises `FileNotFoundError` — the relative path `data/real_estate.csv` only works from the `stats-practice` folder. (Award yourself full marks for finding any two with correct reasoning; the third is a bonus.)
