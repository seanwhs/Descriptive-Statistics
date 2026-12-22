> **Status: Completed [Part 0] | Active: [Part 1] | Next: [Part 2]**

# Part 1 — Project Setup: Typed Config, Structured Logging, Fail-Loud Validation

**The part in one sentence.** We turn an empty directory into an importable package whose configuration is typed, whose logging is structured and secret-safe, and whose validation helpers fail with messages a human can act on — the three foundations every later module stands on.

## Step 1.1 — The package skeleton and pyproject

**The Target.** `python -c "import stattool; print(stattool.__version__)"` works from any directory, and the package is installable (`pip install -e .`) with a `stattool` command that will appear in Part 5.

**The Concept.** *What*: a `src` layout — package code under `src/stattool/`, tests outside the package. *Why*: the src layout prevents the classic accident where tests import the package from the working directory instead of the installed copy — your tests then pass on your machine and fail in CI because they never tested the packaged artifact. With `src/`, the package can only be imported after installation, so tests always exercise what users get. *Analogy*: a bakery tasting pastries from the *shipping box*, not from the oven tray — you test what the customer receives.

**The Implementation.**

```toml
# pyproject.toml
[build-system]
requires = ["setuptools>=68"]
build-backend = "setuptools.build_meta"

[project]
name = "stattool"
version = "1.0.0"
description = "Descriptive statistics from first principles - stdlib-only, tested, honest."
readme = "README.md"
requires-python = ">=3.10"
license = { text = "MIT" }
authors = [{ name = "Sean Wong" }]
dependencies = []            # the entire point: zero runtime dependencies

[project.optional-dependencies]
dev = ["pytest>=8.0", "ruff>=0.4", "mypy>=1.8"]

[project.scripts]
stattool = "stattool.cli:main"   # the CLI entry point (born in Part 5)

[tool.setuptools.packages.find]
where = ["src"]

[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-q"

[tool.ruff]
line-length = 100
target-version = "py310"

[tool.mypy]
python_version = "3.10"
strict = true
```

```python
# stattool/__init__.py — public API surface.
"""stattool: descriptive statistics from first principles, stdlib-only.

The public API is deliberately small: the book's statistics, honest loaders,
outlier evidence, correlations, and two report renderers."""

from .config import Settings
from .correlation import covariance, pearson, spearman
from .frequencies import FreqRow, binned_table, frequency_table, sturges_k
from .loader import Column, ColumnError, Table, load_column, load_table
from .outliers import Flagged, fences, tukey_flags, z_flags
from .report import Report, build_report, to_json, to_markdown
from .stats import (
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
    stdev_pop,
    summarize,
    variance,
    variance_pop,
)

__all__ = [
    "Column",
    "ColumnError",
    "Flagged",
    "FreqRow",
    "Report",
    "Settings",
    "Table",
    "binned_table",
    "build_report",
    "covariance",
    "cv",
    "excess_kurtosis",
    "fences",
    "frequency_table",
    "iqr",
    "load_column",
    "load_table",
    "mean",
    "mean_abs_dev",
    "median",
    "mode",
    "pearson",
    "quantile",
    "skewness",
    "spearman",
    "stdev",
    "stdev_pop",
    "sturges_k",
    "summarize",
    "to_json",
    "to_markdown",
    "tukey_flags",
    "variance",
    "variance_pop",
    "z_flags",
]

__version__ = "1.0.0"
```

**The Verification.**

```bash
pip install -e .                    # editable install: code changes apply instantly
python -c "import stattool; print(stattool.__version__)"
```

```text
Verification — expected:
1.0.0
```

**Troubleshooting.** `ModuleNotFoundError: stattool` → you forgot `pip install -e .`, or you created the package folder without the `src/` level. `error: Directory 'src' is not a package` → `src/stattool/__init__.py` is missing.

## Step 1.2 — Typed configuration with config.py

**The Target.** One `Settings` object that every module receives (never a pile of globals), constructible from environment variables in the app *and* from explicit values in tests.

**The Concept.** *What*: a frozen dataclass carrying paths and limits. *Why*: configuration that arrives as bare strings and module-level constants spreads secret assumptions across the codebase; a single typed object makes the valid-range conversation explicit (there *is* a file-size limit, here it is, tests can override it). `frozen=True` makes settings immutable — no function can quietly "fix" a path mid-run. *How*: `Settings.load(env)` reads environment variables with safe defaults; because `env` is injectable, tests never touch the real process environment — a small design choice that eliminates an entire class of flaky tests. *When not*: a tiny single-file script needs none of this; this module earns its keep the moment two modules share configuration.

**The Implementation.**

