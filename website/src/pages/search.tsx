import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search as SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { fetchSearchIndex, scoreEntry, snippetFor } from "@/lib/content";
import type { SearchEntry } from "@/lib/types";

const COLLECTION_LABEL: Record<SearchEntry["collection"], string> = {
  "main-book": "Main Book",
  "companion-workbook": "Workbook",
  tutorials: "Tutorials",
};

export function Search() {
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchSearchIndex()
      .then(setIndex)
      .catch((e) => setError(String(e)));
  }, []);

  const results = useMemo(() => {
    if (!index || !query.trim()) return [];
    return index
      .map((entry) => ({ entry, score: scoreEntry(entry, query) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 30);
  }, [index, query]);

  return (
    <div className="container py-12 max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">Search the suite</h1>
      <p className="mt-2 text-muted-foreground">
        Full-text search across every book chapter, workbook lab and tutorial part — {index?.length ?? "…"} pages indexed.
      </p>

      <div className="relative mt-6">
        <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try: median, Bessel, Tukey fences, correlation is not causation…"
          className="pl-9 h-12 text-base"
        />
      </div>

      {error && (
        <p className="mt-6 text-sm text-destructive">Search index failed to load: {error}</p>
      )}

      <div className="mt-6 space-y-3">
        {results.map(({ entry, score }) => (
          <Link key={entry.id} to={entry.path}>
            <Card className="transition-colors hover:border-primary/40">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{COLLECTION_LABEL[entry.collection]}</Badge>
                  <span className="font-semibold text-sm">{entry.title}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{score}</span>
                </div>
                {entry.headings.length > 0 && (
                  <div className="mt-1 text-xs text-muted-foreground line-clamp-1">
                    {entry.headings.slice(0, 4).join(" · ")}
                  </div>
                )}
                <p className="mt-2 text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                  {snippetFor(entry, query)}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
        {index && query.trim() && results.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No matches for “{query}”. Try a statistic name: mean, IQR, kurtosis, Pareto…
          </p>
        )}
        {index && !query.trim() && (
          <p className="text-sm text-muted-foreground">
            Type above to search {index.length} indexed pages. Everything is searched locally in your
            browser — nothing leaves this page.
          </p>
        )}
      </div>
    </div>
  );
}
