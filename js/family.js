/* Shared helpers for the portal's pages. */
window.Family = (function () {
  const NAMES = ["Zhanike", "Serik"], EM = ["🌸", "🎧"];
  const esc = s => { const d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; };
  const attr = s => esc(s).replace(/"/g, "&quot;");

  // Who is holding this phone (shared with Movie Night).
  function me() { try { return localStorage.getItem("mn_me"); } catch (e) { return null; } }
  function setMe(i) { try { localStorage.setItem("mn_me", String(i)); } catch (e) {} }
  function whoPicker(el, done) {
    el.innerHTML = `<p style="font-size:24px;font-weight:800;margin:0 0 12px">Who's holding this phone? 👀</p><div class="row">${NAMES.map((n, i) => `<button class="pri" data-me="${i}">${EM[i]} ${esc(n)}</button>`).join("")}</div>`;
    el.querySelectorAll("[data-me]").forEach(b => b.onclick = () => { setMe(b.dataset.me); done(); });
  }
  function whoFooter() {
    const m = me();
    return `<p class="mu" style="margin-top:28px">This phone is ${NAMES.map((n, i) => `<button class="sm ${m === String(i) ? "on" : ""}" data-setme="${i}">${EM[i]} ${esc(n)}</button>`).join(" ")}</p>`;
  }
  function bindWhoFooter(el, rerender) { el.querySelectorAll("[data-setme]").forEach(b => b.onclick = () => { setMe(b.dataset.setme); rerender(); }); }

  // Dates, in local time.
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const monday = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -((x.getDay() + 6) % 7)); };
  const weekdays = start => [0, 1, 2, 3, 4].map(i => addDays(start, i));
  const dayName = d => d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
  const weekLabel = start => { const e = addDays(start, 4), o = { day: "numeric", month: "short" }; return start.toLocaleDateString(undefined, o) + " – " + e.toLocaleDateString(undefined, o); };

  // Open documents and call onChange(data) once all have loaded and after every change.
  async function connect(el, sources, onChange) {
    const data = {}, refs = {}, loaded = new Set();
    const t = setTimeout(() => { if (loaded.size < sources.length) el.innerHTML = '<p class="mu">Couldn’t load the saved data. Try reloading the page.</p>'; }, 12000);
    for (const [name, ns, path] of sources) {
      let db;
      try { db = await FamilyStore.open(ns); }
      catch (e) { clearTimeout(t); el.innerHTML = `<p class="mu">Couldn’t open saved data. ${esc(e.message || e)}</p>`; return null; }
      refs[name] = db.doc(path);
      refs[name].onSnapshot(s => {
        data[name] = s.exists ? s.data() : null; loaded.add(name);
        if (loaded.size === sources.length) { clearTimeout(t); onChange(data); }
      });
    }
    return refs;
  }

  return { NAMES, EM, esc, attr, me, setMe, whoPicker, whoFooter, bindWhoFooter, iso, addDays, monday, weekdays, dayName, weekLabel, connect };
})();
