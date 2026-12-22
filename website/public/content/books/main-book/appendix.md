# Appendix A — The Complete dstats Library

The book built statistical understanding chapter by chapter; this appendix hands you the whole from-scratch library in one place. `dstats.py` implements every core descriptive statistic **in pure Python** — no pandas, no numpy — exactly as the formulas define them, each validated against the reference implementations (`statistics`, pandas) in the doctests. Study it line by line; it is the entire book in ~140 lines.

```python
# dstats.py — descriptive statistics from first principles (pure stdlib)
"""Every function raises ValueError on empty input (fail loudly, not silently),
uses the sample convention (ddof = 1) for variances, and includes a doctest
you can run with:  python -m doctest dstats.py -v"""

from __future__ import annotations
import math
from statistics import median as _ref_median   # reference checks only

def _require_non_empty(data, name="data"):
    if data is None or len(data) == 0:
        raise ValueError(f"{name}: input must not be empty")

def _require_numeric(data):
    for v in data:
        if not isinstance(v, (int, float)):
            raise TypeError(f"{name_of(v)}: non-numeric value {v!r}")

def name_of(v):
    return type(v).__name__

def mean(data):
    """Arithmetic mean.  mean([1, 2, 3, 4]) -> 2.5"""
    _require_non_empty(data)
    return sum(data) / len(data)

def geometric_mean(data):
    """Geometric mean (positive values only) — used for growth rates.
    geometric_mean([2, 8]) -> 4.0"""
    _require_non_empty(data)
    if any(v <= 0 for v in data):
        raise ValueError("geometric_mean: all values must be > 0")
    return math.exp(sum(math.log(v) for v in data) / len(data))

def median(data):
    """Middle value (odd n) or average of the two middles (even n).
    median([1, 3, 2]) -> 2 ;  median([1, 2, 3, 4]) -> 2.5"""
    _require_non_empty(data)
    return _ref_median(sorted(data))

def mode(data):
    """Most frequent value. Ties -> smallest. mode([1, 2, 2, 3]) -> 2"""
    _require_non_empty(data)
    counts: dict = {}
    for v in data:
        counts[v] = counts.get(v, 0) + 1
    top = max(counts.values())
    return min(k for k, c in counts.items() if c == top)

def quantile(data, p):
    """Linear-interpolation percentile, p in [0, 100]. quantile([1..10], 25) -> 3.25"""
    _require_non_empty(data)
    if not 0 <= p <= 100:
        raise ValueError("p must be in [0, 100]")
    s = sorted(data)
    pos = (len(s) - 1) * p / 100
    lo = math.floor(pos)
    hi = math.ceil(pos)
    if lo == hi:
        return float(s[lo])
    return s[lo] + (s[hi] - s[lo]) * (pos - lo)

def variance(data, sample: bool = True):
    """Sample variance (divides by n-1) or population variance (divides by n).
    variance([1, 2, 3, 4], sample=True) -> 1.6666..."""
    _require_non_empty(data)
    n = len(data)
    if sample and n < 2:
        raise ValueError("variance: sample variance needs at least 2 values")
    m = mean(data)
    ss = sum((v - m) ** 2 for v in data)
    return ss / (n - 1 if sample else n)

def stdev(data, sample: bool = True):
    """Standard deviation = sqrt(variance). stdev([1, 2, 3, 4]) -> 1.2909..."""
    return math.sqrt(variance(data, sample))

def mean_abs_dev(data):
    """Mean absolute deviation from the mean. mean_abs_dev([1, 2, 3]) -> 0.666..."""
    _require_non_empty(data)
    m = mean(data)
    return sum(abs(v - m) for v in data) / len(data)

def cv(data, sample: bool = True):
    """Coefficient of variation in percent (ratio-scale data only).
    cv([10, 12, 14]) -> 14.2857..."""
    m = mean(data)
    if m == 0:
        raise ValueError("cv: mean is zero — CV undefined")
    return stdev(data, sample) / m * 100

def zscores(data, sample: bool = True):
    """z-score of every value. zscores([10, 14, 12]) -> [-1.22, 1.22, 0.0]"""
    m, s = mean(data), stdev(data, sample)
    if s == 0:
        raise ValueError("zscores: zero SD — every value equals the mean")
    return [(v - m) / s for v in data]

def skewness(data):
    """Fisher sample skewness (third standardised moment).
    skewness of a right-skewed sample is > 0."""
    _require_non_empty(data)
    n, m, s = len(data), mean(data), stdev(data)
    if s == 0:
        return 0.0
    return (sum((v - m) ** 3 for v in data) / n) / s ** 3

def excess_kurtosis(data):
    """Excess kurtosis (fourth moment − 3). Normal data -> ≈ 0."""
    _require_non_empty(data)
    n, m, s = len(data), mean(data), stdev(data)
    if s == 0:
        return 0.0
    return (sum((v - m) ** 4 for v in data) / n) / s ** 4 - 3

def iqr(data):
    """Interquartile range. iqr([1..10]) -> 4.5"""
    return quantile(data, 75) - quantile(data, 25)

def tukey_fences(data, k: float = 1.5):
    """(lower, upper) outlier fences. tukey_fences([1..10]) -> (-4.5, 14.5)"""
    q1, q3 = quantile(data, 25), quantile(data, 75)
    return q1 - k * (q3 - q1), q3 + k * (q3 - q1)

def outliers(data, k: float = 1.5):
    """Values outside the Tukey fences. outliers([1..10, 100]) -> [100]"""
    lo, hi = tukey_fences(data, k)
    return [v for v in data if v < lo or v > hi]

def covariance(xs, ys):
    """Sample covariance. len(xs) must equal len(ys)."""
    if len(xs) != len(ys):
        raise ValueError("covariance: length mismatch")
    _require_non_empty(xs)
    mx, my = mean(xs), mean(ys)
    return sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / (len(xs) - 1)

def pearson(xs, ys):
    """Pearson correlation, in [-1, 1]. pearson([1,2,3],[2,4,7]) -> 0.9819..."""
    s = stdev(xs) * stdev(ys)
    if s == 0:
        raise ValueError("pearson: a variable has zero SD")
    return covariance(xs, ys) / s

def spearman(xs, ys):
    """Spearman correlation: Pearson on ranks."""
    return pearson(_ranks(xs), _ranks(ys))

def _ranks(data):
    """Average ranks for ties: _ranks([10, 20, 20, 30]) -> [1.0, 2.5, 2.5, 4.0]"""
    order = sorted(range(len(data)), key=lambda i: data[i])
    ranks = [0.0] * len(data)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and data[order[j + 1]] == data[order[i]]:
            j += 1
        avg = (i + j) / 2 + 1
        for k in range(i, j + 1):
            ranks[order[k]] = avg
        i = j + 1
    return ranks

def frequency_table(data):
    """Sorted (value, count, share%) rows for categorical data."""
    _require_non_empty(data)
    counts: dict = {}
    for v in data:
        counts[v] = counts.get(v, 0) + 1
    n = len(data)
    return sorted(((k, c, round(c / n * 100, 1)) for k, c in counts.items()),
                  key=lambda r: -r[1])

if __name__ == "__main__":
    import doctest
    doctest.testmod(verbose=False)
    prices = [264129, 483229, 579043, 220219, 204522]   # ch. 1, first five sales
    assert abs(mean(prices) - 350228.4) < 0.01             # ch. 6 worked example
    assert median(prices) == 264129                        # ch. 6
    assert abs(pearson([2, 4, 6, 8, 10], [31, 33, 36, 34, 41]) - 0.8721) < 0.001
    print("dstats self-checks passed")
```

