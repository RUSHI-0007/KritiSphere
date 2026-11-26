/**
 * KritiSphere Storage Layer
 * LocalStorage repository with key-prefixing, schema versioning,
 * error handling (quota, private mode, parse error fallback),
 * and debounced batch writes.
 */

export const SCHEMA_VERSION = 2;
const KEY_PREFIX = 'kritisphere:v2:';
const VERSION_KEY = `${KEY_PREFIX}_schema_version`;

// In-memory debouncing timers
const writeTimers: Record<string, ReturnType<typeof setTimeout>> = {};

/**
 * Check and handle schema versioning
 */
export function checkSchemaVersion(onReset?: () => void): boolean {
  try {
    const storedVersionStr = localStorage.getItem(VERSION_KEY);
    const storedVersion = storedVersionStr ? parseInt(storedVersionStr, 10) : null;

    if (storedVersion === null || storedVersion !== SCHEMA_VERSION) {
      console.info(`[KritiSphere Storage] Migrating to schema version ${SCHEMA_VERSION}...`);
      // Clean up legacy unversioned keys
      const legacyKeys = Object.keys(localStorage).filter(
        (k) => k.startsWith('krtisphere_') || k.startsWith('KritiSphere_')
      );
      legacyKeys.forEach((k) => localStorage.removeItem(k));

      localStorage.setItem(VERSION_KEY, SCHEMA_VERSION.toString());
      if (onReset) onReset();
      return true; // Migration occurred
    }
  } catch (err) {
    console.warn('[KritiSphere Storage] Failed to verify schema version:', err);
  }
  return false;
}

/**
 * Load a value from localStorage with fallback
 */
export function load<T>(key: string, fallback: T): T {
  const fullKey = `${KEY_PREFIX}${key}`;
  try {
    const raw = localStorage.getItem(fullKey);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`[KritiSphere Storage] JSON parse failed for key "${fullKey}". Resetting to fallback.`, err);
    try {
      localStorage.removeItem(fullKey);
    } catch {
      // Ignore in restricted environments
    }
    return fallback;
  }
}

/**
 * Direct synchronous save
 */
function directSave<T>(key: string, value: T): void {
  const fullKey = `${KEY_PREFIX}${key}`;
  try {
    const serialized = JSON.stringify(value);
    localStorage.setItem(fullKey, serialized);
  } catch (err) {
    console.error(`[KritiSphere Storage] Failed to write key "${fullKey}" (Quota exceeded or private mode?):`, err);
  }
}

/**
 * Debounced save (~150ms) to prevent performance hits and localStorage thrashing
 */
export function save<T>(key: string, value: T, debounceMs = 150): void {
  if (writeTimers[key]) {
    clearTimeout(writeTimers[key]);
  }

  writeTimers[key] = setTimeout(() => {
    directSave(key, value);
    delete writeTimers[key];
  }, debounceMs);
}

/**
 * Flush any pending debounced writes immediately
 */
export function flushSave<T>(key: string, value: T): void {
  if (writeTimers[key]) {
    clearTimeout(writeTimers[key]);
    delete writeTimers[key];
  }
  directSave(key, value);
}

/**
 * Remove a specific key
 */
export function remove(key: string): void {
  const fullKey = `${KEY_PREFIX}${key}`;
  if (writeTimers[key]) {
    clearTimeout(writeTimers[key]);
    delete writeTimers[key];
  }
  try {
    localStorage.removeItem(fullKey);
  } catch (err) {
    console.warn(`[KritiSphere Storage] Failed to remove key "${fullKey}":`, err);
  }
}

/**
 * Clear all KritiSphere v2 keys from localStorage
 */
export function clearAll(): void {
  try {
    Object.keys(writeTimers).forEach((k) => {
      clearTimeout(writeTimers[k]);
      delete writeTimers[k];
    });

    const keysToRemove = Object.keys(localStorage).filter((k) => k.startsWith(KEY_PREFIX));
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(VERSION_KEY, SCHEMA_VERSION.toString());
  } catch (err) {
    console.error('[KritiSphere Storage] Failed to clear all items:', err);
  }
}

/**
 * Export all KritiSphere state to a JSON string
 */
export function exportAllData(): string {
  try {
    const data: Record<string, unknown> = {
      _kritisphereVersion: SCHEMA_VERSION,
      _exportedAt: new Date().toISOString(),
    };

    for (let i = 0; i < localStorage.length; i++) {
      const fullKey = localStorage.key(i);
      if (fullKey && fullKey.startsWith(KEY_PREFIX) && fullKey !== VERSION_KEY) {
        const subKey = fullKey.replace(KEY_PREFIX, '');
        try {
          const raw = localStorage.getItem(fullKey);
          if (raw) data[subKey] = JSON.parse(raw);
        } catch {
          // ignore corrupted keys in export
        }
      }
    }

    return JSON.stringify(data, null, 2);
  } catch (err) {
    console.error('[KritiSphere Storage] Failed to export data:', err);
    throw err;
  }
}

/**
 * Import state from a JSON string with validation
 */
export function importAllData(jsonString: string): { success: boolean; message: string; count: number } {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') {
      return { success: false, message: 'Invalid JSON format.', count: 0 };
    }

    let count = 0;
    Object.entries(parsed).forEach(([key, val]) => {
      if (!key.startsWith('_')) {
        directSave(key, val);
        count++;
      }
    });

    return { success: true, message: `Successfully imported ${count} collections.`, count };
  } catch (err) {
    console.error('[KritiSphere Storage] Failed to import data:', err);
    return { success: false, message: `Import error: ${(err as Error).message}`, count: 0 };
  }
}
