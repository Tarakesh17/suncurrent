// Personal-best persistence per mission. Wrapped so a blocked localStorage never breaks flying.
const KEY = 'suncurrent.best.v1';

export function createBestStore() {
  let data = {};
  try {
    const raw = window.localStorage.getItem(KEY);
    data = raw ? JSON.parse(raw) : {};
    if (!data || typeof data !== 'object') data = {};
  } catch {
    data = {};
  }

  return {
    get(id) {
      const e = data[id];
      return e && typeof e.score === 'number' ? e : null;
    },
    record(id, score, grade) {
      const prev = data[id];
      if (prev && prev.score >= score) return false;
      data[id] = { score, grade };
      try {
        window.localStorage.setItem(KEY, JSON.stringify(data));
      } catch {
        // private mode: keep the in-memory best only
      }
      return true;
    },
    all() { return { ...data }; },
    // Replace the whole table (used by shot staging / tests) and persist it like record().
    setAll(map) {
      const next = {};
      if (map && typeof map === 'object') {
        for (const id of Object.keys(map)) {
          const e = map[id];
          if (e && typeof e.score === 'number') next[id] = { score: e.score, grade: typeof e.grade === 'string' ? e.grade : 'C' };
        }
      }
      data = next;
      try {
        window.localStorage.setItem(KEY, JSON.stringify(data));
      } catch {
        // private mode: keep the in-memory table only
      }
      return { ...data };
    },
  };
}
