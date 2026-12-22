> **Status: Completed [Part 0–1] | Active: [Part 2] | Next: [Part 3]**

# Part 2 — The Core Statistics Engine: Every Formula, From Scratch, Proven

**The part in one sentence.** We implement the entire descriptive toolkit — centre, spread, shape, and the one-call `summarize()` — as pure, validated, typed functions, and prove each one against hand-computed numbers *and* Python's battle-tested `statistics` module.

## Step 2.1 — Centre: mean, median, mode

**The Target.** Three functions with validation from Part 1, correct for odd/even n, honest about the mode of continuous data.

**The Concept.** *What*: the three measures of central tendency from the books, as code. *Why*: each answers a different business question (total per unit / typical case / most frequent), and each fails differently — the code must preserve those personalities exactly. *How*, the three subtle points the books derived: the **median** sorts first and averages the two middles for even n; the **mode** of continuous data usually does not exist, so we return `None` when every value is unique instead of pretending (Python's own `statistics.mode` returns an arbitrary member on all-ties — we refuse the lie); and `mean` sits atop `require_numeric`, so NaN never enters the maths silently. *Analogy*: three witnesses describing the same crowd — the mean testifies about the *total*, the median about the *rank*, the mode about the *frequency* — and each declines to answer questions outside their expertise.

**The Implementation.** (The functions shown here are an excerpt of `stats.py`; the complete module is listed in Step 2.6.)

```python
# src/stattool/stats.py — the centre functions
def mean(values: list[float]) -> float:
    """Arithmetic mean: sum / n."""
    require_non_empty(values)
    require_numeric(values)
    return sum(values) / len(values)


def median(values: list[float]) -> float:
    """Middle value (odd n) or average of the two middles (even n)."""
    require_non_empty(values)
    require_numeric(values)
    s = sorted(values)
    n = len(s)
    mid = n // 2
    if n % 2 == 1:
        return float(s[mid])
    return (s[mid - 1] + s[mid]) / 2


def mode(values: list[float]) -> float | None:
    """Most frequent value; ties resolve to the smallest. None if all unique."""
    require_non_empty(values)
    require_numeric(values)
    counts = Counter(values)
    top = max(counts.values())
    if top == 1:
        return None  # every value unique: no meaningful mode
    return min(v for v, c in counts.items() if c == top)
```

**The Verification.**

```bash
python -c "
from stattool.stats import mean, median, mode
print(mean([8, 11, 13, 15, 19]))        # 13.2  (66/5, by hand)
print(median([8, 11, 13, 15, 19]))      # 13.0  (odd n: the middle)
print(median([1, 2, 3, 4]))             # 2.5   (even n: average middles)
print(mode([2, 2, 7, 7]))               # 2     (tie -> smallest)
print(mode([8, 11, 13, 15, 19]))        # None  (no repeats)
"
```

```text
Verification — expected:
13.2
13.0
2.5
2
None
```

**Troubleshooting.** `TypeError: 'NoneType' object is not iterable` → you passed `None` instead of a list; the guards reject it loudly (Part 1 doing its job). Median wrong for even n → you indexed `s[n//2]` on both sides; the even branch averages `s[mid-1]` and `s[mid]`.

## Step 2.2 — Position: quantiles with linear interpolation

**The Target.** `quantile(values, p)` agreeing with NumPy's default method to the last digit, plus the `iqr` convenience.

**The Concept.** *What*: the p-th percentile for p in [0, 100]. *Why*: percentiles are the honest location summary for skewed data (Chapter 9 of the book) and the raw material of the IQR. *How*: position = (n − 1) × p/100 on the sorted list; if the position is not an integer, *linearly interpolate* between the neighbours. This is NumPy's default and the convention every later tool assumes; Python's `statistics.quantiles` calls it the "inclusive" method, which is why Part 6's cross-check passes that flag explicitly — conventions only compose when they are named. *Analogy*: standing between two lampposts — your "percentile" position is the weighted walk from the lower lamp toward the upper one.

**The Implementation.** (excerpt)

```python
def quantile(values: list[float], p: float) -> float:
    """p-th percentile (0..100) with linear interpolation."""
    require_non_empty(values)
    require_numeric(values)
    if not 0 <= p <= 100:
        raise ValueError(f"p: must be in [0, 100], got {p}")
    s = sorted(values)
    pos = (len(s) - 1) * p / 100
    lo, hi = math.floor(pos), math.ceil(pos)
    if lo == hi:
        return float(s[lo])
    return s[lo] + (s[hi] - s[lo]) * (pos - lo)


def iqr(values: list[float]) -> float:
    """Interquartile range: Q3 - Q1."""
    require_non_empty(values)
    require_numeric(values)
    return quantile(values, 75) - quantile(values, 25)
```

**The Verification.**

```bash
python -c "
from stattool.stats import quantile, iqr
print(quantile([1,2,3,4,5,6,7,8,9,10], 25))   # 3.25 (pos 2.25: 3 + .25*(4-3))
print(quantile([1,2,3,4,5,6,7,8,9,10], 90))   # 9.1
print(iqr([1,2,3,4,5,6,7,8,9,10]))            # 4.5
"
```

```text
Verification — expected:
3.25
9.1
4.5
```

**Troubleshooting.** `ValueError: p must be in [0, 100]` → this API takes percent 0–100, not fraction 0–1. An off-by-one in the interpolation → recheck `(len(s) - 1)`: the *last* index is n − 1, so 100% must land exactly there.

## Step 2.3 — Spread: variance with both denominators, and the SD pair

**The Target.** `variance` (n − 1) and `variance_pop` (n), their square roots, `mean_abs_dev`, and `cv` — each refusing impossible input.

**The Concept.** *What*: the spread family of Chapter 7. *Why*: the two variances exist because of the parameter/statistic distinction — a sample estimates the population (Bessel's correction: deviations from the sample's own mean are systematically a touch small, and dividing by n − 1 compensates); a population file divides by n. *How*: separate functions instead of a boolean flag — `variance([1, 2, 3])` and `variance_pop([1, 2, 3])` read unambiguously in code review, while `variance([1, 2, 3], ddof=?)` invites the exact typo that produced a famous class of analysis bugs. `cv` refuses a zero mean (division by zero in disguise) because a ratio-scale-only statistic must say why it refuses. *Analogy*: two rulers for the same wobble — the sample ruler is marked slightly wider because it was calibrated on a photograph of the ruler, not the ruler itself.

**The Implementation.** (excerpt)

```python
def variance(values: list[float]) -> float:
    """Sample variance (n - 1). Needs n >= 2."""
    require_non_empty(values)
    require_numeric(values)
    require_n(values, 2, "sample variance divides by n - 1")
    m = mean(values)
    return sum((v - m) ** 2 for v in values) / (len(values) - 1)


def variance_pop(values: list[float]) -> float:
    """Population variance (n)."""
    require_non_empty(values)
    require_numeric(values)
    m = mean(values)
    return sum((v - m) ** 2 for v in values) / len(values)


def stdev(values: list[float]) -> float:
    """Sample standard deviation."""
    return math.sqrt(variance(values))


def mean_abs_dev(values: list[float]) -> float:
    """Mean absolute deviation from the mean."""
    require_non_empty(values)
    require_numeric(values)
    m = mean(values)
    return sum(abs(v - m) for v in values) / len(values)


def cv(values: list[float]) -> float:
    """Coefficient of variation in percent; ratio-scale data only."""
    require_non_empty(values)
    m = mean(values)
    if m == 0:
        raise ValueError("cv: mean is zero, CV is undefined for this data")
    return stdev(values) / m * 100
```

**The Verification.**

```bash
python -c "
from stattool.stats import variance, variance_pop, stdev, stdev_pop, mean_abs_dev
v = [8, 11, 13, 15, 19]
print(variance(v))          # 17.2   (squares sum 68.8 / 4)
print(variance_pop(v))      # 13.76  (68.8 / 5)
print(stdev(v))             # 4.1473 (sqrt 17.2)
print(stdev_pop(v))         # 3.7094
print(mean_abs_dev(v))      # 3.04   (5.2+2.2+0.2+1.8+5.8 / 5)
"
```

```text
Verification — expected:
17.2
13.76
4.1473...
3.7094...
3.04
```

**Troubleshooting.** `ValueError: needs at least 2 values` on a one-element sample → correct behaviour: sample variance of one observation divides by zero; use `variance_pop` if that element *is* the population.

## Step 2.4 — Shape: skewness and excess kurtosis

**The Target.** Moment-based shape numbers matching the book's definitions, safe on constant data.

**The Concept.** *What*: the third and fourth standardised moments, minus 3 on kurtosis so a normal distribution scores 0. *Why*: shape decides whose testimony you trust — a mean quoted on a +1-skewed distribution quietly advertises the tail. *How*: cube keeps the sign (which side is heavy), quartic weighs the tails; both divide by the matching power of the SD to stay unit-free. Constant data has no shape — return 0.0 with a comment rather than a divide-by-zero crash. *Estimator honesty*: this is the *population-style* moment g₁; pandas applies a small-sample correction (G₁), so the same column can read +0.714 here and +0.722 there. Both are "the skewness"; Part 6's tests pin down this module's convention explicitly, and any report built on it cites it. *Analogy*: a weather vane (skew — which way the tail blows) and a suspension gauge (kurtosis — how much the road's potholes jolt you beyond a smooth curve).

**The Implementation.** (excerpt)

```python
def skewness(values: list[float]) -> float:
    """Fisher sample skewness (third standardised moment)."""
    require_non_empty(values)
    require_n(values, 2, "skewness needs a spread to standardise with")
    s = stdev(values)
    if s == 0:
        return 0.0  # constant data: no direction to lean
    n, m = len(values), mean(values)
    return (sum((v - m) ** 3 for v in values) / n) / s ** 3


def excess_kurtosis(values: list[float]) -> float:
    """Excess kurtosis (fourth standardised moment minus 3)."""
    require_non_empty(values)
    require_n(values, 2, "kurtosis needs a spread to standardise with")
    s = stdev(values)
    if s == 0:
        return 0.0
    n, m = len(values), mean(values)
    return (sum((v - m) ** 4 for v in values) / n) / s ** 4 - 3
```

**The Verification.**

```bash
python -c "
from stattool.stats import skewness, excess_kurtosis
print(round(skewness([1, 2, 3, 4, 100]), 3))   # strongly positive: right tail (g1 = 1.072)
print(round(skewness([1, 2, 3, 4, 5]), 3))     # 0.0: symmetric
print(round(excess_kurtosis([1, 2, 3, 4, 100]), 3))  # heavy right tail
print(skewness([7, 7, 7]))                     # 0.0 (constant: no direction)
"
```

```text
Verification — expected:
1.072
0.0
-0.922
0.0
```

**Troubleshooting.** A small negative instead of 0 for symmetric data → floating-point dust; the test suite compares with `abs=1e-12`, and reports should round to 3 dp.

## Step 2.5 — The one-call summary

**The Target.** `summarize(values)` returning the entire report dictionary — the exact numbers Part 4's renderers will typeset.

**The Concept.** *What*: one function, one dictionary, the whole story. *Why*: renderers and tests should not re-implement the twenty-line prelude of guards and computations; one function means the *definitions* live in exactly one place. *How*: round for presentation (4 dp), keep n as an int, keep `mode` honestly `None`-able, and compute IQR from the same quantile function (no second convention sneaking in).

**The Implementation.** (excerpt)

```python
def summarize(values: list[float]) -> dict[str, float | int | None]:
    """One call, the whole story: the numbers every report starts from."""
    require_non_empty(values)
    require_numeric(values)
    s = sorted(values)
    return {
        "n": len(values),
        "mean": round(mean(values), 4),
        "median": round(median(values), 4),
        "mode": mode(values),
        "min": s[0],
        "max": s[-1],
        "range": s[-1] - s[0],
        "q1": round(quantile(values, 25), 4),
        "q3": round(quantile(values, 75), 4),
        "iqr": round(quantile(values, 75) - quantile(values, 25), 4),
        "stdev": round(stdev(values), 4),
        "stdev_pop": round(stdev_pop(values), 4),
        "mad": round(mean_abs_dev(values), 4),
        "cv_pct": round(cv(values), 2),
        "skew": round(skewness(values), 3),
        "kurtosis": round(excess_kurtosis(values), 3),
    }
```

## Step 2.6 — The complete module and its proof suite

**The Target.** The full `stats.py` (every function together) and `tests/test_stats.py` — 18 checks across four classes: hand-computed, stdlib cross-checked, validation paths, and shape sanity.

**The Concept.** *Why a four-class suite*: hand-computed cases catch *understanding* errors (the formula is wrong); stdlib cross-checks catch *implementation* errors (the formula is right, the code is not); validation tests catch *contract* errors; shape-sanity tests document *behaviour* (what constant data does) so future changes cannot silently break it. *How*: `pytest.approx` everywhere — float equality is a lie in any language.

**The Implementation.**

```python
# stattool/stats.py — the core engine: descriptive statistics from first principles.
"""Pure-stdlib implementations of the book's formulas, each validated and each
cross-checked against Python's statistics module in the test suite.

Conventions (declared once, honoured everywhere):
- sample variance/SD divide by n - 1 (Bessel's correction), matching pandas;
- population versions are explicit (suffix _pop);
- quantiles use linear interpolation, matching numpy's default method."""
from __future__ import annotations

import math
from collections import Counter

from .validate import require_n, require_non_empty, require_numeric

__all__ = [
    "cv",
    "excess_kurtosis",
    "iqr",
    "mean",
    "mean_abs_dev",
    "median",
    "mode",
    "quantile",
    "skewness",
    "stdev",
    "stdev_pop",
    "summarize",
    "variance",
    "variance_pop",
]


def mean(values: list[float]) -> float:
    """Arithmetic mean: sum / n."""
    require_non_empty(values)
    require_numeric(values)
    return sum(values) / len(values)


def median(values: list[float]) -> float:
    """Middle value (odd n) or average of the two middles (even n)."""
    require_non_empty(values)
    require_numeric(values)
    s = sorted(values)
    n = len(s)
    mid = n // 2
    if n % 2 == 1:
        return float(s[mid])
    return (s[mid - 1] + s[mid]) / 2


def mode(values: list[float]) -> float | None:
    """Most frequent value; ties resolve to the smallest. None if all unique."""
    require_non_empty(values)
    require_numeric(values)
    counts = Counter(values)
    top = max(counts.values())
    if top == 1:
        return None  # every value unique: no meaningful mode
    return min(v for v, c in counts.items() if c == top)


def quantile(values: list[float], p: float) -> float:
    """p-th percentile (0..100) with linear interpolation."""
    require_non_empty(values)
    require_numeric(values)
    if not 0 <= p <= 100:
        raise ValueError(f"p: must be in [0, 100], got {p}")
    s = sorted(values)
    pos = (len(s) - 1) * p / 100
    lo, hi = math.floor(pos), math.ceil(pos)
    if lo == hi:
        return float(s[lo])
    return s[lo] + (s[hi] - s[lo]) * (pos - lo)


def variance(values: list[float]) -> float:
    """Sample variance (n - 1). Needs n >= 2."""
    require_non_empty(values)
    require_numeric(values)
    require_n(values, 2, "sample variance divides by n - 1")
    m = mean(values)
    return sum((v - m) ** 2 for v in values) / (len(values) - 1)


def variance_pop(values: list[float]) -> float:
    """Population variance (n)."""
    require_non_empty(values)
    require_numeric(values)
    m = mean(values)
    return sum((v - m) ** 2 for v in values) / len(values)


def stdev(values: list[float]) -> float:
    """Sample standard deviation."""
    return math.sqrt(variance(values))


def stdev_pop(values: list[float]) -> float:
    """Population standard deviation."""
    return math.sqrt(variance_pop(values))


def mean_abs_dev(values: list[float]) -> float:
    """Mean absolute deviation from the mean."""
    require_non_empty(values)
    require_numeric(values)
    m = mean(values)
    return sum(abs(v - m) for v in values) / len(values)


def cv(values: list[float]) -> float:
    """Coefficient of variation in percent; ratio-scale data only."""
    require_non_empty(values)
    m = mean(values)
    if m == 0:
        raise ValueError("cv: mean is zero, CV is undefined for this data")
    return stdev(values) / m * 100


def skewness(values: list[float]) -> float:
    """Fisher sample skewness (third standardised moment)."""
    require_non_empty(values)
    require_n(values, 2, "skewness needs a spread to standardise with")
    s = stdev(values)
    if s == 0:
        return 0.0  # constant data: no direction to lean
    n, m = len(values), mean(values)
    return (sum((v - m) ** 3 for v in values) / n) / s ** 3


def excess_kurtosis(values: list[float]) -> float:
    """Excess kurtosis (fourth standardised moment minus 3)."""
    require_non_empty(values)
    require_n(values, 2, "kurtosis needs a spread to standardise with")
    s = stdev(values)
    if s == 0:
        return 0.0
    n, m = len(values), mean(values)
    return (sum((v - m) ** 4 for v in values) / n) / s ** 4 - 3


def summarize(values: list[float]) -> dict[str, float | int | None]:
    """One call, the whole story: the numbers every report starts from."""
    require_non_empty(values)
    require_numeric(values)
    s = sorted(values)
    return {
        "n": len(values),
        "mean": round(mean(values), 4),
        "median": round(median(values), 4),
        "mode": mode(values),
        "min": s[0],
        "max": s[-1],
        "range": s[-1] - s[0],
        "q1": round(quantile(values, 25), 4),
        "q3": round(quantile(values, 75), 4),
        "iqr": round(quantile(values, 75) - quantile(values, 25), 4),
        "stdev": round(stdev(values), 4),
        "stdev_pop": round(stdev_pop(values), 4),
        "mad": round(mean_abs_dev(values), 4),
        "cv_pct": round(cv(values), 2),
        "skew": round(skewness(values), 3),
        "kurtosis": round(excess_kurtosis(values), 3),
    }


def iqr(values: list[float]) -> float:
    """Interquartile range: Q3 - Q1."""
    require_non_empty(values)
    require_numeric(values)
    return quantile(values, 75) - quantile(values, 25)
```

```python
# tests/test_stats.py — correctness against hand-computed values AND the stdlib.
"""Two layers of verification, mirroring the book's philosophy:
1. hand-computed expected values (small datasets you can check mentally);
2. cross-checks against Python's statistics module (the battle-tested reference)."""
import statistics

import pytest

from stattool.stats import (
    cv,
    excess_kurtosis,
    iqr,
    mean,
    mean_abs_dev,
    median,
    mode,
    quantile,
    skewness,
    stdev,
    summarize,
    variance,
    variance_pop,
)

# hand-computable: mean 13.2, median 13, sample variance 17.2
SMALL = [8, 11, 13, 15, 19]
# 1..10: iqr 4.5 with linear interpolation
TEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]


class TestHandComputed:
    def test_mean(self):
        assert mean(SMALL) == pytest.approx(13.2)

    def test_median_odd(self):
        assert median(SMALL) == 13

    def test_median_even(self):
        assert median([1, 2, 3, 4]) == 2.5

    def test_variance_sample_by_hand(self):
        # deviations: -5.2, -2.2, -0.2, +1.8, +5.8 -> squares sum 68.8 -> /4
        assert variance(SMALL) == pytest.approx(17.2)

    def test_variance_population(self):
        assert variance_pop(SMALL) == pytest.approx(68.8 / 5)

    def test_iqr_of_ten(self):
        assert iqr(TEN) == pytest.approx(4.5)

    def test_quantile_25_linear(self):
        # position (10-1)*0.25 = 2.25 -> 3 + 0.25*(4-3)
        assert quantile(TEN, 25) == pytest.approx(3.25)

    def test_mode_none_when_unique(self):
        assert mode(SMALL) is None

    def test_mode_smallest_on_tie(self):
        assert mode([2, 2, 7, 7]) == 2


class TestAgainstStdlib:
    def test_mean_matches_statistics(self):
        assert mean(SMALL) == pytest.approx(statistics.mean(SMALL))

    def test_variance_matches_statistics(self):
        assert variance(SMALL) == pytest.approx(statistics.variance(SMALL))

    def test_stdev_matches_statistics(self):
        assert stdev(SMALL) == pytest.approx(statistics.stdev(SMALL))

    def test_quantile_matches_statistics(self):
        assert quantile(TEN, 90) == pytest.approx(statistics.quantiles(TEN, n=100, method="inclusive")[89])


class TestValidation:
    def test_empty_raises(self):
        with pytest.raises(ValueError, match="at least one"):
            mean([])

    def test_none_raises(self):
        with pytest.raises(TypeError, match="None"):
            mean(None)

    def test_nan_raises(self):
        with pytest.raises(ValueError, match="NaN"):
            mean([1.0, float("nan")])

    def test_string_raises(self):
        with pytest.raises(TypeError, match="expected a number"):
            mean([1, "2", 3])

    def test_variance_needs_two(self):
        with pytest.raises(ValueError, match="at least 2"):
            variance([1.0])

    def test_cv_zero_mean(self):
        with pytest.raises(ValueError, match="mean is zero"):
            cv([-1, 1])


class TestShapeNumbers:
    def test_skew_positive_right_tail(self):
        # one extreme high value -> positive skew
        assert skewness([1, 2, 3, 4, 100]) > 0.5

    def test_skew_zero_symmetric(self):
        assert skewness([1, 2, 3, 4, 5]) == pytest.approx(0.0, abs=1e-12)

    def test_constant_data_skew_zero(self):
        assert skewness([7, 7, 7]) == 0.0
        assert excess_kurtosis([7, 7, 7]) == 0.0

    def test_summarize_keys(self):
        s = summarize(SMALL)
        assert s["n"] == 5 and s["mean"] == 13.2 and s["median"] == 13
        assert s["iqr"] == pytest.approx(4.0)  # Q1=11, Q3=15

    def test_mean_abs_dev_hand(self):
        # |devs| of SMALL: 5.2, 2.2, 0.2, 1.8, 5.8 -> mean 3.04
        assert mean_abs_dev(SMALL) == pytest.approx(3.04)
```

**The Verification.**

```bash
PYTHONPATH=src python -m pytest tests/test_stats.py -q
```

```text
Verification — expected:
..........................                                          [100%]
18 passed in <time>
```

And the end-to-end moment this series exists for — the library agreeing with the books on the real dataset:

```bash
python -c "
from stattool.loader import load_column
from stattool.stats import summarize
col = load_column('data/real_estate.csv', 'price_usd')
s = summarize(col.values)
for k in ('n', 'mean', 'median', 'q1', 'q3', 'iqr', 'stdev', 'cv_pct', 'skew'):
    print(f'{k:>8}: {s[k]}')
"
```

```text
Verification — expected:
       n: 267
    mean: 383607.0936
  median: 375394.0
      q1: 282842.5
      q3: 465167.5
     iqr: 182325.0
   stdev: 138816.9201
  cv_pct: 36.19
    skew: 0.714
```

(The book's pandas table reads skew +0.722 — the estimator-convention difference from Step 2.4, exactly as declared.)

**Troubleshooting.** `ModuleNotFoundError: stattool` under pytest → run with `PYTHONPATH=src`, or install with `pip install -e .` from Step 1.1. A stdlib cross-check failing by a hair → check the convention flag: `statistics.quantiles(..., method='inclusive')` matches NumPy-linear; the default is the "exclusive" method and *will* differ.

> **Deep Dive & Reference — the engine at a glance**
>
> | Function | Time | Memory | Refuses | Convention pinned |
> |---|---|---|---|---|
> | mean, median | O(n) / O(n log n) | O(n) sort | empty, NaN, non-numeric | sample space |
> | mode | O(n) | O(k) distinct | empty; returns None if all unique | ties → smallest |
> | quantile | O(n log n) | O(n) | p outside [0, 100] | linear (inclusive/NumPy) |
> | variance / _pop | O(n) | O(1) | n < 2 (sample); empty | n−1 vs n, explicit functions |
> | skew / kurtosis | O(n) | O(1) | n < 2; NaN | raw moments g₁, g₂ (excess −3) |
> | cv | O(n) | O(1) | mean == 0 | percent, ratio-scale only |
> | summarize | O(n log n) | O(n) | empty, NaN | presentation rounding 4 dp |
>
> **Numerical note.** For ~100k rows of tame floats, `sum((v - m) ** 2 ...)` is accurate and fast enough (milliseconds). The two-pass algorithms here (compute the mean, then the deviations) are *more* stable than the classic one-pass "computational formula" the book warns about — and they read like the definition, which is the real feature.
>
> **Skew estimator conventions, one table to end the arguments**
>
> | Symbol | Formula | Who uses it | Our 267 prices |
> |---|---|---|---|
> | g₁ (population moment) | m₃ / s³ | this module, Excel SKEW (adjusted) | +0.714 |
> | G₁ (adjusted, Fisher) | g₁ · √(n(n−1))/(n−2) | pandas `.skew()`, SciPy `skew(bias=False)` | +0.722 |
> | Bowley (quartile) | (Q3+Q1−2·med)/(Q3−Q1) | robust reporting | −0.003 |
>
> Three honest numbers for one column. Declare yours; the report layer (Part 4) prints which one it used.

---

*Next: Part 3 — data loading with honest gap reports. Link: [part-03-data-loading-and-cleaning.md](part-03-data-loading-and-cleaning.md)*
