# From Math to Code — Learning Hub (website)

The interactive half of the **Descriptive Statistics: From Math to Code** suite.
Fully self-contained, fully static: both books, the whole workbook and the complete
`stattool` tutorial series are readable online; the polished PDFs are downloadable;
a 3D game teaches outliers; search runs locally; your own content uploads persist
in the browser via IndexedDB.

**Stack (locked):** React 19 · Vite 6 · TypeScript · Tailwind CSS 3 (shadcn-style
components) · React Three Fiber + drei · React Router DOM v7.

## Run locally

```bash
npm ci            # deterministic install from package-lock.json
npm run dev       # http://localhost:5173
```

(or `npm install && npm run dev` — same result)

## Production build — the exact GitHub Pages reproduction

```bash
VITE_BASE=/RepoName/ npm run build
npx serve dist -s
# open http://localhost:3000/RepoName/
```

`RepoName` must match the GitHub repository the site will be deployed under — the
workflow injects it automatically (below), but a local build needs it spelled out.
Building without `VITE_BASE` defaults the base to `/`, which is correct for local
dev and root-domain hosting.

## Features

- **Learning hub** — both books chapter-by-chapter with a sidebar, reading progress
  (localStorage), figures, formula blocks and highlighted code with copy buttons.
- **Tutorial reader** — all 8 stattool parts with syntax-highlighted, copyable listings.
- **PDF downloads** — both book PDFs, seeded into `public/content/books/`.
- **Outlier Observatory** — a React Three Fiber game: click floating orbs to remove
  suspected outliers and watch the mean flee toward the crowd while the median holds.
- **Search** — client-side full-text search over 31 indexed pages (no server, no keys).
- **Content library** — upload books (`.docx/.pdf`), docs (`.md/.txt`), comics (images),
  videos (`.mp4`) and stories; stored in IndexedDB; manifest export/import as JSON so
  the library can be committed back to the repository.

## Deployment guarantees

This folder deploys correctly in two layouts **without any edits**:

1. **Monorepo** — push this repository as-is; `.github/workflows/deploy-pages.yml`
   (at the repo root) detects `website/`, runs `npm ci`, injects
   `VITE_BASE=/${{ github.event.repository.name }}/`, builds, copies
   `index.html → 404.html` (SPA fallback for React Router), adds `.nojekyll`,
   and publishes.
2. **Standalone** — copy the *contents* of this folder into a fresh repository root;
   the same workflow detects the layout and performs the identical build.

Why blank-page-proof: every asset URL is produced by Vite with the injected `base`
(`vite.config.ts` uses `process.env.VITE_BASE ?? "/"`), the router uses
`<BrowserRouter basename={import.meta.env.BASE_URL}>`, and every content fetch is
routed through `withBase()`/`contentPath()` — no hard-coded absolute `/assets` or
`/content` paths anywhere. `package-lock.json` is committed and synced with
`package.json`, so CI's `npm ci` is deterministic.

## Content seeding

`public/content/` is the seeded library:

```text
public/content/
├── manifest.json          # books (chapter lists), tutorials, library items
├── search-index.json      # prebuilt full-text index (31 pages)
├── books/
│   ├── main-book/         # ch-00 … ch-13 + appendix (markdown, same source as the docx)
│   ├── companion-workbook/# lab-00 … lab-08
│   ├── main-book.pdf
│   └── companion-workbook.pdf
├── tutorials/             # part-00 … part-07 (markdown)
├── figures/               # 20 book figures (PNG)
├── comics/                # 6 suite cartoons (PNG)
├── videos/                # mean-vs-median-lesson.mp4 (seeded sample lesson)
└── datasets/              # csv files served for download
```

Regenerate the manifest and search index after editing content:

```bash
python3 ../scripts/build_manifest.py     # from the suite root's scripts/ folder
```

## Verification checklist (all confirmed before release)

- [x] `npm ci` installs deterministically from the committed lockfile
- [x] `VITE_BASE=/name/ npm run build` emits `/name/assets/...` URLs
- [x] `dist/404.html` present (SPA fallback) — also produced by CI
- [x] Manifest, chapters, figures, PDFs and video all serve 200 under the base path
- [x] Browser smoke test: home, book reader and 3D game mount without console errors
