import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { SavedRecording } from '../types/voice';

interface VoiceVaultDB extends DBSchema {
  recordings: {
    key: string;
    value: SavedRecording;
    indexes: { 'by-date': string };
  };
  app_state: {
    key: string;
    value: Record<string, unknown>;
  };
}

const DB_NAME = 'thanham-studio-vault';
const DB_VERSION = 2;
const STORE_NAME = 'recordings';
const STATE_STORE_NAME = 'app_state';
const PROGRESS_BACKUP_KEY = 'progress_v1';

let dbPromise: Promise<IDBPDatabase<VoiceVaultDB>> | null = null;

function getDb(): Promise<IDBPDatabase<VoiceVaultDB>> {
  if (!dbPromise) {
    dbPromise = openDB<VoiceVaultDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('by-date', 'createdAt');
        }
        if (!db.objectStoreNames.contains(STATE_STORE_NAME)) {
          db.createObjectStore(STATE_STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function saveProgressBackup(data: Record<string, unknown>): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STATE_STORE_NAME, data, PROGRESS_BACKUP_KEY);
  } catch {
    // Ignore in restricted environments
  }
}

export async function loadProgressBackup(): Promise<Record<string, unknown> | undefined> {
  try {
    const db = await getDb();
    return await db.get(STATE_STORE_NAME, PROGRESS_BACKUP_KEY);
  } catch {
    return undefined;
  }
}

export async function saveRecording(recording: SavedRecording): Promise<void> {
  const db = await getDb();
  await db.put(STORE_NAME, recording);
}

export async function listRecordings(): Promise<SavedRecording[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex(STORE_NAME, 'by-date');
  return all.reverse(); // newest first
}

export async function getRecordingById(id: string): Promise<SavedRecording | undefined> {
  const db = await getDb();
  return db.get(STORE_NAME, id);
}

export async function getBaselineRecording(): Promise<SavedRecording | undefined> {
  const all = await listRecordings();
  // Oldest baseline recording represents "Ngày 1 – Bản ghi gốc"
  const baselines = all.filter((r) => r.isBaseline);
  return baselines.length > 0 ? baselines[baselines.length - 1] : undefined;
}

export async function getLatestRecording(excludeId?: string): Promise<SavedRecording | undefined> {
  const all = await listRecordings();
  return all.find((r) => r.id !== excludeId);
}

export async function deleteRecording(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, id);
}

export async function getStorageUsageBytes(): Promise<number> {
  const all = await listRecordings();
  return all.reduce((sum, rec) => sum + (rec.blob?.size ?? 0), 0);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
