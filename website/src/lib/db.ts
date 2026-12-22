/** Tiny IndexedDB wrapper: one store for uploaded file blobs, one for metadata.
 * No external dependency - the API is small and the wrapper keeps pages clean. */
import type { LibraryItem } from "./types";

const DB_NAME = "stattool-library";
const DB_VERSION = 1;
const BLOBS = "blobs";
const META = "meta";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(BLOBS)) db.createObjectStore(BLOBS);
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const request = fn(t.objectStore(store));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
        t.oncomplete = () => db.close();
      }),
  );
}

export interface StoredUpload extends LibraryItem {
  blobKey: string;
}

export async function putUpload(item: StoredUpload, blob: Blob): Promise<void> {
  await tx(BLOBS, "readwrite", (s) => s.put(blob, item.blobKey));
  await tx(META, "readwrite", (s) => s.put(item));
}

export async function getMeta(): Promise<StoredUpload[]> {
  const all = await tx<StoredUpload[]>(META, "readonly", (s) => s.getAll() as IDBRequest<StoredUpload[]>);
  return all ?? [];
}

export async function getBlob(blobKey: string): Promise<Blob | undefined> {
  return tx<Blob | undefined>(BLOBS, "readonly", (s) => s.get(blobKey) as IDBRequest<Blob | undefined>);
}

export async function deleteUpload(item: StoredUpload): Promise<void> {
  await tx(BLOBS, "readwrite", (s) => s.delete(item.blobKey));
  await tx(META, "readwrite", (s) => s.delete(item.id));
}

export async function clearAll(): Promise<void> {
  await tx(BLOBS, "readwrite", (s) => s.clear());
  await tx(META, "readwrite", (s) => s.clear());
}
