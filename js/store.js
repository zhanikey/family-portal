/*
 * FamilyStore: a tiny document store used by the portal's pages.
 *
 * It mirrors the small slice of the Firestore API the pages use:
 *   const db = await FamilyStore.open("movie-night");
 *   const ref = db.doc("app/state");
 *   ref.set(obj)                -> Promise
 *   ref.onSnapshot(snap => ...) -> snap.exists, snap.data()
 *
 * This version keeps data in the browser's localStorage, so it lives on
 * one device only. To share data between phones, swap the body of
 * open() for a Firebase/Firestore connection; the pages need no change.
 */
(function () {
  const listeners = new Map(); // storageKey -> Set<fn>

  function snap(raw) {
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch (e) { data = null; }
    return { exists: data !== null, data: () => data };
  }

  function emit(k, raw) {
    (listeners.get(k) || []).forEach(fn => { try { fn(snap(raw)); } catch (e) { console.error(e); } });
  }

  // Changes made in another tab of the same browser.
  window.addEventListener("storage", e => { if (e.key && listeners.has(e.key)) emit(e.key, e.newValue); });

  function open(namespace) {
    localStorage.setItem("__fp_probe", "1"); localStorage.removeItem("__fp_probe"); // throws if storage is blocked
    return Promise.resolve({
      doc(path) {
        const k = "fp:" + namespace + ":" + path;
        return {
          set(obj) {
            try {
              const raw = JSON.stringify(obj);
              localStorage.setItem(k, raw);
              emit(k, raw);
              return Promise.resolve();
            } catch (e) { return Promise.reject(e); }
          },
          onSnapshot(fn) {
            if (!listeners.has(k)) listeners.set(k, new Set());
            listeners.get(k).add(fn);
            setTimeout(() => fn(snap(localStorage.getItem(k))), 0);
            return () => listeners.get(k).delete(fn);
          }
        };
      }
    });
  }

  window.FamilyStore = { open };
})();
