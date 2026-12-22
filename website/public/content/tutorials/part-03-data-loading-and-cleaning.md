> **Status: Completed [Part 0–2] | Active: [Part 3] | Next: [Part 4]**

# Part 3 — Data Loading and Cleaning: Honest CSV Ingestion

**The part in one sentence.** We build the loader that turns any sane CSV into typed `Column` objects — inferring numeric vs categorical, reporting every skipped cell, enforcing size limits, and never once logging a data value.

## Step 3.1 — The data model: Table and Column dataclasses

**The Target.** Two typed containers — `Column` (a named column of one kind, with a skip report) and `Table` (all columns plus row count) — that make misuse a *type error*, not a silent surprise.

**The Concept.** *What*: dataclasses as the load-bearing data model. *Why*: a raw `dict[str, list]` invites every caller to guess whether values are floats or strings and where the gaps went; a dataclass *declares* the answers (`.kind`, `.values`, `.raw`, `.skipped`) and the type-checker enforces them. *How*: a numeric `Column` keeps floats in `.values`; a categorical one keeps text in `.raw`; both keep `(row_number, text)` pairs in `.skipped` — the evidence trail for the cleaning conversation of the books' Chapter 12. *Analogy*: a classified dossier — every file folder has a label (kind), contents of one type, and a note listing what could not be filed, rather than a drawer of unlabelled mixed papers.

**The Concept, part 2 — the two data errors to design against.** Loading fails in two directions: *crash* (a stray `N/A` kills the run) and *lie* (a silently coerced `None` poisons every later mean). This module refuses both: cells are collected as evidence, never coerced into fake numbers, and the run continues with a *report*. The rule comes straight from the books: **fail loudly on impossibilities, report silently on messiness.**

**The Implementation.** (the containers; the full module is listed in Step 3.4)

```python
# src/stattool/loader.py — the data model
class ColumnError(ValueError):
    """Raised when a file or a named column cannot be resolved or converted."""


@dataclass
class Column:
    """A named, typed column plus a report of every value we had to skip."""
    name: str
    kind: str                      # "numeric" or "categorical"
    values: list[float] = field(default_factory=list)
    raw: list[str] = field(default_factory=list)   # categorical data lives here
    skipped: list[tuple[int, str]] = field(default_factory=list)  # (row#, text)

    @property
    def n(self) -> int:
        return len(self.values if self.kind == "numeric" else self.raw)

    @property
    def n_missing(self) -> int:
        return len(self.skipped)


@dataclass
class Table:
    """A loaded CSV: parsed columns plus the row count, ready for analysis."""
    path: Path
    row_count: int
    columns: dict[str, Column] = field(default_factory=dict)

    def numeric(self, name: str) -> list[float]:
        col = self._get(name)
        if col.kind != "numeric":
            raise ColumnError(
                f"column '{name}' is categorical ({col.n} text values); "
                f"use frequencies.frequency_table on Table.categorical() instead"
            )
        return col.values

    def categorical(self, name: str) -> list[str]:
        col = self._get(name)
        if col.kind != "categorical":
            raise ColumnError(
                f"column '{name}' is numeric; use Table.numeric() for it"
            )
        return col.raw

    def _get(self, name: str) -> Column:
        if name not in self.columns:
            raise ColumnError(
                f"column '{name}' not found in '{self.path.name}'; "
                f"available: {sorted(self.columns)}"
            )
        return self.columns[name]
```

**The Verification.**

```bash
python -c "
from stattool.loader import load_table
t = load_table('data/real_estate.csv')
print(t.row_count, len(t.columns))
print(t.columns['price_usd'].kind, t.columns['price_usd'].n)
print(t.columns['country'].kind, len(t.categorical('country')))
"
```

```text
Verification — expected:
267 25
numeric 267
categorical 267
```

**Troubleshooting.** `ColumnError: column 'X' is numeric; use Table.numeric()` → the API splits access by kind on purpose; the error message tells you the right door.

## Step 3.2 — load_table: limits before reads, headers before trust

**The Target.** A loader that refuses impossible files *before* reading them (size limit, missing file), validates the header (duplicates), and logs counts — never values.

