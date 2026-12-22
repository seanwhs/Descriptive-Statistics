---
title: "stattool — Part 0: Introduction, Architecture and Roadmap"
---

> **Status: Completed [—] | Active: [Part 0] | Next: [Part 1]**
>
> *The stattool series builds a complete, tested, zero-dependency descriptive-statistics engine in Python 3.12 — the same statistics you learned in the books, engineered like production software.*

# Part 0 — Introduction, Architecture and Roadmap

Welcome to the **stattool** engineering series. Over eight parts we will design, build, test, harden and ship a real command-line tool that computes descriptive statistics from CSV files: mean, median, quartiles, variance, standard deviation, skewness, correlation, outlier detection, frequency tables, and machine- and human-readable reports. Every line is standard-library Python — no pandas, no numpy — because the goal of this series is not to *use* a statistics library but to *engineer* one, exactly the way the books derive the mathematics.

By the end of Part 7 you will have a package you could publish: typed, linted, tested with 55 automated checks, packaged as a wheel, installable as a `stattool` command, and covered by a continuous-integration workflow.

## 0.1 The product and what you will learn

**The product.** `stattool` is a CLI and importable library with two commands:

```text
$ stattool summary data/real_estate.csv --column price_usd
# Descriptive report — `price_usd`
| Statistic | Value |
|---|---|
| n | 267 |
| mean | 383607.0936 |
| median | 375394.0 |
...

$ stattool correlate data/real_estate.csv --x area_sqft --y price_usd
Pearson r  (area_sqft vs price_usd): +0.6825  (n=267)
Spearman r (area_sqft vs price_usd): +0.6276
```

**Learning outcomes.** When you finish the series you will be able to:

1. Translate a statistical formula into a validated, typed, documented Python function — and *prove* it correct against both hand-computed values and the standard library.
2. Design honest I/O: loaders that report data problems instead of crashing or hiding them, with secrets never reaching a log line.
3. Build a CLI with deliberate exit codes, clean stdout/stderr separation, and machine-readable output for pipelines.
4. Write a test suite that a reviewer trusts: hand-computed cases, stdlib cross-checks, validation paths, CLI contracts.
5. Pass strict quality gates: `ruff` lint clean, `mypy --strict` type-clean, zero failing tests.
6. Package, version and ship the result with a GitHub Actions pipeline.

## 0.2 Target audience and prerequisites

**You** if you have read *Descriptive Statistics for Data Science & Business* (or worked through the Companion Workbook) and can write basic Python: functions, imports, dictionaries, a `for` loop. We will teach everything else — dataclasses, `argparse`, `logging`, `pytest`, packaging — from first principles, with the *why* before the *how*.

**Prerequisites, concretely:**

| Requirement | Why | How to check |
|---|---|---|
| Python 3.10+ (3.12 recommended) | modern syntax: `X \| None` unions, dataclasses | `python --version` |
| The suite's datasets on disk | real data for every verification step | `data/real_estate.csv` loads with 267 rows |
| Comfort with the statistics (mean, SD, correlation) | we build them, not explain them from zero | the books, or the Companion Workbook |
| A terminal | the tool is a CLI | you are reading this series, so yes |

No third-party packages are needed to *run* stattool. Three development tools join in Part 6 (`pytest`, `ruff`, `mypy`) and are installed only in a virtual environment.

## 0.3 The end-to-end system architecture

stattool is a layered pipeline. Data flows one way — load → validate → compute → report → print — and each layer only talks to the one below it. That discipline is what makes the tool testable: every layer can be exercised in isolation with small, hand-checkable inputs.

```mermaid
flowchart TD
    A["CLI entry point<br/>cli.py · exit codes · --json"] --> B["Report layer<br/>report.py · JSON + Markdown"]
    B --> C["Analysis layer<br/>stats.py · outliers.py · correlation.py · frequencies.py"]
    C --> D["Validation layer<br/>validate.py · fail-loud guards"]
    C --> E["Data layer<br/>loader.py · Table / Column"]
    E --> F["Config & logging<br/>config.py · logging_setup.py"]
    E --> G["CSV files on disk<br/>real_estate.csv · imdb_1000.csv"]
    C -.->|cross-checked against| H["Python statistics module<br/>(tests only, never at runtime)"]
```

The same architecture in ASCII, for the terminal-inclined:

```text
┌─────────────────────────────────────────────────────────────┐
│                        stattool CLI                         │
│   parse args → dispatch → print → exit code                 │
└──────────────┬──────────────────────────────────────────────┘
               │ calls
┌──────────────▼──────────────────────────────────────────────┐
│                     report.py (renderers)                   │
│   build_report() → to_json() / to_markdown()                │
└──────────────┬──────────────────────────────────────────────┘
               │ uses
┌──────────────▼──────────────────────────────────────────────┐
│                  analysis core (pure functions)             │
│   stats.py        mean, median, variance, skew, ...         │
│   outliers.py     Tukey fences, z-flags (with evidence)     │
│   correlation.py  covariance, Pearson, Spearman             │
│   frequencies.py  frequency + binned tables                 │
└───────┬──────────────────────────────────┬──────────────────┘
        │ guarded by                       │ fed by
┌───────▼──────────────────┐   ┌───────────▼──────────────────┐
│  validate.py             │   │  loader.py                   │
│  fail-loud input guards  │   │  CSV → Table → Columns       │
└──────────────────────────┘   └───────────┬──────────────────┘
                                           │ configured by
                            ┌──────────────▼───────────────┐
                            │  config.py + logging_setup.py │
                            └──────────────────────────────┘
```

**Design decisions worth naming now** (each gets its Deep Dive later):

