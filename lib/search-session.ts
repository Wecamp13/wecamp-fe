export function createSearchSession(prefix: string) {
  const memory = new Map<string, string>();

  function remember(key: string, value: string) {
    try {
      sessionStorage.setItem(prefix + key, value);
      memory.delete(key);
    } catch {
      // Fall back to memory only when the browser refuses a write.
      memory.set(key, value);
      if (memory.size > 50) {
        const oldest = memory.keys().next().value;
        if (oldest) memory.delete(oldest);
      }
    }
  }

  function read(key: string) {
    if (memory.has(key)) return memory.get(key);
    try {
      return sessionStorage.getItem(prefix + key) ?? undefined;
    } catch {
      return undefined;
    }
  }

  function clear() {
    memory.clear();
    try {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i);
        if (key?.startsWith(prefix)) sessionStorage.removeItem(key);
      }
    } catch {
      // Browser storage may be unavailable during logout.
    }
  }

  return { remember, read, clear };
}