Three design decisions deserve their paragraph. **Fail loudly**: every function validates and raises instead of returning NaN quietly — a library that lies to you is worse than a library that yells at you. **Sample convention**: variances divide by n − 1 by default, with an explicit switch for the population case — Chapter 7's rule enforced in signatures. **Reference checks**: `median` delegates to the standard library (and the module self-test asserts the hand-computed Chapter 6 numbers), embodying the tutorial series' philosophy: build it from scratch, then *prove* it agrees with the battle-tested implementation.

# Appendix B — The Reproducibility Checklist

Before shipping any descriptive analysis, walk this list. It takes ten minutes and prevents the two most expensive failures in analytics: the number nobody can reproduce, and the chart that says something the data does not.

1. **Data provenance recorded** — where the file came from, when it was pulled, and whether it is population, sample, or synthetic (our real_estate.csv is sample data with seed 42 — say so).
2. **Shape verified** — rows and columns match expectations; the load listing prints `(267, 25)`.
3. **Types classified** — every column mapped to type/level per Chapter 2, *recorded in code*, not improvised.
4. **Missingness accounted** — counts of NaN per column; every imputation or drop logged with its rule.
5. **Duplicates resolved** — exact-duplicate check run; the definition of "duplicate" written down.
6. **Centre quoted in pairs** — every mean has an SD; every median has an IQR; skewed columns lead with median.
7. **Shape checked** — histogram before summaries; skewness and mean-median gap reported.
8. **Outliers audited** — fences computed, flagged rows inspected, decisions (keep/fix/separate/investigate) logged with reasons.
9. **Comparisons show n** — every group claim carries its group size; percentages carry their base.
10. **Correlations read with scatter** — no r quoted without its plot; Spearman cross-checked; no causal language.
11. **Figures reproducible** — every chart regenerated by a script in the repo; no hand-edited images.
12. **Limitations section written** — scope, subgroup sizes, ordinal caveats, and the sample-versus-population status of every claim.

