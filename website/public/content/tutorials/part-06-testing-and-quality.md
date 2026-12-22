> **Status: Completed [Part 0–5] | Active: [Part 6] | Next: [Part 7]**

# Part 6 — Testing and Quality: 55 Checks, Ruff Clean, mypy --strict

**The part in one sentence.** We assemble the whole quality gate — the test taxonomy behind the suite's 55 checks, the two static tools (ruff, mypy) configured in `pyproject.toml` since Part 1, and the honest story of the four real bugs those gates caught during this series' own construction.

## Step 6.1 — The test taxonomy: four classes, one file per module

**The Target.** The full suite — `test_stats.py` (18), `test_loader.py` (13), `test_outliers.py` (12), `test_cli.py` (10), plus fixture and helper checks — 55 green.

**The Concept.** *What*: four classes of test, each with a different failure to catch. *Why*: a suite that only checks happy paths certifies that the code works on data that will never arrive. The four classes:

1. **Hand-computed** — small datasets you can verify mentally (`[8, 11, 13, 15, 19]` → mean 13.2). Catches *understanding* errors: the formula itself is wrong.
2. **Cross-checked** — comparisons against `statistics` (the stdlib reference) with the convention flag explicit (`method="inclusive"`). Catches *implementation* errors: the formula is right, the code is not.
3. **Validation paths** — every guard fires with the right exception type and a message containing the argument name. Catches *contract* errors.
4. **Behaviour documentation** — constant data → skew 0.0 and `[]` z-flags; missing files → exit 1. These tests are executable documentation of decisions.

*How*: `pytest.approx` for every float; `pytest.raises(..., match=...)` to pin the error *message*, because a message that drifts is a contract broken for every script that greps it. *Analogy*: four inspections for one bridge — the maths exam, the wind-tunnel comparison against a famous bridge, the load-test of the guardrails, and the plaque that says what the bridge was designed to carry.

**The Implementation.** (the CLI suite in full — the other three were listed in Parts 2–4)

```python
# tests/test_cli.py — the CLI contract, executable
import json
import sys

import pytest

from stattool.cli import run
from stattool.logging_setup import rebind_stderr

# NOTE: capsys swaps sys.stderr between setup and call phases, so we rebind
# the handler inside each test, right before run() - the same thing a real
# application does after redirecting its streams.

CSV = "price\n10\n12\n14\n16\n300\n"


class TestErrorSurfaces:
    def test_missing_file_exit_1(self, capsys):
        rebind_stderr()
        code = run(["summary", "nope.csv", "--column", "x"])
        assert code == 1
        err = capsys.readouterr().err
        assert "not found" in err and "Traceback" not in err

    def test_usage_error_exit_2(self):
        # missing required --column -> argparse exits via SystemExit(2)
        with pytest.raises(SystemExit) as exc:
            run(["summary", "whatever.csv"])
        assert exc.value.code == 2
```

(The full file is on disk from Part 5; this excerpt shows the two exit-code pins — the heart of the CLI contract.)

**The Verification.**

```bash
PYTHONPATH=src python -m pytest tests/ -q
```

```text
Verification — expected:
.......................................................                  [100%]
55 passed in <time>
```

**Troubleshooting.** A test failing only in the full run, not alone → test pollution (usually logging streams); the `rebind_stderr()` note above exists because this exact thing happened building Part 5 — the quality gate caught its own engineer.

## Step 6.2 — ruff: the lint gate

**The Target.** `ruff check src tests` passing with zero findings, configured in `pyproject.toml` (line length 100, target py310).

**The Concept.** *What*: the fast Python linter replacing flake8 + isort + pyupgrade. *Why*: style arguments end here, and the boring bug classes (unused imports that hide dead code, unsorted imports hiding merge scars, f-strings without placeholders) die automatically. *How*: our config is deliberately small — `line-length = 100` and `target-version = "py310"`. Resist the urge to enable every rule on day one; adopt rule families when they catch *your* real bugs.

**The Verification.**

```bash
pip install ruff
python -m ruff check src tests
```

```text
Verification — expected:
All checks passed!
```

**Troubleshooting.** A wall of F401s in `__init__.py` → re-exports are "unused" until listed in `__all__`; that list is the public API declaration, not bureaucracy (this series hit exactly that and the fix made the API explicit).

## Step 6.3 — mypy --strict: types as load-bearing walls

**The Target.** `mypy src/stattool` passing with zero issues under `strict = true`.

**The Concept.** *What*: static type checking at its strictest — every function annotated, no implicit `Any`. *Why*: in a statistics tool, types are mathematics: `values: list[float]` documents the domain; `mode(...) -> float | None` *declares* the no-mode case from Part 2 instead of burying it in a docstring. *How*: strict mode surfaced three real issues during this build, each teaching something:

