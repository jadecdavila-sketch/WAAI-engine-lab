(function () {
  const CFG = window.KICKOFFS || { endpoint: "", pods: {} };
  const KEY = document.body.dataset.pod;
  const POD = CFG.pods[KEY];
  if (!POD) return;
  const $ = id => document.getElementById(id);
  const CHECK = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ET = "America/New_York";
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private browsing */ } }
  };
  let myId = store.get("kickoff-id");
  if (!myId) { myId = "v" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); store.set("kickoff-id", myId); }

  const options = POD.options.map(o => {
    const from = new Date(o.date + "T" + o.start + ":00-05:00"); // Eastern standard time in January
    return { id: o.id, from: from, to: new Date(from.getTime() + (CFG.minutes || 30) * 60000) };
  }).sort((a, b) => a.from - b.from);
  const known = new Set(options.map(o => o.id));

  const fmt = (d, zone, opts) => new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: zone }, opts)).format(d);
  const day = (d, zone) => fmt(d, zone, { weekday: "long", month: "short", day: "numeric" });
  const clock = (d, zone) => fmt(d, zone, { hour: "numeric", minute: "2-digit" }).replace(/\u202f/g, " ");
  const range = (o, zone) => {
    const a = clock(o.from, zone), b = clock(o.to, zone);
    return (a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a) + " to " + b;
  };
  const myZone = Intl.DateTimeFormat().resolvedOptions().timeZone || ET;
  // Only show a second line when the visitor's clock differs from Eastern.
  const localLine = o => {
    if (clock(o.from, myZone) === clock(o.from, ET) && day(o.from, myZone) === day(o.from, ET)) return "";
    const d = day(o.from, myZone) === day(o.from, ET) ? "" : day(o.from, myZone) + ", ";
    return d + range(o, myZone) + " your time";
  };

  const norm = s => String(s || "").replace(/\s+/g, " ").trim();
  const same = (a, b) => norm(a).toLowerCase() === norm(b).toLowerCase();
  const state = { mine: new Set(), name: store.get("kickoff-name") || "", others: new Map() };
  let timer = null, saving = false, dirty = false;

  const statusEl = $("status");
  const setStatus = (t, warn) => { statusEl.textContent = t; statusEl.classList.toggle("warn", !!warn); };

  function people() {
    const list = [];
    state.others.forEach(r => { if (!state.name || !same(r.name, state.name)) list.push(r); });
    if (state.mine.size) list.push({ name: state.name || "You", picks: state.mine });
    return list;
  }

  function render() {
    const all = people();
    const names = o => all.filter(r => r.picks.has(o.id)).map(r => r.name);
    options.forEach(o => {
      const b = document.querySelector('[data-id="' + o.id + '"]');
      const who = names(o);
      b.setAttribute("aria-pressed", state.mine.has(o.id) ? "true" : "false");
      b.querySelector(".who").textContent = who.join(", ");
    });
    const ul = $("leaders");
    ul.textContent = "";
    const scored = options.map(o => ({ o: o, who: names(o) })).filter(x => x.who.length);
    if (!scored.length) {
      const li = document.createElement("li"); li.textContent = "No picks yet."; ul.appendChild(li); return;
    }
    const top = Math.max.apply(null, scored.map(x => x.who.length));
    const n = all.filter(r => r.picks.size).length;
    scored.filter(x => x.who.length === top).forEach(x => {
      const li = document.createElement("li");
      const w = document.createElement("span"); w.className = "when"; w.textContent = day(x.o.from, ET) + ", " + range(x.o, ET) + " ET";
      const c = document.createElement("span"); c.className = "count"; c.textContent = top + " of " + n + (n === 1 ? " person" : " people") + " so far";
      li.append(w, c); ul.appendChild(li);
    });
  }

  function build() {
    const box = $("options");
    options.forEach(o => {
      const b = document.createElement("button"); b.type = "button"; b.className = "opt"; b.dataset.id = o.id;
      const bx = document.createElement("span"); bx.className = "box"; bx.innerHTML = CHECK;
      const tx = document.createElement("span"); tx.className = "txt";
      [["day", day(o.from, ET)], ["time", range(o, ET) + " ET"], ["local", localLine(o)], ["who", ""]].forEach(p => {
        if (p[0] === "local" && !p[1]) return;
        const s = document.createElement("span"); s.className = p[0]; s.textContent = p[1]; tx.appendChild(s);
      });
      b.append(bx, tx); box.appendChild(b);
      b.addEventListener("click", () => {
        state.mine.has(o.id) ? state.mine.delete(o.id) : state.mine.add(o.id);
        render(); save();
      });
    });
  }

  async function load() {
    if (!CFG.endpoint) { setStatus("Picks can't be saved yet. This page is still being set up.", true); return; }
    try {
      const res = await fetch(CFG.endpoint + "?pod=" + encodeURIComponent(KEY));
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      const others = new Map();
      (data.responses || []).forEach(r => {
        const rec = { name: norm(r.name), picks: new Set((r.picks || []).filter(p => known.has(p))) };
        if (r.id === myId) {
          if (!dirty && !saving) {
            state.mine = rec.picks;
            if (rec.name) { state.name = rec.name; store.set("kickoff-name", rec.name); if (document.activeElement !== $("myname")) $("myname").value = rec.name; }
          }
        } else others.set(r.id, rec);
      });
      state.others = others;
      adopt(); render();
      if (statusEl.dataset.load) { delete statusEl.dataset.load; setStatus(""); }
    } catch (e) {
      statusEl.dataset.load = "1";
      setStatus("Couldn't load everyone's picks. Check your connection and reload.", true);
    }
  }

  // Someone back on a second device: typing the same name brings her earlier picks with her.
  function adopt() {
    if (!state.name || state.mine.size || dirty || saving) return;
    state.others.forEach(r => { if (same(r.name, state.name)) state.mine = new Set(r.picks); });
  }

  function save() {
    if (!CFG.endpoint) { setStatus("Picks can't be saved yet. This page is still being set up.", true); return; }
    dirty = true;
    if (!state.name) { setStatus("Add your name so we know whose picks these are.", true); return; }
    setStatus("Saving…");
    clearTimeout(timer); timer = setTimeout(flush, 600);
  }

  async function flush() {
    if (saving || !dirty) return;
    saving = true; dirty = false;
    try {
      const res = await fetch(CFG.endpoint, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ pod: KEY, id: myId, name: state.name, picks: Array.from(state.mine).sort() })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      if (!dirty) setStatus("Saved. Thank you!");
    } catch (e) {
      setStatus("Couldn't save just now. Tap your time again in a moment.", true);
    } finally { saving = false; if (dirty) { clearTimeout(timer); timer = setTimeout(flush, 600); } }
  }

  $("podname").textContent = POD.name;
  document.title = POD.name + " kickoff times";
  build();
  const input = $("myname");
  input.value = state.name;
  input.addEventListener("change", () => {
    const was = state.name;
    state.name = norm(input.value).slice(0, 60);
    store.set("kickoff-name", state.name);
    adopt(); render();
    if (state.name && !same(was, state.name) && (state.mine.size || dirty)) save();
  });
  input.addEventListener("keydown", e => { if (e.key === "Enter") input.blur(); });
  render(); load();
  setInterval(() => { if (!document.hidden && !dirty && !saving) load(); }, 30000);
})();
