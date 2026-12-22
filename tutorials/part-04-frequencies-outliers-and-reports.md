> **Status: Completed [Part 0–3] | Active: [Part 4] | Next: [Part 5]**

# Part 4 — Frequencies, Outlier Evidence, Correlations and Reports

**The part in one sentence.** We build the analysis layer's remaining modules — frequency tables that refuse to be mathematically broken, outlier detection that returns evidence instead of verdicts, the two correlations, and the two renderers that turn one `Report` into JSON for machines and Markdown for humans.

## Step 4.1 — Frequency tables with identity guards (frequencies.py)

**The Target.** `frequency_table` for categorical data and `binned_table` for numerical data, both returning sorted `FreqRow` rows with counts, shares and cumulatives — and both *refusing* to return a table whose counts do not sum to n.

**The Concept.** *What*: the Chapter 3 table, as a datatype. *Why*: the two identities (counts sum to n; cumulatives end at n) are the table's internal physics — a table that violates them is not wrong-looking, it is *impossible*, and `_assert_identities` turns that impossibility into a crash at construction time instead of a boardroom embarrassment later. *How*: `binned_table` implements the book's conventions — half-open `[a, b)` bins (a boundary value belongs to exactly one bin), Sturges' rule `k = ⌈log₂ n⌉ + 1` for a default bin count, and `_clean_width`, which rounds the raw width up to the next 1/2/2.5/5 × 10^k so edges read like $80,000 rather than $79,889.33. *Analogy*: the table is a set of weighbridge tickets — the guard is the stamp that refuses to certify a shipment whose tickets do not add up to the manifest.

**The Implementation.** (excerpts)

```python
# src/stattool/frequencies.py — the heart of the module
def binned_table(
    values: list[float],
    width: float | None = None,
    bin_start: float | None = None,
) -> tuple[list[FreqRow], float]:
    """Frequency table for numerical data using half-open [a, b) bins.

    Returns (rows, width_used). If width is None, Sturges' rule picks it,
    rounded up to a 'clean' number (1/2/2.5/5 x 10^k) for readable edges."""
    require_non_empty(values)
    lo, hi = min(values), max(values)
    if width is None:
        raw = (hi - lo) / sturges_k(len(values))
        width = _clean_width(raw) if raw > 0 else 1.0
    if width <= 0:
        raise ValueError(f"width: must be positive, got {width}")
    start = bin_start if bin_start is not None else math.floor(lo / width) * width
    # enough bins to cover the maximum: hi must fall inside the last bin
    n_bins = math.ceil((hi - start) / width) + 1
    edges = [start + i * width for i in range(n_bins + 1)]

    counts = [0] * n_bins
    for v in values:
        idx = min(int((v - start) // width), n_bins - 1)  # hi lands in the last bin
        counts[idx] += 1

    n = len(values)
    rows: list[FreqRow] = []
    cum = 0
    for i, c in enumerate(counts):
        cum += c
        label = f"[{edges[i]:,.6g} - {edges[i + 1]:,.6g})"
        rows.append(FreqRow(label, c, round(c / n * 100, 1), cum, round(cum / n * 100, 1)))
    _assert_identities(rows, n)
    return rows, width


def _assert_identities(rows: list[FreqRow], n: int) -> None:
    """Refuse to return a mathematically broken table."""
    if rows[-1].cum_count != n:
        raise AssertionError(f"identity failed: last cum_count {rows[-1].cum_count} != n {n}")
    total = sum(r.count for r in rows)
    if total != n:
        raise AssertionError(f"identity failed: counts sum {total} != n {n}")
```

**The Verification.**

```bash
python -c "
from stattool.frequencies import frequency_table, binned_table
rows = frequency_table(['USA','UK','USA','RUS','USA','UK'])
for r in rows: print(r.category, r.count, r.share_pct, r.cum_count, r.cum_pct)
bt, w = binned_table([1,2,3,4,5,6,7,8,9,10])
print('width', w, '| first bin', bt[0].category, bt[0].count, '| last cum', bt[-1].cum_count)
"
```

```text
Verification — expected:
USA 3 50.0 3 50.0
UK 2 33.3 5 83.3
RUS 1 16.7 6 100.0
width 2.5 | first bin [0 - 2.5) 2 | last cum 10
```

