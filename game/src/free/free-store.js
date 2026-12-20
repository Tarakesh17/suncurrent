// Free Flight persistence: discovered landmarks and the best flight log.
// Stored under suncurrent.free.v1 with an in-memory fallback when storage is blocked or corrupt.
import { POIS, POI_BY_ID } from '../data/pois.js';

const KEY = 'suncurrent.free.v1';

function getStorage() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage) return localStorage;
  } catch {
    // blocked storage access throws on the property read itself
  }
  return null;
}

function emptyData() {
  return { discovered: [], bestLog: null };
}

function sanitizeDiscovered(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  for (const id of list) {
    if (typeof id === 'string' && POI_BY_ID[id]) seen.add(id);
  }
  // keep stable POI order
  return POIS.map((p) => p.id).filter((id) => seen.has(id));
}

export function createFreeStore() {
  const storage = getStorage();
  let data = emptyData();

  try {
    const raw = storage ? storage.getItem(KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        data.discovered = sanitizeDiscovered(parsed.discovered);
        if (parsed.bestLog && typeof parsed.bestLog === 'object' && !Array.isArray(parsed.bestLog)) {
          const log = { ...parsed.bestLog };
          log.score = Number.isFinite(log.score) ? log.score : 0;
          data.bestLog = log;
        }
      }
    }
  } catch {
    data = emptyData();
  }

  function persist() {
    try {
      if (storage) {
        storage.setItem(KEY, JSON.stringify({ discovered: data.discovered, bestLog: data.bestLog }));
      }
    } catch {
      // private mode / blocked storage: keep the in-memory copy only
    }
  }

  return {
    /** Array of discovered POI ids (copy; order follows POIS). */
    getDiscovered() {
      return [...data.discovered];
    },
    isDiscovered(id) {
      return data.discovered.includes(id);
    },
    /** Returns true when the id is valid, known and newly added. */
    discover(id) {
      if (typeof id !== 'string' || !POI_BY_ID[id]) return false;
      if (data.discovered.includes(id)) return false;
      data.discovered.push(id);
      persist();
      return true;
    },
    /** Best flight log object (copy) or null. */
    getBestLog() {
      return data.bestLog ? { ...data.bestLog } : null;
    },
    /** Keeps the log with the highest score; first record is always accepted. Returns true if improved. */
    recordLog(log) {
      if (!log || typeof log !== 'object' || Array.isArray(log)) return false;
      const score = Number.isFinite(log.score) ? log.score : 0;
      if (data.bestLog) {
        const prevScore = Number.isFinite(data.bestLog.score) ? data.bestLog.score : -Infinity;
        if (!(score > prevScore)) return false;
      }
      data.bestLog = { ...log, score };
      persist();
      return true;
    },
    all() {
      return {
        discovered: [...data.discovered],
        bestLog: data.bestLog ? { ...data.bestLog } : null,
      };
    },
    reset() {
      data = emptyData();
      try {
        if (storage) storage.removeItem(KEY);
      } catch {
        // ignore blocked storage
      }
    },
  };
}
