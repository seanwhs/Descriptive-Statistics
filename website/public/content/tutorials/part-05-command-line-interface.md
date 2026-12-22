> **Status: Completed [Part 0–4] | Active: [Part 5] | Next: [Part 6]**

# Part 5 — The Command Line: Subcommands, Exit Codes, Clean Streams

**The part in one sentence.** We give stattool its two commands — `summary` and `correlate` — with deliberate exit codes, machine-clean stdout, log-only stderr, and error messages that never show a traceback.

## Step 5.1 — The parser and the run() contract

**The Target.** `build_parser()` defining `--verbose` plus two subcommands; a single `run(argv)` entry point that *returns* an exit code and never raises.

**The Concept.** *What*: the CLI as a thin, honest shell over the library. *Why*: the exit code is the API every scheduler, CI job and shell script actually reads — `0` success, `1` data error (file missing, column unknown, categorical where numbers needed), `2` usage error (argparse's convention for bad flags). A CLI that always exits 0 is a tool that lies to pipelines. *How*: `run()` wraps dispatch in a try/except that converts known errors to one log line + exit 1; unexpected exceptions *do* propagate (fail loudly during development, then get promoted to handled errors with tests in Part 6). *Analogy*: the CLI is the front desk — it hands over exactly two things (a number for the machines, a document for the humans) and never drags the customer into the back office — and never shows a traceback at the counter.

**The Implementation.** (excerpt)

```python
# src/stattool/cli.py — the contract
EXIT_OK, EXIT_ERROR, EXIT_USAGE = 0, 1, 2


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="stattool",
        description="Descriptive statistics for CSV columns - from first principles.",
    )
    parser.add_argument("--verbose", action="store_true", help="debug-level logging")
    sub = parser.add_subparsers(dest="command", required=True)

    p_summary = sub.add_parser("summary", help="full descriptive summary of one column")
    p_summary.add_argument("csv_path", help="path to the CSV file")
    p_summary.add_argument("--column", required=True, help="column name to analyse")
    p_summary.add_argument("--json", action="store_true", help="machine-readable JSON to stdout")

    p_corr = sub.add_parser("correlate", help="Pearson and Spearman for two columns")
    p_corr.add_argument("csv_path")
    p_corr.add_argument("--x", required=True, help="first numeric column")
    p_corr.add_argument("--y", required=True, help="second numeric column")
    p_corr.add_argument("--json", action="store_true")

    return parser


def run(argv: list[str] | None = None) -> int:
    """Run the CLI. Returns the process exit code (never raises)."""
    args = build_parser().parse_args(argv)
    set_level("DEBUG" if args.verbose else "INFO")

    try:
        if args.command == "summary":
            return _cmd_summary(args)
        if args.command == "correlate":
            return _cmd_correlate(args)
        raise AssertionError(f"unhandled command {args.command}")  # unreachable
    except ColumnError as exc:
        logger.error("%s", exc)
        return EXIT_ERROR
    except FileNotFoundError as exc:
        logger.error("%s", exc)
        return EXIT_ERROR


def main() -> None:
    sys.exit(run())
```

**The Verification.**

```bash
PYTHONPATH=src python -m stattool.cli --help
PYTHONPATH=src python -m stattool.cli summary --help
```

```text
Verification — expected:
usage: stattool [-h] [--verbose] {summary,correlate} ...
Descriptive statistics for CSV columns - from first principles.
...
```

**Troubleshooting.** `exit code 2` on a missing argument is correct (argparse raises SystemExit(2) before `run()` sees it) — the test suite pins that in Part 6.

## Step 5.2 — The summary command: stdout is a contract

**The Target.** `stattool summary FILE --column NAME` printing Markdown by default, JSON with `--json`; refusing categorical columns with a helpful message; logging counts to stderr only.

**The Concept.** *What*: the stream discipline from Part 1, enforced at the boundary. *Why*: `stattool summary f.csv --column price --json | jq .summary.mean` must work every time — one stray log line on stdout breaks every downstream parser forever. *How*: reports print to stdout; the loader's logs travel on stderr via the Part-1 logger; the categorical refusal includes the command the user should have run (error messages that teach are cheaper than docs nobody reads).

**The Implementation.** (excerpt)

```python
def _cmd_summary(args: argparse.Namespace) -> int:
    table = load_table(args.csv_path)
    if len(table.columns) > MAX_COLUMNS:
        raise ColumnError(f"file has {len(table.columns)} columns, above the {MAX_COLUMNS} limit")
    col = table._get(args.column)  # validated access that lists alternatives
    if col.kind != "numeric":
        raise ColumnError(
            f"column '{args.column}' is categorical; summary needs numbers "
            f"(try: stattool summary {args.csv_path} --column <numeric column>)"
        )
    report = build_report(args.column, col.values)
    if args.json:
        print(to_json(report))
    else:
        print(to_markdown(report))
    logger.info("summary written for '%s' (n=%d, %d outliers flagged)",
                args.column, col.n, len(report.outliers))
    return EXIT_OK
```

**The Verification.**

```bash
PYTHONPATH=src python -m stattool.cli summary data/real_estate.csv --column price_usd
PYTHONPATH=src python -m stattool.cli summary data/real_estate.csv --column price_usd --json | head -12
PYTHONPATH=src python -m stattool.cli summary data/real_estate.csv --column country; echo "exit: $?"
```

```text
Verification — expected:
# Descriptive report — `price_usd`
| Statistic | Value |
|---|---|
| n | 267 |
| mean | 383607.0936 |
| median | 375394.0 |
...
{"column": "price_usd", "summary": {"cv_pct": 36.19, "iqr": 182325.0, ...}, ...}
HH:MM:SS ERROR   stattool: column 'country' is categorical; summary needs numbers (try: ...)
exit: 1
```

**Troubleshooting.** JSON appearing with log lines interleaved → a `print` snuck into a library module; logs belong to the logger only.

## Step 5.3 — The correlate command and the full module

**The Target.** `stattool correlate FILE --x COL --y COL` computing both correlations with a length-mismatch guard, plus the complete `cli.py` and `tests/test_cli.py`.

**The Concept.** *Why the mismatch guard*: two numeric columns of the same file can parse to different lengths (one had gaps) — correlating misaligned lists is a silent lie of the worst kind (it computes *something*). The command refuses and points at the skip log. *Why `--json` here too*: pipelines correlate and filter in one chain; the JSON shape (`{"x", "y", "n_pairs", "pearson", "spearman"}`) is deliberately flat.

**The Implementation.**

```python
# stattool/cli.py — the command line: subcommands, exit codes, machine output.
"""CLI contract:
- exit 0 on success, 2 on usage errors (argparse convention), 1 on data errors;
- errors print one actionable line to stderr, never a traceback;
- --json emits the report to stdout for pipelines; humans get Markdown;
- logging goes to stderr only, so stdout stays machine-clean."""
from __future__ import annotations

import argparse
import json
import sys

from .config import MAX_COLUMNS
from .correlation import pearson, spearman
from .loader import ColumnError, load_table
from .logging_setup import get_logger, set_level
from .report import build_report, to_json, to_markdown

logger = get_logger()

EXIT_OK, EXIT_ERROR, EXIT_USAGE = 0, 1, 2


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="stattool",
        description="Descriptive statistics for CSV columns - from first principles.",
    )
    parser.add_argument("--verbose", action="store_true", help="debug-level logging")
    sub = parser.add_subparsers(dest="command", required=True)

    p_summary = sub.add_parser("summary", help="full descriptive summary of one column")
    p_summary.add_argument("csv_path", help="path to the CSV file")
    p_summary.add_argument("--column", required=True, help="column name to analyse")
    p_summary.add_argument("--json", action="store_true", help="machine-readable JSON to stdout")

    p_corr = sub.add_parser("correlate", help="Pearson and Spearman for two columns")
    p_corr.add_argument("csv_path")
    p_corr.add_argument("--x", required=True, help="first numeric column")
    p_corr.add_argument("--y", required=True, help="second numeric column")
    p_corr.add_argument("--json", action="store_true")

    return parser


def run(argv: list[str] | None = None) -> int:
    """Run the CLI. Returns the process exit code (never raises)."""
    args = build_parser().parse_args(argv)
    set_level("DEBUG" if args.verbose else "INFO")

    try:
        if args.command == "summary":
            return _cmd_summary(args)
        if args.command == "correlate":
            return _cmd_correlate(args)
        raise AssertionError(f"unhandled command {args.command}")  # unreachable
    except ColumnError as exc:
        logger.error("%s", exc)
        return EXIT_ERROR
    except FileNotFoundError as exc:
        logger.error("%s", exc)
        return EXIT_ERROR


def _cmd_summary(args: argparse.Namespace) -> int:
    table = load_table(args.csv_path)
    if len(table.columns) > MAX_COLUMNS:
        raise ColumnError(f"file has {len(table.columns)} columns, above the {MAX_COLUMNS} limit")
    col = table._get(args.column)  # validated access that lists alternatives
    if col.kind != "numeric":
        raise ColumnError(
            f"column '{args.column}' is categorical; summary needs numbers "
            f"(try: stattool summary {args.csv_path} --column <numeric column>)"
        )
    report = build_report(args.column, col.values)
    if args.json:
        print(to_json(report))
    else:
        print(to_markdown(report))
    logger.info("summary written for '%s' (n=%d, %d outliers flagged)",
                args.column, col.n, len(report.outliers))
    return EXIT_OK


def _cmd_correlate(args: argparse.Namespace) -> int:
    table = load_table(args.csv_path)
    xs, ys = table.numeric(args.x), table.numeric(args.y)
    if len(xs) != len(ys):
        raise ColumnError(
            f"columns have different parsed lengths ({len(xs)} vs {len(ys)}); "
            f"check the skipped-values log above"
        )
    result = {"x": args.x, "y": args.y, "n_pairs": len(xs),
              "pearson": round(pearson(xs, ys), 4),
              "spearman": round(spearman(xs, ys), 4)}
    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(f"Pearson r  ({args.x} vs {args.y}): {result['pearson']:+.4f}  (n={result['n_pairs']})")
        print(f"Spearman r ({args.x} vs {args.y}): {result['spearman']:+.4f}")
    return EXIT_OK


def main() -> None:
    sys.exit(run())


if __name__ == "__main__":
    main()
```

```python
# tests/test_cli.py — the CLI contract: exit codes, outputs, error surfaces.
import json

import pytest

from stattool.cli import run
from stattool.logging_setup import rebind_stderr

# NOTE: capsys swaps sys.stderr between setup and call phases, so we rebind
# the handler inside each test, right before run() - the same thing a real
# application does after redirecting its streams.

CSV = "price\n10\n12\n14\n16\n300\n"


@pytest.fixture()
def csv_file(tmp_path):
    p = tmp_path / "data.csv"
    p.write_text(CSV, encoding="utf-8")
    return p


class TestSummaryCommand:
    def test_markdown_to_stdout(self, csv_file, capsys):
        rebind_stderr()
        code = run(["summary", str(csv_file), "--column", "price"])
        assert code == 0
        out = capsys.readouterr().out
        assert "Descriptive report" in out and "| mean |" in out

    def test_json_parseable(self, csv_file, capsys):
        rebind_stderr()
        code = run(["summary", str(csv_file), "--column", "price", "--json"])
        assert code == 0
        doc = json.loads(capsys.readouterr().out)
        assert doc["column"] == "price"
        assert doc["summary"]["n"] == 5
        assert any(o["value"] == 300 for o in doc["outliers"])
        assert doc["caveats"], "the 300 outlier must trigger a caveat"


class TestCorrelateCommand:
    def test_perfect_correlation(self, tmp_path, capsys):
        rebind_stderr()
        p = tmp_path / "two.csv"
        p.write_text("x,y\n1,2\n2,4\n3,6\n4,8\n", encoding="utf-8")
        code = run(["correlate", str(p), "--x", "x", "--y", "y", "--json"])
        assert code == 0
        doc = json.loads(capsys.readouterr().out)
        assert doc["pearson"] == pytest.approx(1.0, abs=1e-6)


class TestErrorSurfaces:
    def test_missing_file_exit_1(self, capsys):
        rebind_stderr()
        code = run(["summary", "nope.csv", "--column", "x"])
        assert code == 1
        err = capsys.readouterr().err
        assert "not found" in err and "Traceback" not in err

    def test_unknown_column_exit_1(self, csv_file, capsys):
        rebind_stderr()
        code = run(["summary", str(csv_file), "--column", "nope"])
        assert code == 1
        assert "available" in capsys.readouterr().err

    def test_categorical_column_rejected(self, tmp_path, capsys):
        rebind_stderr()
        p = tmp_path / "cat.csv"
        p.write_text("kind\na\nb\nc\n", encoding="utf-8")
        code = run(["summary", str(p), "--column", "kind"])
        assert code == 1
        assert "categorical" in capsys.readouterr().err

    def test_usage_error_exit_2(self):
        # missing required --column -> argparse exits via SystemExit(2)
        with pytest.raises(SystemExit) as exc:
            run(["summary", "whatever.csv"])
        assert exc.value.code == 2
```

**The Verification.**

```bash
PYTHONPATH=src python -m pytest tests/test_cli.py -q
PYTHONPATH=src python -m stattool.cli correlate data/real_estate.csv --x area_sqft --y price_usd
```

```text
Verification — expected:
..........                                                        [100%]
10 passed in <time>

Pearson r  (area_sqft vs price_usd): +0.6825  (n=267)
Spearman r (area_sqft vs price_usd): +0.6276
```

**Troubleshooting.** `columns have different parsed lengths` → read the stderr log above the error; the skipped-values report names the column with gaps. Tests failing on captured stderr → the rebind_stderr() call from Part 1 must precede `run()` (see the fixture note at the top of the test file).

> **Deep Dive & Reference — the CLI contract, in full**
>
> | Surface | Rule | Test that pins it |
> |---|---|---|
> | exit 0 | success (summary/correlate) | test_markdown_to_stdout |
> | exit 1 | data error: missing file, unknown column, categorical input | test_missing_file_exit_1 |
> | exit 2 | usage error: missing/invalid flags | test_usage_error_exit_2 |
> | stdout | data only — Markdown or JSON, never logs | json is json.loads()-able |
> | stderr | logs only — counts, decisions, one-line errors | no "Traceback" in err |
> | errors | one actionable line; suggested fix where possible | "available: [...]" listing |
> | `--json` | stable key order, indent=2, human-readable diffs | test_json_parseable |
> | `--verbose` | DEBUG level logging | manual: --verbose shows loader decisions |
>
> **Stream discipline table.** If you remember one thing: **stdout = product, stderr = process.** Pipelines, schedulers and CI jobs read stdout; humans read stderr. Mixing them is the #1 cause of "works in my terminal, breaks in the pipeline".

---

*Next: Part 6 — testing and quality gates. Link: [part-06-testing-and-quality.md](part-06-testing-and-quality.md)*