**The Concept.** *What*: the ingestion boundary. *Why*: three classic production failures die here. The 10 GB "little CSV" that eats the machine — stopped by `max_file_bytes` checked via `stat().st_size` *before* any read. The duplicated header (`price,price`) that makes half your column references ambiguous — stopped by the header uniqueness check. The log-file leak where someone logs the rows they loaded — stopped by policy: this module logs **counts and names only** (`loaded real_estate.csv: 267 rows, 25 columns`), because CSV columns routinely carry personally identifying or commercially sensitive values. *How*: `Settings` supplies the limit (injectable, Part 1), so tests can construct a tiny limit and watch the refusal happen. *Analogy*: customs — check the declared weight and the manifest before opening any container, and never photocopy the contents into your report.

**The Implementation.** (excerpt)

```python
def load_table(path: str | Path, settings: Settings | None = None) -> Table:
    """Load a CSV, parse every column, report gaps. Values are never logged."""
    settings = settings or Settings()
    p = Path(path)
    if not p.is_file():
        raise FileNotFoundError(f"csv file not found: '{p}' (working dir: {Path.cwd()})")
    size = p.stat().st_size
    if size > settings.max_file_bytes:
        raise ColumnError(
            f"file '{p.name}' is {size:,} bytes, above the {settings.max_file_bytes:,} limit; "
            f"raise Settings.max_file_bytes if this file is genuinely needed"
        )

    with open(p, encoding=settings.encoding, newline="") as f:
        reader = csv.reader(f, delimiter=settings.delimiter)
        rows = list(reader)
    if len(rows) < 2:
        raise ColumnError(f"'{p.name}' needs a header row plus at least one data row")
    header = [h.strip() for h in rows[0]]
    if len(header) != len(set(header)):
        raise ColumnError(f"'{p.name}' has duplicate column names in the header")

    body = rows[1:]
    logger.info("loaded %s: %d rows, %d columns", p.name, len(body), len(header))
    columns: dict[str, Column] = {}
    for i, name in enumerate(header):
        col = _parse_column(name, [r[i] if i < len(r) else "" for r in body])
        if col.kind == "numeric" and col.n_missing:
            logger.info("column '%s': %d/%d values skipped (non-numeric or empty)",
                        name, col.n_missing, len(body))
        columns[name] = col
    return Table(path=p, row_count=len(body), columns=columns)
```

**The Verification.**

```bash
python -c "
from stattool.config import Settings
from stattool.loader import load_table, ColumnError
try:
    load_table('no/such/file.csv')
except FileNotFoundError as e:
    print('FileNotFoundError:', str(e)[:60], '...')
tiny = Settings(max_file_bytes=10)
try:
    load_table('data/real_estate.csv', tiny)
except ColumnError as e:
    print('ColumnError:', str(e)[:60], '...')
"
```

```text
Verification — expected:
FileNotFoundError: csv file not found: 'no/such/file.csv' (worki...
ColumnError: file 'real_estate.csv' is 37,640 bytes, above the ...
```

**Troubleshooting.** `UnicodeDecodeError` → pass `Settings(encoding='latin-1')` (or fix the file); never silently replace bytes — a mis-decoded value is a lie. Ragged rows (short rows) are handled by the `i < len(r)` guard in `load_table`: missing trailing cells become empty strings and flow into the skip report like any other gap.

## Step 3.3 — Type inference: the 50% rule

**The Target.** `_parse_column` deciding numeric-vs-categorical with one readable rule, tolerating thousands separators, and reporting every skip.

**The Concept.** *What*: type inference as declared policy. *Why*: every loader has *some* rule; the disaster is an implicit one (`df.convert_objects` surprises of history). Ours: **a column is numeric only when at least half of its non-empty cells parse as floats.** One deliberate number, written down, testable. *How*: strip, drop empties to the skip list, strip thousands commas (`'1,204.50'` → `1204.50` — a real-world necessity of exports), try `float()`, collect failures with row numbers. `N/A`, `unknown`, `-` all become evidence, not exceptions. *Analogy*: a bouncer with a stated dress code — half the guests must meet it or the whole party changes venues (to categorical), and everyone turned away gets a written note with their name on it.

**The Implementation.** (excerpt)

