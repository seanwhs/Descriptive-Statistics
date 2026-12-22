import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileDown, BookOpen, PenLine, ListChecks } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fetchManifest } from "@/lib/content";
import { contentPath } from "@/lib/utils";
import type { BookMeta } from "@/lib/types";
import { Button } from "@/components/ui/button";

const BOOK_COPY: Record<string, { blurb: string; icon: typeof BookOpen; label: string }> = {
  "main-book": {
    blurb:
      "14 chapters from populations to correlation: the four-question framework, worked examples on real data, every formula derived, every listing runnable.",
    icon: BookOpen,
    label: "The Main Book",
  },
  "companion-workbook": {
    blurb:
      "9 hands-on labs with guided exercises, debugging corners, architecture worksheets, checklists, rubrics — and complete worked answer keys.",
    icon: PenLine,
    label: "The Companion Workbook",
  },
};

export function Books() {
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchManifest()
      .then((m) => setBooks(m.books))
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <div className="container py-12">
      <Badge variant="secondary" className="mb-3">Draft Edition</Badge>
      <h1 className="text-3xl font-bold tracking-tight">The Books</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground leading-relaxed">
        Read both books in full here — every chapter, figure and listing — or download the
        publication-grade PDF. Both books share one dataset and one set of conventions.
      </p>

      {error && (
        <p className="mt-6 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          Content failed to load: {error}. If you deployed to GitHub Pages, confirm the site was
          built with <code className="font-mono">VITE_BASE=/repo-name/</code>.
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {books.map((book) => {
          const copy = BOOK_COPY[book.id];
          const Icon = copy?.icon ?? BookOpen;
          return (
            <Card key={book.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <Badge variant="accent">Draft Edition</Badge>
                </div>
                <CardTitle className="text-xl mt-3">{book.title}</CardTitle>
                <CardDescription className="leading-relaxed">
                  {copy?.blurb ?? book.subtitle}
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-auto space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ListChecks className="h-4 w-4" />
                  {book.chapters.length} chapters · Sean Wong
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/books/${book.id === "main-book" ? "main" : "workbook"}`}>
                    <Button className="gap-2">
                      <BookOpen className="h-4 w-4" /> Read online
                    </Button>
                  </Link>
                  <a href={contentPath(book.pdf)} download>
                    <Button variant="outline" className="gap-2">
                      <FileDown className="h-4 w-4" /> Download PDF
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {books.length === 0 && !error && <p className="text-muted-foreground">Loading books…</p>}
      </div>
    </div>
  );
}