```python
# stattool/config.py — typed configuration with fail-loud defaults.
"""Configuration is a dataclass, not a pile of globals: one object to
construct, one object to test, one source of truth for paths and limits."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

MAX_FILE_BYTES = 64 * 1024 * 1024  # refuse to load anything bigger than 64 MB
MAX_COLUMNS = 500                  # refuse absurd wide files early


@dataclass(frozen=True)
class Settings:
    """Immutable runtime settings. Construct with Settings.load() in apps,
    or directly with explicit values in tests (no hidden environment reads)."""

    data_dir: Path = Path("data")
    output_dir: Path = Path("out")
    delimiter: str = ","
    encoding: str = "utf-8"
    max_file_bytes: int = MAX_FILE_BYTES
    log_level: str = "INFO"

    @classmethod
    def load(cls, env: dict[str, str] | None = None) -> Settings:
        """Build settings from environment variables with safe defaults.

        env is injectable so tests never touch the real process environment.
        We never log the raw values of these variables: configuration values
        can carry secrets (tokens, connection strings) by accident."""
        env = dict(os.environ if env is None else env)
        return cls(
            data_dir=Path(env.get("STATTOOL_DATA_DIR", "data")),
            output_dir=Path(env.get("STATTOOL_OUTPUT_DIR", "out")),
            delimiter=env.get("STATTOOL_DELIMITER", ","),
            encoding=env.get("STATTOOL_ENCODING", "utf-8"),
            log_level=env.get("STATTOOL_LOG_LEVEL", "INFO"),
        )

    def ensure_output_dir(self) -> Path:
        """Create the output directory on demand; return it for chaining."""
        self.output_dir.mkdir(parents=True, exist_ok=True)
        return self.output_dir
```

**The Verification.**

```bash
python -c "
from stattool.config import Settings
s = Settings()
print(s.data_dir, s.max_file_bytes)
t = Settings.load(env={'STATTOOL_DATA_DIR': '/tmp/x'})
print(t.data_dir)
"
```

```text
Verification — expected:
data 67108864
/tmp/x
```

**Troubleshooting.** If `load` reads real environment variables in tests, you called `Settings()` instead of `Settings.load(env={...})` — or your test accidentally imported the app's singleton instead of constructing its own.

## Step 1.3 — Structured, secret-safe logging with logging_setup.py

**The Target.** One `stattool` logger writing compact, timestamped lines to stderr; a `redact()` helper; a `rebind_stderr()` utility for stream redirections; and absolutely no configuration of Python's root logger.

**The Concept.** *What*: opinionated logging setup. *Why*, in three rules. Rule 1 — **logs go to stderr, data goes to stdout**: Part 5's `--json` output must survive redirection into another program, so logs can never share stdout. Rule 2 — **one package logger, never the root logger**: libraries that call `logging.basicConfig()` hijack the *application's* logging; a well-behaved library configures only itself. Rule 3 — **values are not logs**: file contents, tokens and connection strings are secrets; the loader in Part 3 logs counts (`267/267 values skipped`), never the values, and `redact()` exists for the rare string that must appear. *How*: the handler is created once and rebindable — `rebind_stderr()` re-points the handler at the *current* `sys.stderr`, which is exactly what a daemon does after closing inherited streams, and what pytest's capture does to every test in Part 6. *Analogy*: logging is the ship's logbook — you record course and speed (counts, decisions), never the cargo manifest (values).

**The Implementation.**

```python
# stattool/logging_setup.py — one logger, structured, secret-safe.
"""Logging policy:
- one root logger for the package, named 'stattool';
- console handler with a compact human format;
- a helper redact() for values that must never reach a log line
  (file contents, tokens, connection strings);
- never configure the ROOT logger (that belongs to the application)."""
from __future__ import annotations

import logging
import sys

_FORMAT = "%(asctime)s %(levelname)-7s %(name)s: %(message)s"
_datefmt = "%H:%M:%S"


def get_logger(name: str = "stattool") -> logging.Logger:
    """Return the package logger, configured exactly once."""
    logger = logging.getLogger(name)
    if not logger.handlers:
        handler = logging.StreamHandler(sys.stderr)
        handler.setFormatter(logging.Formatter(_FORMAT, datefmt=_datefmt))
        logger.addHandler(handler)
        logger.setLevel(logging.INFO)
        logger.propagate = False  # keep the app's root logger clean
    return logger


def set_level(level: str) -> None:
    """Adjust verbosity at runtime (CLI flag --verbose uses this)."""
    get_logger().setLevel(getattr(logging, level.upper(), logging.INFO))


def rebind_stderr() -> None:
    """Re-point the console handler at the *current* sys.stderr.

    Needed after stream redirections (daemonisation, piped output) and under
    pytest's capsys, which swaps sys.stderr after import time. The old stream
    may already be closed, so flush and swap defensively."""
    for h in get_logger().handlers:
        if not isinstance(h, logging.StreamHandler):
            continue
        try:
            h.flush()
        except (ValueError, OSError):
            pass  # previous stream is closed: nothing to flush
        try:
            h.setStream(sys.stderr)
        except (ValueError, OSError):
            h.stream = sys.stderr  # last resort: swap without flushing


def redact(value: str, keep: int = 2) -> str:
    """Show only the first `keep` characters of a sensitive value.

    >>> redact("super-secret-token")
    'su***'
    """
    if not value:
        return "***"
    return value[:keep] + "***"
```

