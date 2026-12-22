export interface ChapterMeta {
  slug: string;
  title: string;
  file: string;
}

export interface BookMeta {
  id: string; // "main-book" | "companion-workbook"
  title: string;
  subtitle: string;
  draftEdition: true;
  author: string;
  pdf: string;
  chapters: ChapterMeta[];
}

export interface TutorialPart {
  slug: string;
  title: string;
  file: string;
  status: string;
  order: number;
}

export interface LibraryItem {
  id: string;
  kind: "book" | "doc" | "comic" | "video" | "story";
  title: string;
  description: string;
  file?: string; // seeded path under content/ (optional for uploads)
  mime?: string;
  size?: number;
  addedAt: string; // ISO date
  origin: "seeded" | "uploaded";
}

export interface ContentManifest {
  generatedBy: string;
  books: BookMeta[];
  tutorials: TutorialPart[];
  library: LibraryItem[];
}

export interface SearchEntry {
  id: string;
  collection: "main-book" | "companion-workbook" | "tutorials";
  title: string;
  path: string; // router path, e.g. /books/main/ch-03
  file: string; // content file
  headings: string[];
  text: string; // lowercase plain text for full-text search
}