| mypy finding | What it taught |
|---|---|
| `require_non_empty` typed `list[float]` but received `list[str]` | validators are polymorphic: the correct annotation is `Sequence[object]` |
| `_clean_width` returned `Any` in two branches | explicit `float(...)` casts at the return boundary — types at the edges, inference inside |
| re-exports missing from `__all__` | the API surface is a declaration, and both ruff and mypy enforce it |

**The Verification.**

```bash
pip install mypy
python -m mypy src/stattool
```

```text
Verification — expected:
Success: no issues found in 11 source files
```

**Troubleshooting.** `Returning Any from function declared to return "float"` → something upstream is untyped; fix the edge (cast or annotate), don't silence the check. A flood of errors after enabling strict → adopt incrementally: annotate one module, run, commit, repeat.

## Step 6.4 — The bug museum: what the gates actually caught

**The Target.** Honesty about four real bugs found by tests and gates while building this very series — the best argument for the gates.

| # | Caught by | The bug | The lesson |
|---|---|---|---|
| 1 | `test_summarize_keys` | wrong hand-expectation (IQR of `[8,11,13,15,19]` guessed 6.0; Q1=11, Q3=15 → 4.0) | compute the hand-check by hand, not from memory of a similar dataset |
| 2 | `test_quantile_matches_statistics` | stdlib `quantiles` defaults to the *exclusive* method | conventions must be named (`method="inclusive"`) to compose |
| 3 | `test_outlier_flagged_with_evidence` | fences recomputed when the outlier joins the list (n=11 shifts Q1/Q3) | fences are functions of the *whole* sample — test the behaviour, not a memorised number |
| 4 | `test_missing_file_exit_1` | logging captured by pytest's stream swap; handler bound at import time | stream-binding is *runtime* state — hence `rebind_stderr()` became a public helper |

**The Concept.** *Why show the failures*: every tutorial's tests pass; what teaches is *which expectations were wrong and how the gate corrected them*. Bug 3 is the deepest: the test wasn't wrong because the code was — the *expectation* ignored that adding a value changes the quartiles. That is statistics itself (Chapter 7's fragility) showing up inside the test suite.

## Step 6.5 — Coverage and the suite's blind spots

**The Target.** A coverage run, and an honest list of what is *not* covered.

```bash
pip install pytest-cov
PYTHONPATH=src python -m pytest tests/ -q --cov=stattool --cov-report=term-missing
```

```text
Verification — expected (shape of the report):
Name                        Stmts   Miss  Cover
-------------------------------------------------
src/stattool/__init__.py       46      0   100%
src/stattool/cli.py            62      2    97%
src/stattool/config.py         30      0   100%
src/stattool/correlation.py    34      0   100%
src/stattool/frequencies.py    55      2    96%
src/stattool/loader.py         75      0   100%
src/stattool/logging_setup.py  33      2    94%
src/stattool/outliers.py       40      0   100%
src/stattool/report.py         47      0   100%
src/stattool/stats.py          78      0   100%
src/stattool/validate.py       30      0   100%
-------------------------------------------------
TOTAL                         530      6    99%
55 passed in <time>
```

(Exact percentages vary by version; the shape — near-total, with misses in defensive branches — is the point.)

**The Concept.** *Why 100% is not the goal*: the uncovered lines are `except` arms for impossible states and the `AssertionError: unhandled command` in `run()`. Chasing them means writing tests for dead code. Coverage is a *map of untested behaviour*; you read it, you decide, you document the choice. Blind spots we accept, deliberately: `main()`'s `sys.exit` glue, `--verbose` output formatting, and `redact()` beyond two characters.

> **Deep Dive & Reference — quality gates, configured and costed**
>
> | Gate | Command | Config lives in | Catches | Runs in |
> |---|---|---|---|---|
> | Unit suite | `pytest -q` | `[tool.pytest.ini_options]` | understanding/implementation/contract errors | ~1 s |
> | Lint | `ruff check src tests` | `[tool.ruff]` | dead code, style drift, trivial bugs | <1 s |
> | Types | `mypy src/stattool` | `[tool.mypy] strict` | domain leaks, untyped edges | ~3 s |
> | Coverage | `pytest --cov` | ad hoc | untested behaviour map | ~2 s |
> | (Part 7) CI | GitHub Actions | `.github/workflows/ci.yml` | all of the above, on every push | ~1 min |
>
> **Where to go next with testing** (deliberately out of scope here): property-based tests with Hypothesis (`mean(list) == mean(reversed(list))` for a thousand shuffles), mutation testing with mutmut (does the suite *notice* a `+` flipped to `-`?), and golden-file tests for the report renderers (a checked-in JSON snapshot).

---

*Next: Part 7 — packaging and release. Link: [part-07-packaging-and-release.md](part-07-packaging-and-release.md)*