**The Verification.**

```bash
python -c "
from stattool.logging_setup import get_logger, redact
log = get_logger()
log.info('startup ok')
log.info('token %s -> redacted %s', 'abc123', redact('abc123'))
"
```

```text
Verification — expected (on stderr):
HH:MM:SS INFO    stattool: startup ok
HH:MM:SS INFO    stattool: token abc123 -> redacted su***
```

**Troubleshooting.** Duplicate log lines → you configured both the package logger and the root logger; keep `propagate = False`. Nothing appears → you are piping stdout and looking there; logs go to stderr.

## Step 1.4 — Fail-loud validation with validate.py

**The Target.** Four guard functions every public function will call before computing anything: `require_non_empty`, `require_numeric`, `require_n`, `require_same_length`.

**The Concept.** *What*: input validation as a first-class module. *Why*: a statistics function that silently accepts garbage produces silently wrong numbers — the one failure mode this tool must never have. The contract: raise `TypeError` for wrong *types* (a string in a number list), `ValueError` for wrong *values* (NaN, empty, too short), and make every message name the argument, the index, and what good input looks like. *How*: `require_numeric` also rejects `bool` — because in Python `True` *is* an `int`, and `[True, False, True]` would otherwise quietly compute a "mean" of 0.67; catching that at the guard keeps the maths pure. *Analogy*: airport security — check the passport (type) and the visa (value) before boarding; nobody wants to discover the problem at 30,000 feet, mid-computation.

**The Implementation.**

```python
# stattool/validate.py — fail loudly, with messages a human can act on.
"""Every public stattool function validates its inputs before computing.
Rules of the house:
- raise ValueError (data problems) or TypeError (type problems);
- the message names the argument, the problem, and what good input looks like;
- no silent NaN or None return values from bad input."""
from __future__ import annotations

import math
from collections.abc import Sequence
from numbers import Real


def require_non_empty(values: Sequence[object], name: str = "values") -> None:
    if values is None:
        raise TypeError(f"{name}: expected a list of numbers, got None")
    if len(values) == 0:
        raise ValueError(f"{name}: must contain at least one value (got an empty list)")


def require_numeric(values: list[float], name: str = "values") -> None:
    for i, v in enumerate(values):
        if isinstance(v, bool) or not isinstance(v, Real):
            raise TypeError(
                f"{name}[{i}]: expected a number, got {type(v).__name__} ({v!r})"
            )
        if isinstance(v, float) and math.isnan(v):
            raise ValueError(
                f"{name}[{i}]: NaN is not allowed; clean your data first "
                f"(see stattool.loader.load_column, which reports gaps)"
            )


def require_n(values: list[float], minimum: int, reason: str, name: str = "values") -> None:
    if len(values) < minimum:
        raise ValueError(
            f"{name}: needs at least {minimum} values ({reason}); got {len(values)}"
        )


def require_same_length(xs: list[float], ys: list[float]) -> None:
    if len(xs) != len(ys):
        raise ValueError(
            f"length mismatch: xs has {len(xs)} values, ys has {len(ys)}; "
            f"pairs must line up one-to-one"
        )
```

**The Verification.**

```bash
python -c "
from stattool.validate import require_numeric, require_non_empty
require_non_empty([1, 2, 3])
try:
    require_numeric([1, 'two', 3])
except TypeError as e:
    print('TypeError:', e)
try:
    require_numeric([1, float('nan')])
except ValueError as e:
    print('ValueError:', e)
"
```

```text
Verification — expected:
TypeError: values[1]: expected a number, got str ('two')
ValueError: values[1]: NaN is not allowed; clean your data first (see stattool.loader.load_column, which reports gaps)
```

**Troubleshooting.** A guard raising on valid input usually means the 50%-rule debate leaked here — validation checks *types and ranges*, never *policy* (policy like "treat as categorical if half the cells fail" lives in the loader, Part 3).

> **Deep Dive & Reference — foundation trade-offs**
>
> | Decision | Alternative | Why we chose this | Cost we accept |
> |---|---|---|---|
> | frozen dataclass settings | module-level constants | one object to build/test/inject; immutable | constructor plumbing in tests |
> | env-var injection parameter | read `os.environ` directly | tests never touch real environment | one extra indirection |
> | stderr-only logs | log to a file by default | composable with `--json` stdout; 12-factor | user must redirect for persistence |
> | raise on NaN in maths | accept NaN (R-style `na.rm`) | silent NaN poisoning is worse than loud errors | callers must clean data first |
> | reject bools in numeric lists | accept (bool ⊂ int) | `mean([True, False]) = 0.5` is a bug waiting | one more check per element |
> | guard functions, not decorators | decorator-based validation | explicit calls read top-to-bottom; no magic | a little repetition |

---

*Next: Part 2 — the statistics engine itself. Link: [part-02-core-statistics-engine.md](part-02-core-statistics-engine.md)*
