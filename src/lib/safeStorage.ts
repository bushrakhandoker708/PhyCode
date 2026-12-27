/**
 * Some browsers refuse storage (blocked cookies, some private windows) or are full. Then every page would fail where it reads or saves.
 * This runs once, before any page: if storage cannot be used, it is replaced by one kept in memory for this visit only.
 * Nothing is saved for the next visit then, but the pages work.
 */
function memory(seed: Storage | null): Storage {
  const items = new Map<string, string>();
  try {
    for (let i = 0; seed && i < seed.length; i++) {
      const name = seed.key(i);
      if (name !== null) items.set(name, seed.getItem(name) ?? "");
    }
  } catch {
    // Nothing can be read: start empty.
  }
  return {
    get length() {
      return items.size;
    },
    key: (i: number) => Array.from(items.keys())[i] ?? null,
    getItem: (name: string) => (items.has(name) ? (items.get(name) as string) : null),
    setItem: (name: string, value: string) => void items.set(String(name), String(value)),
    removeItem: (name: string) => void items.delete(name),
    clear: () => items.clear(),
  };
}

function check(name: "localStorage" | "sessionStorage") {
  let store: Storage | null = null;
  try {
    store = window[name];
    const probe = "phycode-storage-check";
    store.setItem(probe, "1");
    store.removeItem(probe);
  } catch {
    try {
      Object.defineProperty(window, name, { configurable: true, value: memory(store) });
    } catch {
      // The browser does not allow it; the pages' own checks remain.
    }
  }
}

if (typeof window !== "undefined") {
  check("localStorage");
  check("sessionStorage");
}

export {};
