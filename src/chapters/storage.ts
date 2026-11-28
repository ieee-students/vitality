const DB_NAME = "sb-vitality";
const STORE = "files";
const MEMBERSHIP_KEY = "chapters-membership";
const ACTIVITY_KEY = "chapters-activity";

export interface StoredMembership {
  text: string;
  fileName: string;
  importedAt: string;
}

export interface StoredActivity {
  text: string;
  year: number;
  importedAt: string;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open browser storage."));
  });
}

async function readKey<T>(key: string): Promise<T | null> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(STORE, "readonly").objectStore(STORE).get(key);
      request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Could not read browser storage."));
    });
  } finally {
    database.close();
  }
}

async function writeKey(key: string, value: StoredMembership | StoredActivity): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).put(value, key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not save browser storage."));
    });
  } finally {
    database.close();
  }
}

export function loadStoredMembership(): Promise<StoredMembership | null> {
  return readKey<StoredMembership>(MEMBERSHIP_KEY);
}

export function loadStoredActivity(): Promise<StoredActivity | null> {
  return readKey<StoredActivity>(ACTIVITY_KEY);
}

export function saveStoredMembership(file: StoredMembership): Promise<void> {
  return writeKey(MEMBERSHIP_KEY, file);
}

export function saveStoredActivity(file: StoredActivity): Promise<void> {
  return writeKey(ACTIVITY_KEY, file);
}

export async function deleteStoredChapters(): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readwrite");
      const store = transaction.objectStore(STORE);
      store.delete(MEMBERSHIP_KEY);
      store.delete(ACTIVITY_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not clear chapter data."));
    });
  } finally {
    database.close();
  }
}
