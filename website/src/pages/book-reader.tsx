import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, FileDown, ListTree } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { fetchManifest, fetchMarkdown, sortBookChapters } from "@/lib/content";
import { contentPath } from "@/lib/utils";
import type { BookMeta, ChapterMeta } from "@/lib/types";
import { Button } from "@/components/ui/button";

interface ReaderState {
  book: BookMeta;
  chapter: ChapterMeta;
  markdown: string;
}

const READER_KEY = "stattool-progress";

function readProgress(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(READER_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function writeProgress(bookId: string, chapterSlug: string) {
  const state = readProgress();
  state[bookId] = chapterSlug;
  localStorage.setItem(READER_KEY, JSON.stringify(state));
}

export function BookReader({ bookId }: { bookId: string }) {
  const { chapter: chapterParam } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<ReaderState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchManifest()
      .then((m) => {
        if (!alive) return;
        const book = m.books.find((b) => b.id === bookId);
        if (!book) throw new Error(`unknown book ${bookId}`);
        const chapters = sortBookChapters(book);
        const slug = chapterParam ?? readProgress()[bookId] ?? chapters[0]?.slug;
        const chapter = chapters.find((c) => c.slug === slug) ?? chapters[0];
        return fetchMarkdown(chapter.file).then((md) => setState({ book, chapter, markdown: md }));
      })
      .catch((e) => alive && setError(String(e)));
    return () => {
      alive = false;
    };
  }, [bookId, chapterParam]);

  const chapters = useMemo(() => (state ? sortBookChapters(state.book) : []), [state]);
  const idx = state ? chapters.findIndex((c) => c.slug === state.chapter.slug) : -1;
  const prev = idx > 0 ? chapters[idx - 1] : null;
  const next = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;
  const percent = state && chapters.length ? Math.round(((idx + 1) / chapters.length) * 100) : 0;

  useEffect(() => {
    if (state) writeProgress(bookId, state.chapter.slug);
  }, [state, bookId]);

  if (error) {
    return (
      <div className="container py-12 text-destructive">
        Failed to load book content: {error}. Deployed sites must be built with the correct VITE_BASE.
      </div>
    );
  }
  if (!state) {
    return <div className="container py-12 text-muted-foreground">Loading chapter…</div>;
  }

  const navTo = (slug?: string) => {
    if (slug) navigate(`/books/${bookId === "main-book" ? "main" : "workbook"}/${slug}`);
  };

  return (
    <div className="container py-8">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="accent">Draft Edition</Badge>
        <h1 className="text-lg font-semibold">{state.book.title}</h1>
        <a
          href={contentPath(state.book.pdf)}
          download
          className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium hover:bg-secondary transition-colors"
        >
          <FileDown className="h-4 w-4" /> PDF
        </a>
      </div>

      <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
        <ListTree className="h-3.5 w-3.5" />
        Chapter {idx + 1} of {chapters.length}
        <Progress value={percent} className="max-w-[220px]" />
        {percent}%
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* chapter navigation */}
        <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto thin-scroll">
          <nav className="space-y-1 pb-4">
            {chapters.map((c) => (
              <button
                key={c.slug}
                onClick={() => navTo(c.slug)}
                className={
                  "w-full rounded-md px-3 py-2 text-left text-sm transition-colors " +
                  (c.slug === state.chapter.slug
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground")
                }
              >
                <span className="block line-clamp-2">{c.title}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* chapter content */}
        <article className="min-w-0">
          <Markdown>{state.markdown}</Markdown>

          <div className="mt-10 flex items-center justify-between gap-3 border-t pt-6">
            {prev ? (
              <Button variant="outline" className="gap-2" onClick={() => navTo(prev.slug)}>
                <ArrowLeft className="h-4 w-4" /> {chapterTitleLike(prev.title)}
              </Button>
            ) : (
              <span />
            )}
            {next ? (
              <Button className="gap-2" onClick={() => navTo(next.slug)}>
                {chapterTitleLike(next.title)} <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Link to="/tutorials" className="text-sm text-primary hover:underline">
                Continue with the tutorial series →
              </Link>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}

/** Shorten long chapter titles for the pager buttons. */
function chapterTitleLike(title: string): string {
  const cleaned = title.replace(/^Chapter \d+ — /, "").replace(/^Lab \d+ — /, "");
  return cleaned.length > 26 ? cleaned.slice(0, 24) + "…" : cleaned;
}