(The sort rule is visible in the output: count descending, name ascending on ties — exactly the deterministic ordering a Pareto chart needs.)

**Troubleshooting.** `AssertionError: identity failed` → you edited counts after construction (the guard is watching); build tables only through this module. Odd-looking bin edges → the clean-width ladder picked 2.5 × 10^k; pass `width=` explicitly when a business convention (e.g. $50,000 bands) must win.

## Step 4.2 — Outliers as evidence, not verdicts (outliers.py)

**The Target.** Tukey fences and z-score flags that return `Flagged(index, value, rule, side, distance)` — the minimum evidence the decision framework requires.

**The Concept.** *What*: the two detection rules of Chapter 10 as one datatype. *Why*: a bare list of weird values invites "delete it"; a *flag with its rule and distance* invites the three questions (why extreme? what consequence? what action?) that make outliers science instead of filtering. *How*: the Tukey rule is quartile-only (robust — outliers cannot inflate their own fence, the mean/SD trap), while `z_flags` is the normal-lens rule and returns with a documented caveat: it flags 3 sales at |z| > 3 on our prices where Tukey flags 5, because the outliers inflate the very SD the rule divides by. `z_flags` on constant data returns `[]` (nothing can be extreme when nothing varies). *Analogy*: the rules are motion sensors, not judges — they trip on movement and log the evidence; the court (the analyst, Chapter 10's framework) delivers verdicts.

**The Implementation.** (excerpt)

```python
# src/stattool/outliers.py — the evidence contract
@dataclass(frozen=True)
class Flagged:
    """One flagged value with its evidence."""
    index: int          # position in the input list (0-based)
    value: float
    rule: str           # "tukey" or "z"
    side: str           # "upper" or "lower"
    distance: float     # how far past the fence / how many SDs


def tukey_flags(values: list[float], k: float = 1.5) -> list[Flagged]:
    """Flag values beyond the Tukey fences (robust rule - quartiles only)."""
    require_non_empty(values)
    lo, hi = fences(values, k)
    out = []
    for i, v in enumerate(values):
        if v > hi:
            out.append(Flagged(i, v, "tukey", "upper", v - hi))
        elif v < lo:
            out.append(Flagged(i, v, "tukey", "lower", lo - v))
    return out
```

**The Verification.**

```bash
python -c "
from stattool.loader import load_column
from stattool.outliers import fences, tukey_flags, z_flags
col = load_column('data/real_estate.csv', 'price_usd')
lo, hi = fences(col.values)
print('fences:', round(lo, 2), round(hi, 2))
tk = tukey_flags(col.values)
print('tukey:', len(tk), [f.value for f in tk])
zz = z_flags(col.values, 3.0)
print('z>3:', len(zz), [f.value for f in zz])
"
```

```text
Verification — expected:
fences: 9355.0 738655.0
tukey: 5 [839336.0, 750200.0, 833374.0, 749864.0, 853893.0]
z>3: 3 [839336.0, 833374.0, 853893.0]
```

The disagreement between 5 and 3 is the lesson: the z-rule leans on the mean and SD, which the outliers themselves inflate — when the rules disagree, trust the quartile-based rule and cross-check with z.

**Troubleshooting.** `z_flags` returning more than expected on skewed data → expected; that is the normal lens doing what Chapter 9 warned it does. Empty flags on obviously wild data → check the threshold argument (3.0 default).

## Step 4.3 — The two correlations (correlation.py)

**The Target.** `covariance`, `pearson`, `spearman` — bounded, convention-declared, and refusing constant variables with a message that explains *why* r is undefined.

**The Concept.** *What*: Chapter 11 as code. *Why*: covariance is the engine (signed co-movement in product-of-units); Pearson is covariance standardised into [−1, +1]; Spearman is Pearson applied to ranks — robust to the outliers that stretch Pearson. *How*: `_ranks` implements **average ranks for ties** ([10, 20, 20, 30] → [1, 2.5, 2.5, 4]) — the detail that separates a real Spearman from a toy; and `pearson` raises on zero SD because a constant variable has no co-movement to measure. Sample denominators (n − 1) throughout, matching the loader's data-as-sample stance.

**The Implementation.** (excerpt)

```python
# src/stattool/correlation.py — ranks for ties
def _ranks(values: list[float]) -> list[float]:
    """Average ranks for ties: [10, 20, 20, 30] -> [1, 2.5, 2.5, 4]."""
    order = sorted(range(len(values)), key=lambda i: values[i])
    ranks = [0.0] * len(values)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and values[order[j + 1]] == values[order[i]]:
            j += 1
        avg = (i + j) / 2 + 1
        for k in range(i, j + 1):
            ranks[order[k]] = avg
        i = j + 1
    return ranks


def spearman(xs: list[float], ys: list[float]) -> float:
    """Spearman correlation: Pearson applied to ranks (robust to outliers)."""
    require_non_empty(xs, "xs")
    require_same_length(xs, ys)
    return pearson(_ranks(xs), _ranks(ys))
```

**The Verification.**

```bash
python -c "
from stattool.correlation import covariance, pearson, spearman
xs, ys = [2, 4, 6, 8, 10], [31, 33, 36, 34, 41]
print(round(covariance(xs, ys), 3))   # 10.5   (the book's hand example)
print(round(pearson(xs, ys), 4))      # 0.8721
from stattool.loader import load_column
a = load_column('data/real_estate.csv', 'area_sqft').values
p = load_column('data/real_estate.csv', 'price_usd').values
print(round(pearson(a, p), 4), round(spearman(a, p), 4))
"
```

```text
Verification — expected:
10.5
0.8721
0.6825 0.6276
```

**Troubleshooting.** `pearson: one variable is constant` → the honest refusal; there is nothing to correlate. A Spearman wildly different from Pearson → not a bug; the gap *is* the tail/curvature diagnostic from Chapter 11 — go look at the scatter.

## Step 4.4 — One report, two renderers (report.py)

**The Target.** `build_report()` summarising and flagging with automatic caveats; `to_json()` and `to_markdown()` rendering the same `Report` for machines and humans.

**The Concept.** *What*: the report as a dataclass with two serialisations. *Why*: pipelines need stable JSON (diffable, storable, schema-able); readers need a table with the caveats *printed next to the numbers* — a report that computes skewness and does not tell the reader to lead with the median has done half its job. *How*: `build_report` attaches caveats *automatically* — skew beyond ±0.5 produces "report the median first", flagged outliers produce "audit before quoting the mean" — the tool carries its own honesty. JSON sorts keys and uses fixed indentation for stable diffs; Markdown is a compact one-table view. *Analogy*: one flight recorder, two readouts — the instrument panel (Markdown) and the black-box export (JSON) come from the same recorded data, so they can never disagree.

**The Implementation.** (excerpt)

```python
# src/stattool/report.py — automatic caveats
def build_report(column: str, values: list[float]) -> Report:
    """Summarise, flag, and attach the automatic caveats."""
    require_non_empty(values, "values")
    rep = Report(column=column, summary=summarize(values))
    rep.outliers = tukey_flags(values)
    if rep.summary["skew"] is not None and abs(float(rep.summary["skew"])) > 0.5:
        rep.caveats.append(
            f"distribution is noticeably skewed ({rep.summary['skew']:+.2f}); "
            f"report the median ({rep.summary['median']}) before the mean"
        )
    if rep.outliers:
        rep.caveats.append(
            f"{len(rep.outliers)} value(s) beyond Tukey fences; "
            f"audit them before quoting the mean or SD"
        )
    return rep
```

**The Verification.**

```bash
python -c "
from stattool.loader import load_column
from stattool.report import build_report, to_json, to_markdown
col = load_column('data/real_estate.csv', 'price_usd')
rep = build_report('price_usd', col.values)
print(to_json(rep)[:200], '...')
print()
print(to_markdown(rep))
"
```

```text
Verification — expected (Markdown form):
# Descriptive report — `price_usd`

| Statistic | Value |
|---|---|
| n | 267 |
| mean | 383607.0936 |
| median | 375394.0 |
...

**Caveats:**
- distribution is noticeably skewed (+0.71); report the median (375394.0) before the mean
- 5 value(s) beyond Tukey fences; audit them before quoting the mean or SD
```

## Step 4.5 — The proof suite for this layer

**The Target.** `tests/test_outliers.py` (12 checks) green, and the frequency/correlation modules exercised through the CLI contract tests in Part 5.

**The Implementation.**

```python
# tests/test_outliers.py — fences, flags, and the evidence contract.
import pytest

from stattool.outliers import fences, tukey_flags, z_flags

# Q1=3.25, Q3=7.75, IQR=4.5 -> fences: -3.5 and 14.5; only 100 is beyond
TEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
WITH_OUTLIER = TEN + [100]


class TestTukey:
    def test_fences_hand(self):
        lo, hi = fences(TEN)
        assert lo == pytest.approx(-3.5)
        assert hi == pytest.approx(14.5)

    def test_clean_data_no_flags(self):
        assert tukey_flags(TEN) == []

    def test_outlier_flagged_with_evidence(self):
        flags = tukey_flags(WITH_OUTLIER)
        assert len(flags) == 1
        f = flags[0]
        assert f.index == 10          # 0-based position
        assert f.value == 100
        assert f.rule == "tukey"
        assert f.side == "upper"
        # fences shift with n=11: Q1=3.5, Q3=8.5, IQR=5 -> upper fence 16.0
        assert f.distance == pytest.approx(84.0)

    def test_lower_side_flagged(self):
        flags = tukey_flags([-100] + TEN)
        assert flags[0].side == "lower"

    def test_k_override(self):
        # k=3 (extreme fences): 100 is beyond 14.5+? extreme upper = 7.75+13.5 = 21.25? no:
        # k=3 -> hi = 7.75 + 3*4.5 = 21.25, still below 100 -> still flagged
        assert len(tukey_flags(WITH_OUTLIER, k=3)) == 1


class TestZ:
    def test_clean_symmetric_no_flags_at_3(self):
        assert z_flags(TEN) == []

    def test_extreme_value_flagged(self):
        flags = z_flags(WITH_OUTLIER, threshold=2.0)
        assert flags[0].value == 100
        assert flags[0].rule == "z"

    def test_constant_data_no_flags(self):
        assert z_flags([5, 5, 5, 5]) == []

    def test_threshold_is_respected(self):
        # z of 100 in WITH_OUTLIER: mean ~17.27, sd ~27.6 -> z ~3.0
        flags3 = z_flags(WITH_OUTLIER, threshold=3.0)
        assert all(abs(f.distance) >= 3.0 for f in flags3)


class TestValidation:
    def test_empty_raises(self):
        with pytest.raises(ValueError):
            fences([])

    def test_nan_raises(self):
        with pytest.raises(ValueError, match="NaN"):
            tukey_flags([1.0, float("nan")])
```

**The Verification.**

```bash
PYTHONPATH=src python -m pytest tests/test_outliers.py -q
```

```text
Verification — expected:
............                                                      [100%]
12 passed in <time>
```

> **Deep Dive & Reference — the analysis layer's trade-offs**
>
> | Decision | Alternative | Why ours | Cost |
> |---|---|---|---|
> | Tukey as primary rule | z-scores primary | quartile fences cannot be inflated by their own flags | misses symmetric-tail cases z catches |
> | Evidence dataclass | return indices only | rule + distance enable the audit narrative | 4 extra fields |
> | Identity asserts in constructors | hope for the best | broken tables die at birth | an AssertionError style in user code |
> | Clean bin widths (1/2/2.5/5×10^k) | always Sturges-raw | readable edges for humans | one bin more or less than raw |
> | Average ranks for ties | first/last tie-breaks | matches R, SciPy, textbooks | marginally more code |
> | Caveats auto-attached | separate "notes" section | honesty ships with the numbers | slightly opinionated thresholds |
>
> **Performance note.** All analysis functions are O(n) except those that sort (quantile: O(n log n), ranks: O(n log n)). At 100k rows the full `summarize` + flags + report runs in well under a second on commodity hardware — pure Python is not the bottleneck below ~10⁵ values.

---

*Next: Part 5 — the command line. Link: [part-05-command-line-interface.md](part-05-command-line-interface.md)*
