/*
 * FamilyStore: a tiny document store used by the portal's pages.
 *
 *   const db = await FamilyStore.open("movie-night");
 *   const ref = db.doc("app/state");
 *   ref.set(obj)                -> Promise
 *   ref.onSnapshot(snap => ...) -> snap.exists, snap.data()
 *
 * If js/firebase-config.js sets FIREBASE_CONFIG, data lives in Firestore
 * under families/<family code>/..., shared by every phone that has opened
 * the family link (…/?family=<code>) once. Otherwise it stays in this
 * browser's localStorage.
 */
(function () {
  const SDK = "https://www.gstatic.com/firebasejs/13.4.0/";
  const FAMILY_KEY = "fp_family";

  // Pick up ?family=CODE from this page or the portal page, and remember it.
  function familyCode() {
    for (const w of [window, window.parent]) {
      try {
        const c = new URLSearchParams(w.location.search).get("family");
        if (c) { localStorage.setItem(FAMILY_KEY, c); break; }
      } catch (e) {}
    }
    return localStorage.getItem(FAMILY_KEY);
  }

  function loadScript(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = () => fail(new Error("Couldn't load " + src));
      document.head.appendChild(s);
    });
  }

  function loadConfig() {
    if ("FIREBASE_CONFIG" in window) return Promise.resolve(window.FIREBASE_CONFIG);
    const here = document.currentScript || [...document.scripts].find(s => /store\.js/.test(s.src));
    const base = here ? here.src.replace(/store\.js.*$/, "") : "js/";
    return loadScript(base + "firebase-config.js?v=24").then(() => window.FIREBASE_CONFIG, () => null);
  }
  const configReady = loadConfig();

  // ---- Firestore backend ----
  let fsPromise = null;
  function firestore(cfg) {
    if (!fsPromise) fsPromise = loadScript(SDK + "firebase-app-compat.js")
      .then(() => loadScript(SDK + "firebase-firestore-compat.js"))
      .then(() => { if (!firebase.apps.length) firebase.initializeApp(cfg); return firebase.firestore(); });
    return fsPromise;
  }

  function unpack(d) {
    if (!d) return null;
    if (typeof d.json === "string") { try { return JSON.parse(d.json); } catch (e) { return null; } }
    return d;
  }

  async function openFirestore(cfg, namespace) {
    const code = familyCode();
    if (!code) throw new Error("No family code on this phone yet. Open the family link once.");
    const fs = await firestore(cfg);
    return {
      doc(path) {
        const ref = fs.doc("families/" + code + "/" + namespace + "/" + path.replace(/\//g, "_"));
        return {
          // Stored as one JSON string: Firestore can't hold arrays inside arrays.
          set: obj => ref.set({ json: JSON.stringify(obj) }),
          onSnapshot: (fn, onErr) => ref.onSnapshot(s => fn({ exists: s.exists, data: () => unpack(s.data()) }),
                                           e => { console.error("FamilyStore:", e); if (onErr) onErr(e); })
        };
      }
    };
  }

  // ---- localStorage backend ----
  const listeners = new Map();
  const snap = raw => { let d = null; try { d = raw ? JSON.parse(raw) : null; } catch (e) {} return { exists: d !== null, data: () => d }; };
  const emit = (k, raw) => (listeners.get(k) || []).forEach(fn => { try { fn(snap(raw)); } catch (e) { console.error(e); } });
  window.addEventListener("storage", e => { if (e.key && listeners.has(e.key)) emit(e.key, e.newValue); });

  function openLocal(namespace) {
    localStorage.setItem("__fp_probe", "1"); localStorage.removeItem("__fp_probe");
    return {
      doc(path) {
        const k = "fp:" + namespace + ":" + path;
        return {
          set(obj) {
            try { const raw = JSON.stringify(obj); localStorage.setItem(k, raw); emit(k, raw); return Promise.resolve(); }
            catch (e) { return Promise.reject(e); }
          },
          onSnapshot(fn) {
            if (!listeners.has(k)) listeners.set(k, new Set());
            listeners.get(k).add(fn);
            setTimeout(() => fn(snap(localStorage.getItem(k))), 0);
            return () => listeners.get(k).delete(fn);
          }
        };
      }
    };
  }

  async function open(namespace) {
    const cfg = await configReady;
    return cfg ? openFirestore(cfg, namespace) : openLocal(namespace);
  }

  // Google sign-in, used by the locked Finance tab. Resolves to null without a Firebase config.
  async function account() {
    const cfg = await configReady;
    if (!cfg) return null;
    const fs = await firestore(cfg);
    if (!firebase.auth) await loadScript(SDK + "firebase-auth-compat.js");
    return { auth: firebase.auth(), fs, firebase, code: familyCode() };
  }

  window.FamilyStore = { open, familyCode, account };
})();