```python
def _parse_column(name: str, raw_values: list[str]) -> Column:
    """Try numeric first; if most cells fail, keep the column as categorical.

    The 50% rule: a column is numeric only when at least half its non-empty
    cells parse as floats. 'N/A', 'unknown' and '1,204.50' behaviour is
    decided here, once, instead of surprising every later caller."""
    values: list[float] = []
    skipped: list[tuple[int, str]] = []
    non_empty = 0
    for row_no, raw in enumerate(raw_values, start=2):  # row 1 is the header
        text = raw.strip()
        if text == "":
            skipped.append((row_no, ""))
            continue
        non_empty += 1
        try:
            values.append(float(text.replace(",", "")))  # tolerate '1,204.50'
        except ValueError:
            skipped.append((row_no, text))

    numeric_share = len(values) / non_empty if non_empty else 0.0
    if non_empty and numeric_share >= 0.5:
        return Column(name=name, kind="numeric", values=values, skipped=skipped)
    cats = [t.strip() for t in raw_values if t.strip() != ""]
    return Column(name=name, kind="categorical", raw=cats, skipped=skipped)
```

**The Verification.**

```bash
python -c "
from stattool.loader import _parse_column
col = _parse_column('unit_price', ['1,204.50', 'N/A', '9.6'])
print(col.kind, col.values, [s for _, s in col.skipped])
col2 = _parse_column('region', ['East', 'west', 'East'])
print(col2.kind, col2.raw)
"
```

```text
Verification — expected:
numeric [1204.5, 9.6] ['N/A']
categorical ['East', 'west', 'East']
```

## Step 3.4 — The complete module and its proof suite

**The Target.** The full `loader.py` and `tests/test_loader.py` — 13 checks covering loading, inference, and every error surface.

**The Concept.** *Why these tests*: each fixture CSV in the suite encodes one real-world pathology (quoted thousands separators, mixed types, duplicate headers, header-only files, oversized files) — the suite is a museum of the failures the module was built to handle, and any regression reopens a labeled exhibit.

**The Implementation.**

