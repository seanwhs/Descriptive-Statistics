import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Base URL of the deployment ("/" locally, "/repo-name/" on GitHub Pages). */
export const BASE_URL = import.meta.env.BASE_URL || "/";

/** Resolve a path under the deployed site, honouring the router base. */
export function withBase(path: string): string {
  const clean = path.replace(/^\//, "");
  return `${BASE_URL}${clean}`;
}

/** Resolve a path under public/content (books, tutorials, figures...). */
export function contentPath(path: string): string {
  const clean = path.replace(/^\//, "");
  return `${BASE_URL}content/${clean}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
