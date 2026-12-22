import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { fetchManifest, fetchMarkdown } from "@/lib/content";
import { Button } from "@/components/ui/button";
import type { TutorialPart } from "@/lib/types";

export function TutorialReader() {
  const { part: partParam } = useParams();
  const navigate = useNavigate();
  const [parts, setParts] = useState<TutorialPart[]>([]);
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchManifest()
      .then((m) => setParts([...m.tutorials].sort((a, b) => a.order - b.order)))
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!parts.length || !partParam) return;
    const part = parts.find((p) => p.slug === partParam);
    if (!part) {
      setError(`Unknown part "${partParam}"`);
      return;
    }
    fetchMarkdown(part.file)
      .then(setMarkdown)
      .catch((e) => setError(String(e)));
    window.scrollTo(0, 0);
  }, [parts, partParam]);

  const idx = parts.findIndex((p) => p.slug === partParam);
  const prev = idx > 0 ? parts[idx - 1] : null;
  const next = idx >= 0 && idx < parts.length - 1 ? parts[idx + 1] : null;

  if (error) {
    return (
      <div className="container py-12 text-destructive">
        {error}. <Link to="/tutorials" className="underline">Back to the series</Link>.
      </div>
    );
  }
  if (!markdown) {
    return <div className="container py-12 text-muted-foreground">Loading part…</div>;
  }

  return (
    <div className="container py-8 max-w-4xl">
      <Link to="/tutorials" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All parts
      </Link>
      <article className="mt-4 min-w-0">
        <Markdown>{markdown}</Markdown>
      </article>

      <div className="mt-12 flex items-center justify-between gap-3 border-t pt-6">
        {prev ? (
          <Button variant="outline" className="gap-2" onClick={() => navigate(`/tutorials/${prev.slug}`)}>
            <ArrowLeft className="h-4 w-4" /> Part {prev.order}
          </Button>
        ) : (
          <span />
        )}
        {next ? (
          <Button className="gap-2" onClick={() => navigate(`/tutorials/${next.slug}`)}>
            Part {next.order}: {next.title.split("—").pop()?.trim().slice(0, 24)} <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Link to="/game" className="text-sm text-primary hover:underline">
            Take a break — play the Outlier Observatory →
          </Link>
        )}
      </div>
    </div>
  );
}