- **Zero runtime dependencies.** The whole engine is `csv`, `math`, `json`, `argparse`, `logging`, `dataclasses`, `collections`, `pathlib`. Deployment is trivial; supply-chain risk is zero; and you learn the algorithms instead of an API.
- **Fail loudly.** Validation raises `ValueError`/`TypeError` with actionable messages; nothing returns a silent `NaN`.
- **Evidence over verdicts.** Outlier detection returns *flagged values with their rule and distance* — the tool nominates, the human decides.
- **stdout is a contract.** Machine output (`--json`) goes to stdout, logs go to stderr, so pipelines can compose the tool safely.

## 0.4 Series roadmap and milestones

| Part | Milestone | You can... | Commit-level checkpoint |
|---|---|---|---|
| 0 | Architecture & setup | explain the design; workspace ready | skeleton imports cleanly |
| 1 | Project foundation | run with typed config + structured logging | `python -m stattool.cli --help` works |
| 2 | Statistics engine | compute the book's formulas, verified | 18 tests green |
| 3 | Data loading | load any sane CSV with honest gap reports | 13 loader tests green |
| 4 | Frequencies, outliers, reports | produce tables, flags, JSON + Markdown | outlier evidence contract tests green |
| 5 | Command line | ship the two commands with exit codes | CLI contract tests green |
| 6 | Testing & quality | ruff + mypy --strict + full suite pass | all 55 tests green, zero lint/type errors |
| 7 | Packaging & release | `pip install`, `stattool` on PATH, CI badge | wheel builds & installs in a fresh venv |

Each part is self-contained: it names its goal, teaches the concept, shows the complete code with exact file paths, and verifies with commands and expected output. Every implementation step uses the same four-section rhythm:

1. **The Target** — what you will have when the step is done.
2. **The Concept** — what/why/how, with an analogy where one helps.
3. **The Implementation** — the complete code, at its exact path, with comments that explain *why*, not *what*.
4. **The Verification** — commands to run, the exact expected output, and what to do when it fails.

## 0.5 Workspace directory tree and setup

This is the tree we will have built by Part 7. Create the skeleton now; every later part fills exactly one branch of it.

```text
stattool/
├── pyproject.toml              # package metadata, tool configs (Part 1, 7)
├── README.md                   # the face of the repo (Part 7)
├── CHANGELOG.md                # versioned history (Part 7)
├── data/
│   ├── real_estate.csv         # 267 x 25 sample transactions (suite dataset)
│   └── imdb_1000.csv           # 979 films (suite dataset)
├── src/
│   └── stattool/
│       ├── __init__.py         # public API surface (Part 1)
│       ├── config.py           # typed settings (Part 1)
│       ├── logging_setup.py    # structured logging, secret hygiene (Part 1)
│       ├── validate.py         # fail-loud input guards (Part 1)
│       ├── stats.py            # the statistics engine (Part 2)
│       ├── loader.py           # CSV → Table → Column (Part 3)
│       ├── frequencies.py      # frequency + binned tables (Part 4)
│       ├── outliers.py         # Tukey + z flags with evidence (Part 4)
│       ├── correlation.py      # covariance, Pearson, Spearman (Part 4)
│       ├── report.py           # JSON + Markdown renderers (Part 4)
│       └── cli.py              # the command line (Part 5)
└── tests/
    ├── test_stats.py           # Part 2
    ├── test_loader.py          # Part 3
    ├── test_outliers.py        # Part 4
    └── test_cli.py             # Part 5
```

Set it up:

```bash
mkdir -p stattool/src/stattool stattool/tests stattool/data
cd stattool
cp /path/to/suite/datasets/*.csv data/     # real_estate.csv, imdb_1000.csv
python -m venv .venv
source .venv/bin/activate                  # Windows: .venv\Scripts\activate
python --version                           # 3.12.x (3.10+ works)
```

```text
Verification — expected:
python --version prints 3.12 (or ≥ 3.10)
data/real_estate.csv exists and opens with 267 rows of 25 columns
```

**Troubleshooting.** `python` points to Python 2 on some systems — use `python3` consistently. If the datasets are missing, download them from the learning suite repository (`datasets/` folder) before continuing; every verification step in this series uses them.

## 0.6 How to work through the series

Type the code yourself. Copy-paste feels faster and teaches nothing — your fingers learn the shape of the API and your eyes catch the details (why `n - 1`, why `right=False`-style conventions matter, why validation comes first). Run the verification block after every step; the expected outputs are exact, and a mismatch is a bug to fix *now*, not later. Commit after every part with the milestone message shown in the roadmap — your repository becomes a portfolio of small, honest increments.

> **Deep Dive & Reference — why build at all when pandas exists?**
>
> | Concern | pandas | stattool | Verdict for learning |
> |---|---|---|---|
> | Correctness proof | trust the library | every formula derived + cross-checked in tests | build teaches proof |
> | Deployment footprint | ~120 MB with numpy | 0 dependencies, pure stdlib | build wins for edge/air-gapped |
> | Performance on 1M rows | vectorised C | pure Python, O(n)–O(n log n) | pandas wins; fine under ~100k rows |
> | Reading real-world mess | C parser + heuristics | explicit 50%-rule inference you can read | build teaches the heuristics |
> | Interview & review value | "I used pandas" | "I engineered and proved the algorithms" | build wins |
>
> Use stattool to *learn* and pandas to *earn*. The two agree to four decimal places — and Part 2's test suite is exactly where that agreement is proven.

---

*Next: Part 1 — Project Setup, where the skeleton becomes a typed, logged, importable package. Link: [part-01-project-setup.md](part-01-project-setup.md)*
