import { LogBlock, LogCategory } from '../types/archive';

export interface LogDraftData {
  step: 1 | 2;
  category: LogCategory;
  code: string;
  codeManuallyEdited: boolean;
  title: string;
  subtitle: string;
  date: string;
  youtubeUrl: string;
  blocks: LogBlock[];
  updatedAt: number;
}

const DB_NAME = 'atlantis_archive_drafts_v1';
const STORE_NAME = 'drafts';
const DRAFT_KEY = 'current_log_draft';
const DRAFT_OPEN_FLAG = 'atlantis_log_draft_open_v1';
const DRAFT_FALLBACK_LS_KEY = 'atlantis_log_draft_text_fallback_v1';

function openDraftDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function setLogDraftOpenFlag(isOpen: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    if (isOpen) {
      window.localStorage.setItem(DRAFT_OPEN_FLAG, '1');
    } else {
      window.localStorage.removeItem(DRAFT_OPEN_FLAG);
    }
  } catch {
    // Ignore storage restriction
  }
}

export function hasOpenLogDraftFlag(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(DRAFT_OPEN_FLAG) === '1';
  } catch {
    return false;
  }
}

export async function saveLogDraft(draft: LogDraftData): Promise<void> {
  try {
    const db = await openDraftDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(draft, DRAFT_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      db.close();
    }
  } catch {
    // Fallback below
  }

  // Also mirror text-only metadata in localStorage as a fast resilience backup
  try {
    const lightBlocks = draft.blocks.map((b) =>
      b.type === 'image' && b.url && b.url.length > 50000 ? { ...b, url: '' } : b
    );
    window.localStorage.setItem(
      DRAFT_FALLBACK_LS_KEY,
      JSON.stringify({ ...draft, blocks: lightBlocks })
    );
  } catch {
    // Ignore quota errors
  }
}

export async function loadLogDraft(): Promise<LogDraftData | null> {
  try {
    const db = await openDraftDb();
    if (db) {
      const result = await new Promise<LogDraftData | null>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(DRAFT_KEY);
          req.onsuccess = () => resolve((req.result as LogDraftData) || null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      db.close();
      if (result) return result;
    }
  } catch {
    // Fallback below
  }

  try {
    const raw = window.localStorage.getItem(DRAFT_FALLBACK_LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LogDraftData;
  } catch {
    return null;
  }
}

export async function clearLogDraft(): Promise<void> {
  setLogDraftOpenFlag(false);
  try {
    window.localStorage.removeItem(DRAFT_FALLBACK_LS_KEY);
  } catch {}
  try {
    const db = await openDraftDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(DRAFT_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      db.close();
    }
  } catch {}
}