```python
# stattool/loader.py — CSV loading with type inference and honest gap reporting.
"""The loader's contract:
- never crash on a messy cell: collect problems, report them, decide;
- never log file contents (row values may be sensitive) - log counts only;
- enforce a size limit BEFORE reading (refuse absurd files early);
- return typed dataclasses, so callers cannot misuse a column by accident."""
from __future__ import annotations

import csv
from dataclasses import dataclass, field
from pathlib import Path

from .config import Settings
from .logging_setup import get_logger

logger = get_logger()


class ColumnError(ValueError):
    """Raised when a file or a named column cannot be resolved or converted."""


@dataclass
class Column:
    """A named, typed column plus a report of every value we had to skip."""
    name: str
    kind: str                      # "numeric" or "categorical"
    values: list[float] = field(default_factory=list)
    raw: list[str] = field(default_factory=list)   # categorical data lives here
    skipped: list[tuple[int, str]] = field(default_factory=list)  # (row#, text)

    @property
    def n(self) -> int:
        return len(self.values if self.kind == "numeric" else self.raw)

    @property
    def n_missing(self) -> int:
        return len(self.skipped)


@dataclass
class Table:
    """A loaded CSV: parsed columns plus the row count, ready for analysis."""
    path: Path
    row_count: int
    columns: dict[str, Column] = field(default_factory=dict)

    def numeric(self, name: str) -> list[float]:
        col = self._get(name)
        if col.kind != "numeric":
            raise ColumnError(
                f"column '{name}' is categorical ({col.n} text values); "
                f"use frequencies.frequency_table on Table.categorical() instead"
            )
        return col.values

    def categorical(self, name: str) -> list[str]:
        col = self._get(name)
        if col.kind != "categorical":
            raise ColumnError(
                f"column '{name}' is numeric; use Table.numeric() for it"
            )
        return col.raw

    def _get(self, name: str) -> Column:
        if name not in self.columns:
            raise ColumnError(
                f"column '{name}' not found in '{self.path.name}'; "
                f"available: {sorted(self.columns)}"
            )
        return self.columns[name]


def load_table(path: str | Path, settings: Settings | None = None) -> Table:
    """Load a CSV, parse every column, report gaps. Values are never logged."""
    settings = settings or Settings()
    p = Path(path)
    if not p.is_file():
        raise FileNotFoundError(f"csv file not found: '{p}' (working dir: {Path.cwd()})")
    size = p.stat().st_size
    if size > settings.max_file_bytes:
        raise ColumnError(
            f"file '{p.name}' is {size:,} bytes, above the {settings.max_file_bytes:,} limit; "
            f"raise Settings.max_file_bytes if this file is genuinely needed"
        )

    with open(p, encoding=settings.encoding, newline="") as f:
        reader = csv.reader(f, delimiter=settings.delimiter)
        rows = list(reader)
    if len(rows) < 2:
        raise ColumnError(f"'{p.name}' needs a header row plus at least one data row")
    header = [h.strip() for h in rows[0]]
    if len(header) != len(set(header)):
        raise ColumnError(f"'{p.name}' has duplicate column names in the header")

    body = rows[1:]
    logger.info("loaded %s: %d rows, %d columns", p.name, len(body), len(header))
    columns: dict[str, Column] = {}
    for i, name in enumerate(header):
        col = _parse_column(name, [r[i] if i < len(r) else "" for r in body])
        if col.kind == "numeric" and col.n_missing:
            logger.info("column '%s': %d/%d values skipped (non-numeric or empty)",
                        name, col.n_missing, len(body))
        columns[name] = col
    return Table(path=p, row_count=len(body), columns=columns)


def load_column(path: str | Path, column_name: str, settings: Settings | None = None) -> Column:
    """Load one column by name; the error lists what is available instead."""
    table = load_table(path, settings)
    col = table._get(column_name)
    if col.kind == "numeric" and col.n == 0:
        raise ColumnError(
            f"column '{column_name}' contains no numeric values; "
            f"treat it as categorical instead"
        )
    return col


def _parse_column(name: str, raw_values: list[str]) -> Column:
    """Try numeric first; if most cells fail, keep the column as categorical.

    The 50% rule: a column is numeric only when at least half its non-empty
    cells parse as floats. 'N/A', 'unknown' and '1,204.50' behaviour is
    decided here, once, instead of surprising every later caller."""
    values: list[float] = []
    skipped: list[tuple[int, str]] = []
    non_empty = 0
    for row_no, raw in enumerate(raw_values, start=2):  # row 1 is the header
        text = raw.strip()
        if text == "":
            skipped.append((row_no, ""))
            continue
        non_empty += 1
        try:
            values.append(float(text.replace(",", "")))  # tolerate '1,204.50'
        except ValueError:
            skipped.append((row_no, text))

    numeric_share = len(values) / non_empty if non_empty else 0.0
    if non_empty and numeric_share >= 0.5:
        return Column(name=name, kind="numeric", values=values, skipped=skipped)
    cats = [t.strip() for t in raw_values if t.strip() != ""]
    return Column(name=name, kind="categorical", raw=cats, skipped=skipped)
```