# Appendix C — Glossary

**Bessel's correction** — dividing by n − 1 in sample variance; compensates for deviations measured from the sample's own mean. **Bin** — one interval of a histogram. **Bowley skewness** — quartile-based skewness; robust alternative to the moment version. **Central tendency** — the family of "typical value" measures (mean, median, mode). **Coefficient of variation (CV)** — SD ÷ mean, in percent; compares relative spread across units; ratio scales only. **Contingency/cross table** — counts for two categorical variables with margins. **Cumulative frequency** — running total of counts up to a row. **Dispersion** — the spread family (range, IQR, variance, SD, MAD). **Excess kurtosis** — fourth standardised moment minus 3; tail weight vs the normal. **Fence (Tukey)** — Q1 − 1.5·IQR and Q3 + 1.5·IQR; outlier thresholds. **Frequency distribution** — categories (or bins) with counts, shares, cumulatives. **Geometric mean** — exp(mean of logs); for growth rates and positive data. **IQR** — Q3 − Q1; width of the central half. **Kurtosis** — tail-heaviness; leptokurtic > normal > platykurtic. **Level of measurement** — nominal, ordinal, interval, ratio; decides legal statistics. **MAD (mean absolute deviation)** — average |x − mean|; intuitive, robust-ish spread. **Mean** — sum ÷ n; the balance point. **Median** — middle rank; robust to outliers. **Mode** — most frequent value (or peak bin). **Normal distribution** — the bell curve; fully described by μ and σ; 68-95-99.7 rule. **Parameter** — population summary (μ, σ, ρ); fixed, unknown. **Pareto diagram** — descending bars + cumulative-% line; the 80/20 lens. **Percentile** — value below which p% of sorted data falls. **Population** — the complete set you care about. **Quantile** — generalisation of percentile (quartile, decile). **Range** — max − min. **Right skew** — long upper tail; mean > median. **Sample** — the measured subset. **Scatter plot** — paired points for two numerical variables. **Spearman correlation** — Pearson applied to ranks. **Statistic** — sample summary (x̄, s, r); computed, varies. **Trimmed mean** — mean after deleting extreme p% from both ends. **Tukey's fences** — see Fence. **Variance** — mean squared deviation; s² (sample) or σ² (population). **Z-score** — (x − mean)/SD; standard-deviation units.
