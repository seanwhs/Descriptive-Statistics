> **Status: Completed [Part 0–6] | Active: [Part 7] | Next: [Series complete]**

# Part 7 — Packaging and Release: From Folder to Installable Tool

**The part in one sentence.** We turn the tested codebase into a versioned, installable wheel with a `stattool` command on PATH, a changelog, a CI workflow, and a release checklist you could hand to a teammate.

## Step 7.1 — The build: one wheel, zero dependencies

**The Target.** `python -m build` producing `stattool-1.0.0-py3-none-any.whl` that installs and runs in a *fresh* virtual environment.

**The Concept.** *What*: a wheel is a zip of your package plus metadata — the artefact users install. *Why*: "it works from the repo" and "it installs" are different claims; only the wheel tests the second, and only a *fresh* venv tests it honestly (your development venv has pytest, your paths, your working directory — none of which the user has). *How*: `pyproject.toml` from Part 1 already declares everything (`[project.scripts]` gives the `stattool` command; `[tool.setuptools.packages.find] where = ["src"]` points the finder at the src layout). The build itself needs one dev-only tool, `build`. *Analogy*: shipping furniture — the repo is the workshop, the wheel is the flat-pack box, and the fresh venv is the customer's empty room.

**The Implementation.** (nothing new to write — this is the verification of Part 1's metadata)

```bash
pip install build                    # dev-only tool
python -m build --wheel --outdir dist/
ls dist/
```

```text
Verification — expected:
Successfully built stattool-1.0.0-py3-none-any.whl
stattool-1.0.0-py3-none-any.whl
```

Now the honest test — a customer's empty room:

```bash
python -m venv /tmp/fresh_venv && source /tmp/fresh_venv/bin/activate
pip install dist/stattool-1.0.0-py3-none-any.whl
stattool --help                       # the entry point is on PATH
stattool summary data/real_estate.csv --column price_usd   # from the project folder
python -c "import stattool; print(stattool.__version__)"
deactivate
```

```text
Verification — expected:
usage: stattool [-h] [--verbose] {summary,correlate} ...
Descriptive statistics for CSV columns - from first principles.
# Descriptive report — `price_usd`
| Statistic | Value |
| n | 267 |
| mean | 383607.0936 |
...
installed version: 1.0.0
```

**Troubleshooting.** `stattool: command not found` in the fresh venv → the venv is not activated, or `[project.scripts]` is missing from `pyproject.toml`. `ModuleNotFoundError` on import inside the wheel → `packages.find` is not pointing at `src/`.

## Step 7.2 — Versioning and the changelog

**The Target.** A declared versioning convention and a `CHANGELOG.md` whose first entry is real.

**The Concept.** *What*: semantic versioning — MAJOR breaks the API, MINOR adds features, PATCH fixes bugs — with the version living in exactly one place (`pyproject.toml`). *Why*: users of a statistics tool make correctness decisions based on your version; silently changing a rounding convention deserves a MINOR bump and a changelog line at minimum. *How*: one line of truth (`version = "1.0.0"`) beats importing `__version__` from the package into the build config (a circular-import trap worth avoiding).

```markdown
# CHANGELOG.md
All notable changes to stattool are documented here. Format: Keep a Changelog,
versioning: SemVer.

## [1.0.0] - 2026-12-22
### Added
- Core statistics engine: mean, median, mode (None when all values unique),
  quantiles (linear interpolation), variance/SD (sample n-1 and population n),
  MAD, CV, skewness, excess kurtosis, one-call summarize().
- CSV loader with 50% numeric-inference rule, thousands-separator tolerance,
  size limits, duplicate-header detection, and skip reports (values never logged).
- Frequency tables (categorical + binned, half-open bins, Sturges default,
  identity-checked), Tukey and z outlier flags with evidence dataclass,
  covariance, Pearson and Spearman (average ranks for ties).
- Report layer: build_report() with automatic caveats, JSON + Markdown renderers.
- CLI: `stattool summary` and `stattool correlate`, --json output, exit codes 0/1/2.
- Test suite: 55 checks (hand-computed, stdlib cross-checks, validation, CLI
  contract); ruff clean; mypy --strict clean.
```

**The Verification.**

```bash
grep version pyproject.toml | head -1
head -6 CHANGELOG.md
```

```text
Verification — expected:
version = "1.0.0"
# CHANGELOG.md
...
## [1.0.0] - 2026-12-22
```

## Step 7.3 — Continuous integration

**The Target.** A GitHub Actions workflow running lint, types and tests on every push, on the Python version matrix.

**The Concept.** *Why*: the gates of Part 6 are worth exactly as much as they are *inevitable*. Local discipline decays; CI does not. *How*: one workflow, two jobs' worth of steps in one job — install → ruff → mypy → pytest — across 3.10/3.11/3.12. The `pip cache` step is not decoration: installs drop from ~40 s to ~10 s.

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        python-version: ["3.10", "3.11", "3.12"]
    steps:
      - uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: ${{ matrix.python-version }}
          cache: pip

      - name: Install
        run: |
          python -m pip install --upgrade pip
          pip install -e ".[dev]" build

      - name: Lint (ruff)
        run: python -m ruff check src tests

      - name: Types (mypy)
        run: python -m mypy src/stattool

      - name: Tests (pytest + coverage)
        run: |
          PYTHONPATH=src python -m pytest tests/ -q --cov=stattool --cov-report=term-missing

      - name: Build wheel
        run: python -m build --wheel --outdir dist/
```

**The Verification.** (local dress rehearsal of every CI step)

```bash
python -m ruff check src tests && python -m mypy src/stattool && PYTHONPATH=src python -m pytest tests -q && python -m build --wheel
```

```text
Verification — expected:
All checks passed!
Success: no issues found in 11 source files
55 passed
Successfully built stattool-1.0.0-py3-none-any.whl
```

**Troubleshooting.** CI passing locally and failing on 3.10 → you used 3.12-only syntax (check `X | Y` unions in *runtime* code are fine on 3.10, but match-statements are 3.10+ too — pin `target-version` and test the matrix). Cache warnings → harmless; the cache key includes the lockfile state.

## Step 7.4 — The README and the release checklist

**The Target.** A README that sells and documents the tool in one screen, plus the pre-release checklist that gates every future version.

**The Implementation.**

```markdown
# README.md
# stattool

Descriptive statistics for CSV columns — built from first principles,
stdlib-only, tested, typed, honest.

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

## Why

- **Zero dependencies.** The whole engine is the Python standard library.
- **Proven.** Every formula is tested against hand-computed values AND the
  stdlib reference implementation (55 automated checks).
- **Honest.** Messy cells become skip reports, never silent NaN; outliers come
  with evidence; reports carry their own caveats (skew → "lead with the median").
- **Typed.** `mypy --strict` clean; lint clean under ruff.

## Install

    pip install .            # from a clone
    # or, once published:
    pip install stattool

## Library use

    from stattool import load_column, build_report, to_markdown
    col = load_column("data.csv", "price")
    print(to_markdown(build_report("price", col.values)))

## Development

    pip install -e ".[dev]"
    python -m pytest tests/ -q
    python -m ruff check src tests
    python -m mypy src/stattool

License: MIT.
```

**The release checklist** (the gate for 1.0.1 and beyond):

1. `pytest`, `ruff`, `mypy` all green — no "known failing" carries a release.
2. Version bumped in `pyproject.toml`; `CHANGELOG.md` entry written *before* tagging.
3. Wheel built; installed and exercised in a **fresh** venv (Step 7.1 verbatim).
4. `git tag vX.Y.Z` after the changelog; tag drives any future publishing automation.
5. The release notes quote *numbers* (tests passing, modules covered) — a release note without numbers is a mood, not a report.

**The Verification.**

```bash
grep -q 'version = "1.0.0"' pyproject.toml && echo "version pinned"
test -f CHANGELOG.md && echo "changelog present"
test -f .github/workflows/ci.yml && echo "CI workflow present"
```

```text
Verification — expected:
version pinned
changelog present
CI workflow present
```

## Step 7.5 — Where the series goes next

The v1.0.0 you built is complete and shippable; v1.1 writes itself from the Deep Dive tables you have been collecting:

| Candidate | Part that seeded it | Sketch |
|---|---|---|
| `stattool report --out out/` writing JSON + MD files | Part 4 | Settings.output_dir already exists |
| `--bins` flag for binned tables | Part 4 | pass width through the CLI |
| Hypothesis property tests | Part 6 | `mean` invariant under permutation |
| Histogram ASCII renderer | Part 0's inspiration | counts → bars, pure stdlib |
| pandas/arrow exporters | Part 0 trade-off table | optional dependency group |

> **Deep Dive & Reference — release engineering, the full table**
>
> | Concern | Choice | Alternative | Why |
> |---|---|---|---|
> | Version source | pyproject.toml only | dynamic `__version__` import | one place; no import-at-build-time traps |
> | Artefacts | wheel only | wheel + sdist | sdist adds build-time variability for zero user benefit here |
> | Python support | 3.10+ | 3.12+ only | `X \| None` syntax works on 3.10; broader matrix catches more |
> | CI trigger | push + PR | nightly | statistics code rarely rots nightly; PRs catch regressions |
> | Publishing | manual `twine`/trusted publishing, when needed | auto-publish on tag | auto-publish to PyPI is a firewall rule away from an accident |
> | Deprecations | changelog + warning for one MINOR | silent removal | users script against CLIs; give them a version to move |
>
> **The one-paragraph release philosophy.** A release is a claim ("this works"), and every step in this part exists to convert the claim into evidence: tests pass (55), types check (11 files), lint is silent, a stranger's venv installs the wheel and reproduces the book's numbers. When the evidence is assembled, the version number is just its name.

---

*Series complete. Return to [Part 0](part-00-introduction.md) and build it again from an empty folder — the second time is where the understanding settles. Link: [part-00-introduction.md](part-00-introduction.md)*
