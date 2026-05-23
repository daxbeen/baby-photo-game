import { openDB } from "idb";

const DB_NAME = "growth-photo-game";
const DB_VERSION = 1;
const STORE_CHILDREN = "children";
const LS_MATCHES = "growth-game-matches";

interface Child {
  id: string;
  name: string;
  babyPhoto: string;
  currentPhoto: string;
}

async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_CHILDREN)) {
        db.createObjectStore(STORE_CHILDREN, { keyPath: "id" });
      }
    },
  });
}

export async function saveChildren(children: Child[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(STORE_CHILDREN, "readwrite");
  await tx.store.clear();
  for (const child of children) {
    await tx.store.put(child);
  }
  await tx.done;
}

export async function loadChildren(): Promise<Child[]> {
  const db = await getDB();
  return db.getAll(STORE_CHILDREN);
}

export function saveMatches(matches: Record<string, string>): void {
  try {
    localStorage.setItem(LS_MATCHES, JSON.stringify(matches));
  } catch {
    // localStorage full — silently skip
  }
}

export function loadMatches(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LS_MATCHES);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function clearMatches(): void {
  localStorage.removeItem(LS_MATCHES);
}
