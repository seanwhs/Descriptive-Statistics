import type { ContentManifest, SearchEntry, BookMeta } from "./types";
import { contentPath } from "./utils";

/** Fetch and parse the seeded content manifest. */
export async function fetchManifest(): Promise<ContentManifest> {
  const res = await fetch(contentPath("manifest.json"));
  if (!res.ok) throw new Error(`manifest fetch failed: ${res.status}`);
  return (await res.json()) as ContentManifest;
}

/** Fetch the search index built from every book, lab and tutorial. */
export async function fetchSearchIndex(): Promise<SearchEntry[]> {
  const res = await fetch(contentPath("search-index.json"));
  if (!res.ok) throw new Error(`search index fetch failed: ${res.status}`);
  return (await res.json()) as SearchEntry[];
}

/** Fetch a markdown file (book chapter, lab or tutorial part). */
export async function fetchMarkdown(file: string): Promise<string> {
  const res = await fetch(contentPath(file));
  if (!res.ok) throw new Error(`content fetch failed for ${file}: ${res.status}`);
  return await res.text();
}

/** Split a markdown document into top-level chapter blocks for readers. */
export function chapterTitle(md: string): string {
  const h1 = md.split("\n").find((l) => l.startsWith("# "));
  return h1 ? h1.slice(2).trim() : "Untitled";
}

/** Order the main book's chapters for the reader sidebar. */
export function sortBookChapters(book: BookMeta): BookMeta["chapters"] {
  return [...book.chapters].sort((a, b) => a.slug.localeCompare(b.slug));
}

/** Naive but effective client-side scoring for the search page. */
export function scoreEntry(entry: SearchEntry, query: string): number {
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  const terms = q.split(/\s+/);
  let score = 0;
  const title = entry.title.toLowerCase();
  const headings = entry.headings.join(" ").toLowerCase();
  for (const term of terms) {
    if (title.includes(term)) score += 12;
    if (headings.includes(term)) score += 6;
    const hits = countOccurrences(entry.text, term);
    score += Math.min(hits, 20) * 2;
  }
  if (title === q || title.includes(q)) score += 10;
  return score;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let pos = haystack.indexOf(needle);
  while (pos !== -1) {
    count++;
    pos = haystack.indexOf(needle, pos + needle.length);
  }
  return count;
}

/** Build a short snippet around the first query hit. */
export function snippetFor(entry: SearchEntry, query: string, length = 160): string {
  const q = query.toLowerCase().trim().split(/\s+/)[0] ?? "";
  const text = entry.text;
  const idx = q ? text.indexOf(q) : -1;
  if (idx === -1) return text.slice(0, length) + (text.length > length ? "…" : "");
  const start = Math.max(0, idx - length / 3);
  return (start > 0 ? "…" : "") + text.slice(start, start + length).trim() + "…";
}
