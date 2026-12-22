# Descriptive Statistics: From Math to Code — Learning Suite

**See clearly. Summarise honestly. Decide confidently — from your very first dataset.**

A complete, cohesive educational ecosystem for descriptive statistics, built on one
reproducible sample of 267 California real-estate transactions (`datasets/real_estate.csv`,
sample data, fixed seed 42):

| Deliverable | Where | What it is |
|---|---|---|
| **Main Book** (Draft Edition) | `books/main-book.docx` + `.pdf` | 14 chapters + appendix: the four-question framework, every formula derived, every listing runnable |
| **Companion Workbook** (Draft Edition) | `books/companion-workbook.docx` + `.pdf` | 9 labs: guided exercises, debugging corners, checklists, rubrics, complete worked answer keys |
| **Engineering tutorial series** | `tutorials/part-00…part-07.md` | Build `stattool` — a zero-dependency, 55-test, `mypy --strict`-clean CLI — from an empty folder |
| **Interactive learning hub** | `website/` | React 19 + Vite + Tailwind + shadcn-style UI + React Three Fiber: both books and the full tutorial series readable online, PDF downloads, a 3D outlier game, search, and an IndexedDB-backed content library |

**Author:** Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer and
ACTA-certified Technical Trainer, Singapore.

---

## Quick start

### Read the books

Open `books/main-book.pdf` (or the `.docx` in Word/LibreOffice). Every statistic in the text
is computed from `datasets/real_estate.csv`; every figure is reproducible from the listings.

### Run the stattool tutorials

```bash
# follow tutorials/part-00 → part-07; the resulting project looks like this:
cd stattool                     # the folder you create in Part 1
pip install -e ".[dev]"
python -m pytest tests/ -q      # 55 tests
stattool summary data/real_estate.csv --column price_usd
```

### Run the website locally

```bash
cd website
npm ci                # deterministic install from package-lock.json
npm run dev           # http://localhost:5173
```

Production build (as GitHub Pages deploys it):

```bash
VITE_BASE=/descriptive-stats-suite/ npm run build
npx serve dist -s
# open http://localhost:3000/descriptive-stats-suite/
```

(Replace `descriptive-stats-suite` with your repository name — it must match the GitHub
repository so asset paths resolve.)

### Deploy to GitHub Pages

Two supported layouts, zero path edits:

1. **Push this whole monorepo** — `.github/workflows/deploy-pages.yml` detects `website/`,
   runs `npm ci`, builds with `VITE_BASE=/<repo-name>/`, copies `index.html → 404.html`
   (SPA fallback), and publishes via GitHub Pages.
2. **Copy only `website/`'s contents into a new repository root** — the same workflow detects
   the standalone layout and does the identical build.

Enable **Settings → Pages → Source: GitHub Actions** after the first push.

---

## Repository structure

```text
descriptive-stats-suite/
├── README.md
├── books/
│   ├── main-book.docx            # publication-grade main book
│   ├── main-book.pdf             # direct-download PDF (also served by the site)
│   ├── companion-workbook.docx   # publication-grade workbook
│   └── companion-workbook.pdf
├── datasets/
│   ├── real_estate.csv           # 267 x 25 sample transactions (seed 42)
│   ├── imdb_1000.csv             # 979 top-rated films (real data)
│   └── vendor_quotes.csv         # deliberately messy cleaning specimen
├── tutorials/
│   ├── part-00-introduction.md   # architecture, roadmap, workspace
│   ├── part-01-project-setup.md
│   ├── part-02-core-statistics-engine.md
│   ├── part-03-data-loading-and-cleaning.md
│   ├── part-04-frequencies-outliers-and-reports.md
│   ├── part-05-command-line-interface.md
│   ├── part-06-testing-and-quality.md
│   └── part-07-packaging-and-release.md
├── website/                      # fully self-contained (npm ci && npm run build)
│   ├── package.json + package-lock.json
│   ├── public/content/           # seeded books (MD), tutorials, figures, comics,
│   │                             #   videos, datasets, manifest.json, search-index.json
│   └── src/                      # React 19 + Vite + TS + Tailwind + R3F
└── .github/workflows/
    └── deploy-pages.yml          # dual-layout GitHub Pages deployment
```

## The learning journey

1. **Count** — frequency tables, bar/pie/Pareto (Book ch. 3, Lab 2)
2. **Centre** — mean vs median under pressure (ch. 6, Lab 3)
3. **Spread & shape** — IQR, standard deviation, skewness, kurtosis (ch. 7–8, Lab 5)
4. **Standardise** — percentiles, z-scores, the 68-95-99.7 lens (ch. 9, Lab 6)
5. **Audit extremes** — Tukey fences, the outlier court (ch. 10, Lab 6)
6. **Pair up** — covariance, correlation, cross tables (ch. 5, 11, Lab 7)
7. **Clean** — the inspection ritual and the cleaning funnel (ch. 12, Lab 4)
8. **Perform** — the complete end-to-end analysis (ch. 13, Lab 8 capstone)
9. **Engineer** — rebuild every statistic as production software (tutorials)
10. **Play** — Outlier Observatory, where outliers are things you can click

## Honesty notes

- `datasets/real_estate.csv` is **sample data** generated with a fixed random seed, modelled on
  the schema of public California real-estate transaction data. The schema is realistic; the rows
  are synthetic — and every book, lab and tutorial says so wherever the data appears.
- `datasets/imdb_1000.csv` is real data (the IMDB top-1000 list as distributed with public
  descriptive-statistics exercises).
- Both books are labelled **Draft Edition** on covers, headers and footers: content is complete
  and checked; corrections are welcome before the final edition.

## License

MIT © Sean Wong — the books' content, code listings, figures and comics are provided for
learning and classroom use.