```python
# tests/test_loader.py — loading, type inference, gap reporting, hard limits.
import pytest

from stattool.config import Settings
from stattool.loader import ColumnError, load_column, load_table

GOOD_CSV = "name,price,qty\nA,1.5,10\nB,2.5,20\nC,3.5,\nD,4.5,40\n"
MESSY_CSV = "item,unit_price\nBeam,\"1,204.50\"\nPanel,N/A\nCable,9.6\n"
CAT_CSV = "id,region,flag\n1,East,yes\n2,west,yes\n3,East,no\n"


@pytest.fixture()
def files(tmp_path):
    (tmp_path / "good.csv").write_text(GOOD_CSV, encoding="utf-8")
    (tmp_path / "messy.csv").write_text(MESSY_CSV, encoding="utf-8")
    (tmp_path / "cat.csv").write_text(CAT_CSV, encoding="utf-8")
    (tmp_path / "empty.csv").write_text("col\n", encoding="utf-8")
    (tmp_path / "dupes.csv").write_text("a,a\n1,2\n", encoding="utf-8")
    return tmp_path


class TestLoading:
    def test_shape_and_rows(self, files):
        t = load_table(files / "good.csv")
        assert t.row_count == 4 and set(t.columns) == {"name", "price", "qty"}

    def test_numeric_values(self, files):
        assert load_column(files / "good.csv", "price").values == [1.5, 2.5, 3.5, 4.5]

    def test_gap_reported_not_hidden(self, files):
        col = load_column(files / "good.csv", "qty")
        assert col.values == [10.0, 20.0, 40.0]
        assert col.n_missing == 1
        assert col.skipped[0][0] == 4  # row 4 (1-based, header = row 1)


class TestTypeInference:
    def test_comma_thousands(self, files):
        # '1,204.50' parses as 1204.5; 'N/A' is reported, never faked
        col = load_column(files / "messy.csv", "unit_price")
        assert col.values == [1204.5, 9.6]
        assert any("N/A" in s for _, s in col.skipped)

    def test_mixed_column_stays_numeric_with_skips(self, files):
        col = load_column(files / "messy.csv", "unit_price")
        assert col.kind == "numeric"
        assert any("N/A" in s for _, s in col.skipped)

    def test_categorical_column(self, files):
        t = load_table(files / "cat.csv")
        assert t.columns["region"].kind == "categorical"
        assert t.categorical("region") == ["East", "west", "East"]

    def test_numeric_method_refuses_categorical(self, files):
        t = load_table(files / "cat.csv")
        with pytest.raises(ColumnError, match="categorical"):
            t.numeric("region")


class TestErrors:
    def test_missing_file(self):
        with pytest.raises(FileNotFoundError, match="not found"):
            load_table("no/such/file.csv")

    def test_unknown_column_lists_alternatives(self, files):
        with pytest.raises(ColumnError, match="available"):
            load_column(files / "good.csv", "nope")

    def test_header_only_file(self, files):
        with pytest.raises(ColumnError, match="header row plus"):
            load_table(files / "empty.csv")

    def test_duplicate_headers(self, files):
        with pytest.raises(ColumnError, match="duplicate column"):
            load_table(files / "dupes.csv")

    def test_size_limit(self, tmp_path):
        big = tmp_path / "big.csv"
        big.write_text("x\n1\n" + "1\n" * 200_000, encoding="utf-8")
        tiny_settings = Settings(max_file_bytes=10)
        with pytest.raises(ColumnError, match="above the"):
            load_table(big, tiny_settings)

    def test_injectable_settings_no_env_reads(self, tmp_path):
        (tmp_path / "x.csv").write_text("x\n1\n2\n", encoding="utf-8")
        s = Settings(delimiter=",")
        assert load_column(tmp_path / "x.csv", "x", s).values == [1.0, 2.0]
```

**The Verification.**

```bash
PYTHONPATH=src python -m pytest tests/test_loader.py -q
```

```text
Verification — expected:
.............                                                      [100%]
13 passed in <time>
```

**Troubleshooting.** `assert col.skipped[0][0] == 4` failing → row numbers are 1-based *including* the header (header is row 1); the empty `qty` in test row 3 of the fixture CSV is file row 4. `test_size_limit` failing on a fast machine → the fixture writes 200k rows; make the `Settings.max_file_bytes` smaller, not the file bigger.

> **Deep Dive & Reference — loading decisions and their costs**
>
> | Decision | Alternatives | Why ours | Cost |
> |---|---|---|---|
> | 50% numeric threshold | all-or-nothing parsing; per-cell types | one rule, one test, no ambiguity | a 60%-numeric column becomes categorical |
> | Skip + report (collect) | raise on first bad cell; coerce to NaN | run continues; evidence preserved | caller must check `skipped` |
> | Comma stripping in floats | locale-aware parsing | covers the 95% export case in one line | '1.204,50' (EU) mis-parses — declared limitation |
> | Size limit before read | stream-parse | fail in microseconds, not minutes | giant *legitimate* files need the limit raised |
> | Never log values | log samples for debugging | secrets stay out of logs | debugging uses your own test fixtures |
> | Dataclasses over dicts | plain dicts | typed access, discoverable API | a little more code |
>
> **Encoding note.** UTF-8 is the default and the recommendation. If a file must be latin-1, set it in `Settings` — and note it in the report, because a re-encoded join between a UTF-8 and a latin-1 column of names will silently compare wrong strings.

---

*Next: Part 4 — frequencies, outlier evidence, correlations and the two report renderers. Link: [part-04-frequencies-outliers-and-reports.md](part-04-frequencies-outliers-and-reports.md)*
