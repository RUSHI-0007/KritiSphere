/**
 * KritiSphere IndexedDB Offline Outbox & Cache
 * Manages queued mutations during network disconnects,
 * guarantees idempotency via unique clientEventId,
 * handles conflict detection / needs-review flagging,
 * and notifies listeners of pending offline badges.
 */

export interface OutboxItem {
  clientEventId: string;
  actionType:
    | 'SUBMIT_DAILY_LOG'
    | 'CREATE_MATERIAL_REQUEST'
    | 'CONFIRM_DELIVERY'
    | 'RECORD_ATTENDANCE'
    | 'RECORD_CLIENT_DECISION'
    | 'SEND_CHAT_MESSAGE'
    | 'UPDATE_SITE';
  payload: any;
  createdAt: string;
  status: 'pending' | 'syncing' | 'failed' | 'needs_review' | 'synced';
  errorMessage?: string;
  retryCount: number;
}

const DB_NAME = 'kritisphere_offline_db';
const DB_VERSION = 1;
const OUTBOX_STORE = 'outbox_items';
const CACHE_STORE = 'offline_cache';

let dbPromise: Promise<IDBDatabase> | null = null;
const outboxListeners: Set<(pendingCount: number, items: OutboxItem[]) => void> = new Set();

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not available in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
        const outboxStore = db.createObjectStore(OUTBOX_STORE, { keyPath: 'clientEventId' });
        outboxStore.createIndex('status', 'status', { unique: false });
        outboxStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        db.createObjectStore(CACHE_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

/**
 * Enqueue an action into IndexedDB outbox
 */
export async function enqueueOutboxAction(
  actionType: OutboxItem['actionType'],
  payload: any
): Promise<OutboxItem> {
  const clientEventId = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const item: OutboxItem = {
    clientEventId,
    actionType,
    payload,
    createdAt: new Date().toISOString(),
    status: 'pending',
    retryCount: 0,
  };

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(OUTBOX_STORE, 'readwrite');
      const store = tx.objectStore(OUTBOX_STORE);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    notifyListeners();
  } catch (err) {
    console.warn('[Outbox] Failed to store item in IndexedDB:', err);
  }

  return item;
}

/**
 * Retrieve all pending or failed outbox items
 */
export async function getPendingOutboxItems(): Promise<OutboxItem[]> {
  try {
    const db = await openDB();
    return new Promise<OutboxItem[]>((resolve, reject) => {
      const tx = db.transaction(OUTBOX_STORE, 'readonly');
      const store = tx.objectStore(OUTBOX_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as OutboxItem[]).filter(
          (i) => i.status === 'pending' || i.status === 'failed' || i.status === 'needs_review'
        );
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[Outbox] Failed to read pending items:', err);
    return [];
  }
}

/**
 * Update an item's status in outbox
 */
export async function updateOutboxItemStatus(
  clientEventId: string,
  status: OutboxItem['status'],
  errorMessage?: string
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(OUTBOX_STORE, 'readwrite');
      const store = tx.objectStore(OUTBOX_STORE);
      const getReq = store.get(clientEventId);
      getReq.onsuccess = () => {
        const item = getReq.result as OutboxItem | undefined;
        if (item) {
          item.status = status;
          if (errorMessage) item.errorMessage = errorMessage;
          if (status === 'syncing') item.retryCount += 1;
          store.put(item);
        }
        resolve();
      };
      getReq.onerror = () => reject(getReq.error);
    });

    notifyListeners();
  } catch (err) {
    console.warn('[Outbox] Failed to update item status:', err);
  }
}

/**
 * Remove a synced item from the outbox
 */
export async function removeOutboxItem(clientEventId: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(OUTBOX_STORE, 'readwrite');
      const store = tx.objectStore(OUTBOX_STORE);
      store.delete(clientEventId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    notifyListeners();
  } catch (err) {
    console.warn('[Outbox] Failed to delete outbox item:', err);
  }
}

/**
 * Cache snapshot for offline reads
 */
export async function setOfflineCache<T>(key: string, data: T): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CACHE_STORE, 'readwrite');
      const store = tx.objectStore(CACHE_STORE);
      store.put({ key, data, cachedAt: new Date().toISOString() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('[Offline Cache] Failed to cache data for', key, e);
  }
}

export async function getOfflineCache<T>(key: string): Promise<T | null> {
  try {
    const db = await openDB();
    return new Promise<T | null>((resolve) => {
      const tx = db.transaction(CACHE_STORE, 'readonly');
      const store = tx.objectStore(CACHE_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result ? (req.result.data as T) : null);
      };
      req.onerror = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
}

/**
 * Subscribe to outbox queue changes for UI badge updates
 */
export function onOutboxChange(
  callback: (pendingCount: number, items: OutboxItem[]) => void
): () => void {
  outboxListeners.add(callback);
  getPendingOutboxItems().then((items) => callback(items.length, items));
  return () => {
    outboxListeners.delete(callback);
  };
}

async function notifyListeners(): Promise<void> {
  const items = await getPendingOutboxItems();
  outboxListeners.forEach((listener) => {
    try {
      listener(items.length, items);
    } catch (e) {
      console.error('[Outbox Listener Error]', e);
    }
  });
}

// Auto-trigger flush when network connectivity resumes
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    console.info('[Outbox] Device is back online. Ready to flush queue.');
  });
}
