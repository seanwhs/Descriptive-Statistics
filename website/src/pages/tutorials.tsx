import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FlaskConical, BookMarked } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fetchManifest } from "@/lib/content";
import type { BookMeta } from "@/lib/types";

export function Tutorials() {
  const [workbook, setWorkbook] = useState<BookMeta | null>(null);
  const [parts, setParts] = useState<Awaited<ReturnType<typeof fetchManifest>>["tutorials"]>([]);

  useEffect(() => {
    fetchManifest().then((m) => {
      setParts(m.tutorials);
      setWorkbook(m.books.find((b) => b.id === "companion-workbook") ?? null);
    });
  }, []);

  return (
    <div className="container py-12">
      <Badge variant="secondary" className="mb-3">Engineering series</Badge>
      <h1 className="text-3xl font-bold tracking-tight">stattool — Engineering a Descriptive Statistics Engine</h1>
      <p className="mt-3 max-w-3xl text-muted-foreground leading-relaxed">
        Eight parts, from an empty folder to an installable, CI-tested command-line tool. Every part
        follows the same rhythm — Target, Concept, Implementation, Verification — and every listing is
        verified code, not pseudocode. By Part 7 you will have built a package whose statistics agree
        with the books to four decimal places.
      </p>

      <div className="mt-10 space-y-4">
        {parts.map((part) => (
          <Link key={part.slug} to={`/tutorials/${part.slug}`} className="block">
            <Card className="transition-all hover:shadow-md hover:border-primary/40">
              <CardHeader className="flex-row items-center gap-4 space-y-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-bold text-primary font-mono">
                  {String(part.order).padStart(2, "0")}
                </div>
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-base leading-snug">{part.title}</CardTitle>
                  <CardDescription className="mt-1 font-mono text-xs">{part.slug}.md</CardDescription>
                </div>
                <Badge variant="secondary" className="hidden sm:inline-flex whitespace-nowrap">
                  {part.status}
                </Badge>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </CardHeader>
            </Card>
          </Link>
        ))}
        {parts.length === 0 && <p className="text-muted-foreground">Loading parts…</p>}
      </div>

      {workbook && (
        <Card className="mt-12 border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FlaskConical className="h-5 w-5 text-primary" />
              Prefer guided practice?
            </CardTitle>
            <CardDescription className="max-w-2xl leading-relaxed">
              The Companion Workbook walks the same statistics as nine graded labs — with debugging
              corners, rubrics and complete answer keys. The series builds the engine; the workbook
              drills the statistics.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/books/workbook" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
              <BookMarked className="h-4 w-4" /> Open the workbook →
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
