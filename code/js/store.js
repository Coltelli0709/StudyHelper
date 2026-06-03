/**
 * Store — LocalStorage abstraction layer.
 * Each module has its own namespace to avoid key collisions.
 *
 * Interface:
 *   Store.get(key)          — read parsed JSON (or null)
 *   Store.set(key, val)     — write JSON
 *   Store.remove(key)       — delete
 *   Store.namespace(prefix) — returns a scoped { get, set, remove }
 *
 * All reads return a fallback (empty array / empty object / null)
 * so callers don't need null checks for common types.
 */
const Store = (() => {
  const _raw = {
    get(key) {
      try {
        const v = localStorage.getItem(key);
        return v !== null ? JSON.parse(v) : null;
      } catch {
        return null;
      }
    },
    set(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch (e) {
        console.warn('[Store] write failed:', e);
      }
    },
    remove(key) {
      localStorage.removeItem(key);
    },
  };

  /** Create a scoped store with automatic prefix. */
  function namespace(prefix) {
    const p = `ai_math_${prefix}_`;
    return {
      get(key, fallback = null) {
        const v = _raw.get(p + key);
        return v !== null ? v : fallback;
      },
      set(key, val) {
        _raw.set(p + key, val);
      },
      remove(key) {
        _raw.remove(p + key);
      },
      /** Return all keys matching the namespace. */
      keys() {
        const out = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(p)) out.push(k.slice(p.length));
        }
        return out;
      },
    };
  }

  return { ..._raw, namespace };
})();
