/**
 * KritiSphere Simulated Real-Time Multi-Tab Sync
 * Leverages BroadcastChannel & window 'storage' events so tabs on the
 * same device stay in sync immediately without needing an actual server.
 */

export const TAB_ID = Math.random().toString(36).substring(2, 9);
const CHANNEL_NAME = 'kritisphere:live_sync_v2';

export interface SyncMessage {
  senderTabId: string;
  collection: string;
  action: 'create' | 'update' | 'delete' | 'reset' | 'import';
  toastMessage?: string;
  timestamp: number;
}

export type SyncListener = (msg: SyncMessage) => void;
export type ToastListener = (toast: { id: string; message: string; type?: 'info' | 'success' | 'warning' }) => void;

let broadcastChannel: BroadcastChannel | null = null;
const syncListeners: Set<SyncListener> = new Set();
const toastListeners: Set<ToastListener> = new Set();

try {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    broadcastChannel.onmessage = (event: MessageEvent<SyncMessage>) => {
      handleIncomingMessage(event.data);
    };
  }
} catch (e) {
  console.warn('[Live Sync] BroadcastChannel not supported; falling back to storage events.', e);
}

// Fallback to storage event for browsers where BroadcastChannel is unavailable
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === `${CHANNEL_NAME}_pulse` && event.newValue) {
      try {
        const msg = JSON.parse(event.newValue) as SyncMessage;
        handleIncomingMessage(msg);
      } catch {
        // Ignore parse errors
      }
    }
  });
}

function handleIncomingMessage(msg: SyncMessage): void {
  // Ignore our own tab's events to prevent infinite loops
  if (msg.senderTabId === TAB_ID) return;

  syncListeners.forEach((listener) => {
    try {
      listener(msg);
    } catch (err) {
      console.error('[Live Sync] Error in sync listener:', err);
    }
  });

  if (msg.toastMessage) {
    showToast(msg.toastMessage, 'info');
  }
}

/**
 * Broadcast an update to other open tabs
 */
export function broadcastSync(
  collection: string,
  action: 'create' | 'update' | 'delete' | 'reset' | 'import' = 'update',
  toastMessage?: string
): void {
  const message: SyncMessage = {
    senderTabId: TAB_ID,
    collection,
    action,
    toastMessage,
    timestamp: Date.now(),
  };

  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage(message);
    } catch (err) {
      console.warn('[Live Sync] Failed to post via BroadcastChannel:', err);
    }
  }

  // Also write to localStorage pulse key for cross-tab storage event triggers
  try {
    localStorage.setItem(`${CHANNEL_NAME}_pulse`, JSON.stringify(message));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Subscribe to cross-tab sync events
 */
export function onLiveSync(listener: SyncListener): () => void {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

/**
 * Subscribe to toast notifications
 */
export function onToast(listener: ToastListener): () => void {
  toastListeners.add(listener);
  return () => {
    toastListeners.delete(listener);
  };
}

/**
 * Dispatch a local toast
 */
export function showToast(message: string, type: 'info' | 'success' | 'warning' = 'info'): void {
  const toastObj = {
    id: `toast-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
    message,
    type,
  };
  toastListeners.forEach((l) => {
    try {
      l(toastObj);
    } catch (e) {
      console.error('[Toast] Error:', e);
    }
  });
}
