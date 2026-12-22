import * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Boxes, Trash2, Download, UploadCloud, FileText, Image as ImageIcon,
  Video, BookOpen, ScrollText, RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  clearAll, deleteUpload, getBlob, getMeta, putUpload, type StoredUpload,
} from "@/lib/db";
import { contentPath, cn, formatBytes } from "@/lib/utils";
import { fetchManifest } from "@/lib/content";
import type { LibraryItem } from "@/lib/types";

const KIND_META: Record<LibraryItem["kind"], { label: string; accept: string; icon: typeof FileText }> = {
  book: { label: "Books (docx/pdf)", accept: ".docx,.pdf", icon: BookOpen },
  doc: { label: "Docs (md/txt)", accept: ".md,.txt,.markdown", icon: FileText },
  comic: { label: "Comics (images)", accept: ".png,.jpg,.jpeg,.webp,.gif", icon: ImageIcon },
  video: { label: "Videos (mp4)", accept: ".mp4,.webm", icon: Video },
  story: { label: "Stories (md/txt)", accept: ".md,.txt", icon: ScrollText },
};

const KIND_ORDER: LibraryItem["kind"][] = ["book", "doc", "comic", "video", "story"];

export function Library() {
  const [uploads, setUploads] = useState<StoredUpload[]>([]);
  const [seeded, setSeeded] = useState<LibraryItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);

  const refresh = () => {
    getMeta().then(setUploads).catch(() => setUploads([]));
    fetchManifest()
      .then((m) => setSeeded(m.library))
      .catch(() => setSeeded([]));
  };

  useEffect(refresh, []);

  const handleUpload = async (files: FileList | null, kind: LibraryItem["kind"]) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      const item: StoredUpload = {
        id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        kind,
        title: file.name.replace(/\.[^.]+$/, ""),
        description: `${file.type || "unknown type"} · uploaded ${new Date().toLocaleDateString()}`,
        mime: file.type || "application/octet-stream",
        size: file.size,
        addedAt: new Date().toISOString(),
        origin: "uploaded",
        blobKey: `blob-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      };
      await putUpload(item, file);
    }
    setNotice(`Added ${files.length} item${files.length > 1 ? "s" : ""} to your library (stored in this browser).`);
    refresh();
  };

  const exportManifest = () => {
    const manifest = {
      generatedBy: "stattool-learning-hub library",
      exportedAt: new Date().toISOString(),
      items: uploads.map(({ blobKey, ...rest }) => ({ ...rest, file: `library/${rest.title}` })),
      note: "Metadata manifest. To commit content back to the repo, copy the exported files into website/public/content/library/ and place this manifest at public/content/library-manifest.json.",
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "library-manifest.json";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Manifest exported — commit it alongside the exported files to persist the library in the repo.");
  };

  const importManifest = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const text = await files[0].text();
      const doc = JSON.parse(text) as { items?: LibraryItem[] };
      const items = doc.items ?? [];
      for (const item of items) {
        await putUpload(
          { ...item, id: `${item.id}-import-${Date.now()}`, origin: "seeded", blobKey: `import-${Date.now()}-${Math.random().toString(36).slice(2)}` },
          new Blob([`Registered from manifest: ${item.file ?? item.title}`], { type: "text/plain" }),
        );
      }
      setNotice(`Imported ${items.length} manifest entries (files register as placeholders; re-upload originals to attach blobs).`);
      refresh();
    } catch (e) {
      setNotice(`Import failed: ${String(e)}`);
    }
  };

  const grouped = useMemo(() => {
    const all = [...seeded, ...uploads];
    return KIND_ORDER.map((kind) => ({
      kind,
      items: all.filter((i) => i.kind === kind),
    }));
  }, [seeded, uploads]);

  return (
    <div className="container py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="secondary" className="mb-3">Dynamic content</Badge>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Boxes className="h-7 w-7 text-primary" /> Content Library
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground leading-relaxed">
            Upload and categorise books, docs, comics, videos and stories. Uploads persist in your
            browser via IndexedDB; the manifest exports as JSON so the library can be committed back
            to the repository. Seeded suite content is listed alongside your uploads.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={exportManifest} disabled={uploads.length === 0}>
            <Download className="h-4 w-4" /> Export manifest
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => importInput.current?.click()}>
            <UploadCloud className="h-4 w-4" /> Import manifest
          </Button>
          <Button
            variant="ghost"
            className="gap-2 text-destructive hover:text-destructive"
            onClick={() => {
              if (window.confirm("Delete ALL uploaded items from this browser?")) {
                clearAll().then(() => {
                  setNotice("Local library cleared.");
                  refresh();
                });
              }
            }}
          >
            <RefreshCw className="h-4 w-4" /> Reset
          </Button>
          <input
            ref={importInput}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => importManifest(e.target.files)}
          />
        </div>
      </div>

      {notice && (
        <p className="mt-4 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 text-sm text-primary">
          {notice}
        </p>
      )}

      <Tabs defaultValue="book" className="mt-8">
        <TabsList>
          {KIND_ORDER.map((kind) => (
            <TabsTrigger key={kind} value={kind} className="gap-1.5">
              {React.createElement(KIND_META[kind].icon, { className: "h-4 w-4" })}
              <span className="hidden sm:inline">{KIND_META[kind].label}</span>
              <span className="sm:hidden">{kind}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {grouped.map(({ kind, items }) => (
          <TabsContent key={kind} value={kind} className="mt-6">
            <UploadZone kind={kind} onFiles={(files) => handleUpload(files, kind)} inputRef={fileInput} />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onDelete={
                    item.origin === "uploaded"
                      ? () =>
                          (async () => {
                            const stored = uploads.find((u) => u.id === item.id);
                            if (stored) {
                              await deleteUpload(stored);
                              refresh();
                            }
                          })()
                      : undefined
                  }
                />
              ))}
              {items.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Nothing here yet — upload above, or see the seeded content tabs.
                </p>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function UploadZone({
  kind,
  onFiles,
  inputRef,
}: {
  kind: LibraryItem["kind"];
  onFiles: (files: FileList | null) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const meta = KIND_META[kind];
  const [drag, setDrag] = useState(false);
  const localRef = useRef<HTMLInputElement>(null);
  const ref = inputRef as React.MutableRefObject<HTMLInputElement>;

  return (
    <div
      className={cn(
        "rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors cursor-pointer",
        drag ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
      )}
      onClick={() => localRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        onFiles(e.dataTransfer.files);
      }}
    >
      <meta.icon className="mx-auto h-8 w-8 text-muted-foreground" />
      <p className="mt-2 text-sm font-medium">
        Drop {meta.label.toLowerCase()} here, or click to choose
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Stored locally in your browser (IndexedDB) — export the manifest to commit content to the repo.
      </p>
      <input
        ref={localRef}
        type="file"
        accept={meta.accept}
        multiple
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
        onClick={(e) => e.stopPropagation()}
      />
      {/* hidden shared input kept for external triggers */}
      <input ref={ref} type="file" className="hidden" tabIndex={-1} aria-hidden="true" />
    </div>
  );
}

function ItemCard({ item, onDelete }: { item: LibraryItem; onDelete?: () => void }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  const preview = async () => {
    if (item.origin !== "uploaded") return;
    const stored = item as StoredUpload;
    const blob = await getBlob(stored.blobKey);
    if (!blob) return;
    setBlobUrl(URL.createObjectURL(blob));
  };

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const isImage = item.mime?.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(item.file ?? "");
  const isVideo = item.mime?.startsWith("video/") || /\.(mp4|webm)$/i.test(item.file ?? "");
  const isPdf = item.mime === "application/pdf" || /\.pdf$/i.test(item.file ?? "");

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm font-semibold leading-snug">{item.title}</CardTitle>
          <Badge variant={item.origin === "seeded" ? "secondary" : "default"}>{item.origin}</Badge>
        </div>
        <CardDescription className="text-xs">{item.description}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto space-y-2">
        {item.size != null && <p className="text-xs text-muted-foreground">{formatBytes(item.size)}</p>}
        <div className="flex flex-wrap gap-2">
          {item.origin === "seeded" && item.file && (
            <a href={contentPath(item.file)} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="gap-1.5">
                <FileText className="h-3.5 w-3.5" /> Open
              </Button>
            </a>
          )}
          {item.origin === "uploaded" && (
            <Button size="sm" variant="outline" className="gap-1.5" onClick={preview}>
              <FileText className="h-3.5 w-3.5" /> Preview
            </Button>
          )}
          {item.origin === "uploaded" && blobUrl && (
            <a href={blobUrl} download={item.title}>
              <Button size="sm" variant="secondary" className="gap-1.5">
                <Download className="h-3.5 w-3.5" /> Save
              </Button>
            </a>
          )}
          {onDelete && (
            <Button size="sm" variant="ghost" className="gap-1.5 text-destructive hover:text-destructive" onClick={onDelete}>
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
          )}
        </div>
        {blobUrl && isImage && <img src={blobUrl} alt={item.title} className="mt-2 rounded-md max-h-40 object-cover" />}
        {blobUrl && isVideo && <video src={blobUrl} controls className="mt-2 rounded-md w-full" />}
        {blobUrl && isPdf && (
          <a href={blobUrl} target="_blank" rel="noreferrer" className="text-xs text-primary underline">
            Open PDF preview
          </a>
        )}
      </CardContent>
    </Card>
  );
}
