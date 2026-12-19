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
  };
}
