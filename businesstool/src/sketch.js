/* Heat · plan de afaceri: schițe la scară ale spațiului (bucătărie, sală, depozit).
   Modul de sine stătător, montat de part3.js în blocul „schite” (secțiunea Operațiuni).
   Datele stau în colecția `sketches` (un document pe schiță: încăperea în mm, obiectele cu cote și poziții),
   adică în același tabel `plan_docs` ca restul planului. Desenul e SVG cu viewBox în milimetri:
   obiectele se trag cu mouse-ul sau cu degetul, se rotesc, se cotează; schița se exportă PNG. */
window.HeatSketch = (function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#0D0D0D", SOFT = "#5F5A52", RED = "#611923", YELLOW = "#F0B823", PAPER = "#FFFFFF", GRID = "#E9E6DB", GRID2 = "#D3CEBE";
  const FONT = "Barlow, 'Segoe UI', Arial, sans-serif", FONT_D = "'Barlow Condensed', 'Arial Narrow', Arial, sans-serif";
  const CATS = {
    frig: { n: "Frig", f: "#DCEBF7", s: "#2F6EA6" },
    cald: { n: "Cald (gătit, holding)", f: "#F9DDD3", s: "#A3402E" },
    prep: { n: "Prep", f: "#FBEBC2", s: "#96660F" },
    spalare: { n: "Spălare", f: "#D6F0EC", s: "#1F7A6B" },
    depozit: { n: "Depozit", f: "#E8E6DF", s: "#5F5A52" },
    client: { n: "Sală / clienți", f: "#DFF0D8", s: "#2F6B35" },
    constructie: { n: "Construcție", f: "#4A4A4A", s: "#0D0D0D", ink: "#FFFFFF" },
    text: { n: "Etichetă text", f: "none", s: "none" },
    custom: { n: "Altceva", f: "#FFFFFF", s: "#0D0D0D" }
  };
  /* Biblioteca: o = din oferta de echipamente Heat (cotele din desenul furnizorului), restul blocuri generice. */
  const LIB = [
    { k: "true-t19", n: "Frigider 1 ușă", m: "TRUE T-19F-HC", w: 686, d: 623, c: "frig", o: 1 },
    { k: "ayr-vm101", n: "Vacuum marinator (pe roți)", m: "Ayr King VM101-220", w: 686, d: 770, c: "prep", o: 1 },
    { k: "ayr-bsm40", n: "Breading station", m: "Ayr King BSM-40", w: 1321, d: 838, c: "prep", o: 1 },
    { k: "hp-hc5", n: "Holding cabinet", m: "Henny Penny HC-5", w: 628, d: 806, c: "cald", o: 1 },
    { k: "cartofi", n: "Stație dublă cartofi (holding)", m: "CPDSDC800", w: 800, d: 700, c: "cald", o: 1 },
    { k: "friteuza-p", n: "Friteuză sub presiune", m: "", w: 900, d: 840, c: "cald", o: 1 },
    { k: "spalator2", n: "Spălător legume / prep 2 cuve", m: "", w: 1100, d: 600, c: "spalare", o: 1 },
    { k: "masa-frig3", n: "Masă frigorifică 3 uși", m: "banana pudding / prep rece", w: 1800, d: 700, c: "frig", o: 1 },
    { k: "chiuveta", n: "Chiuveta bucătarului", m: "", w: 450, d: 450, c: "spalare", o: 1 },
    { k: "friteuza", n: "Friteuză deschisă", m: "", w: 400, d: 800, c: "cald" },
    { k: "cuptor", n: "Cuptor / grill", m: "", w: 900, d: 800, c: "cald" },
    { k: "masa-lucru", n: "Masă de lucru inox", m: "", w: 1200, d: 700, c: "prep" },
    { k: "masa-lucru-l", n: "Masă de lucru inox lungă", m: "", w: 1800, d: 700, c: "prep" },
    { k: "frig2", n: "Frigider 2 uși", m: "", w: 1370, d: 800, c: "frig" },
    { k: "congelator", n: "Congelator ladă", m: "", w: 1000, d: 700, c: "frig" },
    { k: "gheata", n: "Mașină de gheață", m: "", w: 560, d: 700, c: "frig" },
    { k: "spalat-maini", n: "Chiuvetă spălat pe mâini", m: "", w: 400, d: 400, c: "spalare" },
    { k: "spalat-vase", n: "Mașină de spălat vase", m: "", w: 600, d: 600, c: "spalare" },
    { k: "raft", n: "Raft inox 4 polițe", m: "", w: 1200, d: 500, c: "depozit" },
    { k: "gunoi", n: "Coș de gunoi", m: "", w: 500, d: 500, c: "depozit" },
    { k: "vestiar", n: "Dulap vestiar", m: "", w: 600, d: 500, c: "depozit" },
    { k: "tejghea", n: "Tejghea / counter", m: "", w: 2000, d: 700, c: "client" },
    { k: "pos", n: "Casă de marcat / POS", m: "", w: 600, d: 600, c: "client" },
    { k: "vitrina", n: "Vitrină caldă", m: "", w: 1200, d: 700, c: "client" },
    { k: "pickup", n: "Raft pickup livrări", m: "", w: 1000, d: 400, c: "client" },
    { k: "masa2", n: "Masă 2 persoane", m: "", w: 700, d: 700, c: "client" },
    { k: "masa4", n: "Masă 4 persoane", m: "", w: 1200, d: 700, c: "client" },
    { k: "scaun", n: "Scaun", m: "", w: 450, d: 450, c: "client" },
    { k: "bancheta", n: "Banchetă", m: "", w: 1500, d: 500, c: "client" },
    { k: "usa", n: "Ușă", m: "", w: 900, d: 150, c: "constructie" },
    { k: "fereastra", n: "Fereastră / ghișeu", m: "", w: 1200, d: 150, c: "constructie" },
    { k: "perete", n: "Perete despărțitor", m: "", w: 2000, d: 120, c: "constructie" },
    { k: "stalp", n: "Stâlp", m: "", w: 300, d: 300, c: "constructie" },
    { k: "text", n: "Etichetă text", m: "", w: 1400, d: 300, c: "text" },
    { k: "custom", n: "Bloc personalizat", m: "", w: 1000, d: 600, c: "custom" }
  ];
  const FILTERS = [["oferta", "Oferta Heat"], ["bucatarie", "Bucătărie"], ["sala", "Sală"], ["constructie", "Construcție"], ["tot", "Toate"]];
  const DEFAULT_ROOM = { w: 6000, d: 4500 };
  /* Bucătăria din schița furnizorului de echipamente (Încăperea 05, 27,4 m²): pozițiile sunt aproximative, cotele cele din desen. */
  const TEMPLATE = { name: "Bucătărie · Încăperea 05", room: { w: 6100, d: 4490 },
    note: "Pornită de la schița furnizorului de echipamente. Pozițiile sunt aproximative; cotele echipamentelor sunt cele din desen.",
    items: [["true-t19", 0, 100], ["ayr-vm101", 0, 810], ["ayr-bsm40", 0, 1470, 90],
      ["true-t19", 2050, 70], ["true-t19", 2730, 70], ["true-t19", 3410, 70], ["true-t19", 4090, 70],
      ["friteuza-p", 1950, 1810, 0, { d: 686 }], ["friteuza-p", 1950, 2470, 0, { d: 839 }],
      ["hp-hc5", 2890, 1780, 90], ["cartofi", 2890, 2460],
      ["spalator2", 5500, 1265, 90], ["masa-frig3", 5400, 2405, 90], ["chiuveta", 4910, 4040]] };

  let ctx = null, root = null, state = "loading", loaded = false, ui = null;
  const docs = {}, views = {}, dirty = {}, saveT = {};
  let cur = null, sel = null, full = false, filter = "oferta", query = "", pendingDraw = false;
  let drag = null, pinch = null; const pointers = new Map();
  let snap = 50; try { const s = parseInt(localStorage.getItem("heat-sk-snap"), 10); if (!isNaN(s)) snap = s; } catch (e) { /* fără memorie */ }

  /* ── utilitare ── */
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function sv(tag, attrs) { const n = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach((k) => { if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]); }); return n; }
  function txt(x, y, s, attrs) { const t = sv("text", Object.assign({ x, y, "font-family": FONT, fill: INK, style: "user-select:none;pointer-events:none" }, attrs || {})); t.textContent = s; return t; }
  function newId() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function fmtM(mm) { return (mm / 1000).toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " m"; }
  function fmtArea(r) { return (r.w * r.d / 1e6).toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " m²"; }
  function fmtMm(it) { return it.w + " × " + it.d + " mm"; }
  function ew(it) { return it.rot % 180 ? it.d : it.w; }
  function ed(it) { return it.rot % 180 ? it.w : it.d; }
  function roundTo(v, s) { return s > 0 ? Math.round(v / s) * s : Math.round(v); }
  function clampN(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function libItem(k) { return LIB.find((l) => l.k === k); }
  function mk(k, x, y, rot, over) { const l = libItem(k) || libItem("custom"); return Object.assign({ id: newId(), k: l.k, n: l.n, m: l.m, w: l.w, d: l.d, c: l.c, x, y, rot: rot || 0, note: "" }, over || {}); }
  function doc() { return cur ? docs[cur] : null; }
  function items() { const d = doc(); return d ? d.items : []; }
  function itemById(id) { return items().find((i) => i.id === id) || null; }
  function ids() { return Object.keys(docs).sort((a, b) => (docs[a].createdAt || 0) - (docs[b].createdAt || 0)); }
  function canWrite() { return !!(ctx && ctx.canWrite()); }
  function slug(s) { return String(s || "schita").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "schita"; }
  function arm(btn, label, confirmLabel, action) {
    btn.addEventListener("click", () => {
      if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = label; action(); return; }
      btn.dataset.armed = "1"; btn.textContent = confirmLabel;
      setTimeout(() => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = label; } }, 4000);
    });
  }
  function field(label, input) { const f = el("div", "field"); const l = el("label", "", label); l.htmlFor = input.id; f.appendChild(l); f.appendChild(input); return f; }
  function input(id, type, value, attrs) { const i = el("input"); i.type = type; i.id = id; i.value = value === null || value === undefined ? "" : value; Object.keys(attrs || {}).forEach((k) => i.setAttribute(k, attrs[k])); if (!canWrite()) i.disabled = true; return i; }

  /* ── date ── */
  function save(id, now) {
    const d = docs[id]; if (!d || !ctx) return;
    d.updatedAt = Date.now(); d.updatedBy = ctx.uid || "";
    dirty[id] = true; clearTimeout(saveT[id]);
    const run = () => {
      delete saveT[id];
      ctx.db.doc("sketches/" + id).set(clone(d)).then(() => { dirty[id] = false; ctx.log("sketch:" + id, "schiță"); renderHint(); }).catch((e) => { dirty[id] = false; ctx.fail(e); });
    };
    if (now) run(); else saveT[id] = setTimeout(run, 600);
  }
  function flushAll() { Object.keys(saveT).forEach((id) => { clearTimeout(saveT[id]); delete saveT[id]; const d = docs[id]; if (d && ctx) ctx.db.doc("sketches/" + id).set(clone(d)).catch(() => {}); }); }
  function createSketch(fromTemplate) {
    if (!canWrite()) return;
    const n = ids().length; const id = newId();
    const d = fromTemplate
      ? { name: TEMPLATE.name, room: clone(TEMPLATE.room), note: TEMPLATE.note, items: TEMPLATE.items.map((t) => mk(t[0], t[1], t[2], t[3], t[4])) }
      : { name: n ? "Schiță " + (n + 1) : "Bucătărie", room: clone(DEFAULT_ROOM), note: "", items: [] };
    d.createdAt = Date.now(); d.createdBy = ctx.uid || "";
    docs[id] = d; cur = id; sel = null; delete views[id];
    save(id, true); ctx.logNow(fromTemplate ? "schiță nouă din ofertă" : "schiță nouă"); draw();
    try { localStorage.setItem("heat-sk-cur", id); } catch (e) { /* */ }
  }
  function duplicateSketch() {
    const d = doc(); if (!d || !canWrite()) return;
    const id = newId(); const c = clone(d); c.name = d.name + " (copie)"; c.items.forEach((it) => { it.id = newId(); }); c.createdAt = Date.now(); c.createdBy = ctx.uid || "";
    docs[id] = c; cur = id; sel = null; save(id, true); ctx.logNow("schiță duplicată"); draw();
  }
  function deleteSketch() {
    const id = cur; if (!id || !canWrite()) return;
    clearTimeout(saveT[id]); delete saveT[id];
    ctx.db.doc("sketches/" + id).delete().then(() => { ctx.logNow("schiță ștearsă"); ctx.toast("Schiță ștearsă"); }).catch(ctx.fail);
    delete docs[id]; const rest = ids(); cur = rest.length ? rest[rest.length - 1] : null; sel = null; draw();
  }
  function selectSketch(id) { if (!docs[id]) return; cur = id; sel = null; try { localStorage.setItem("heat-sk-cur", id); } catch (e) { /* */ } draw(); }

  /* ── vedere (viewBox în mm) ── */
  function bounds(d, extra) {
    const r = d.room; let x0 = -950, y0 = -1000, x1 = r.w + 450, y1 = r.d + 450;
    d.items.forEach((it) => { x0 = Math.min(x0, it.x - 200); y0 = Math.min(y0, it.y - 200); x1 = Math.max(x1, it.x + ew(it) + 200); y1 = Math.max(y1, it.y + ed(it) + 200); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 + (extra || 0) };
  }
  function view() { const d = doc(); if (!d) return null; if (!views[cur]) { views[cur] = bounds(d); sizeCanvas(views[cur]); } return views[cur]; }
  function applyView() { const v = view(); if (v && ui) ui.svg.setAttribute("viewBox", v.x + " " + v.y + " " + v.w + " " + v.h); }
  /* înălțimea desenului urmează proporția încăperii, ca să nu rămână foaie goală sus și jos */
  function sizeCanvas(v) { if (!ui) return; if (full) { ui.svg.style.height = ""; return; } const w = ui.svg.getBoundingClientRect().width || 800; ui.svg.style.height = Math.round(clampN(w * v.h / v.w, 320, 640)) + "px"; }
  function fit() { if (cur) { delete views[cur]; applyView(); } }
  function zoomBy(f, cx, cy) {
    const v = view(); if (!v) return;
    if (cx === undefined) { cx = v.x + v.w / 2; cy = v.y + v.h / 2; }
    const nw = clampN(v.w * f, 600, 80000); f = nw / v.w;
    v.x = cx - (cx - v.x) * f; v.y = cy - (cy - v.y) * f; v.w = nw; v.h = v.h * f; applyView();
  }
  function toMm(clientX, clientY) {
    const p = ui.svg.createSVGPoint(); p.x = clientX; p.y = clientY; const m = ui.svg.getScreenCTM();
    return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }

  /* ── desenul ── */
  function dim(x1, y1, x2, y2, label, vertical) {
    const g = sv("g", { stroke: SOFT, "stroke-width": 14, fill: "none" });
    g.appendChild(sv("line", { x1, y1, x2, y2 }));
    if (vertical) { g.appendChild(sv("line", { x1: x1 - 90, y1, x2: x1 + 90, y2: y1 })); g.appendChild(sv("line", { x1: x1 - 90, y1: y2, x2: x1 + 90, y2 })); }
    else { g.appendChild(sv("line", { x1, y1: y1 - 90, x2: x1, y2: y1 + 90 })); g.appendChild(sv("line", { x1: x2, y1: y1 - 90, x2, y2: y1 + 90 })); }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const t = txt(vertical ? x1 - 80 : mx, vertical ? my : y1 - 70, label, { "font-size": 150, "font-weight": 700, "text-anchor": "middle", fill: SOFT, "font-family": FONT_D, stroke: "none", transform: vertical ? "rotate(-90 " + (x1 - 80) + " " + my + ")" : null });
    g.appendChild(t); return g;
  }
  function trunc(s, maxChars) { s = String(s || ""); return s.length > maxChars ? s.slice(0, Math.max(1, maxChars - 1)) + "…" : s; }
  const CW = 0.52; // lățimea medie a unui caracter, în em
  function fitOne(s, width, maxFs, minFs) { s = String(s || ""); const fs = Math.min(maxFs, width / (Math.max(1, s.length) * CW)); if (fs >= minFs) return [s, fs]; return [trunc(s, Math.floor(width / (minFs * CW))), minFs]; }
  function wrapFit(s, width, maxFs, minFs, maxLines) {
    s = String(s || "").trim(); const one = Math.min(maxFs, width / (Math.max(1, s.length) * CW));
    const words = s.split(/\s+/);
    if (one >= minFs || maxLines < 2 || words.length < 2) return [fitOne(s, width, maxFs, minFs)];
    let best = null;
    for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(" "), b = words.slice(i).join(" "); const fs = Math.min(maxFs, width / (Math.max(a.length, b.length) * CW)); if (!best || fs > best[0]) best = [fs, a, b]; }
    const fs2 = clampN(best[0], minFs, maxFs), chars = Math.floor(width / (fs2 * CW));
    return [[trunc(best[1], chars), fs2], [trunc(best[2], chars), fs2]];
  }
  function itemNode(it, i) {
    const W = ew(it), H = ed(it), cat = CATS[it.c] || CATS.custom, on = it.id === sel;
    const g = sv("g", { class: "sk-item", "data-id": it.id, transform: "translate(" + it.x + " " + it.y + ")", style: "cursor:move;touch-action:none" });
    if (it.c === "text") {
      g.appendChild(sv("rect", { width: W, height: H, fill: on ? "rgba(240,184,35,0.18)" : "rgba(0,0,0,0.001)", stroke: on ? YELLOW : "none", "stroke-width": 24, "stroke-dasharray": "70 40" }));
      g.appendChild(txt(W / 2, H / 2 + 50, trunc(it.n, Math.max(2, Math.floor(W / 75))), { "font-size": Math.min(150, H * 0.6), "font-weight": 700, "text-anchor": "middle", "font-family": FONT_D }));
      return g;
    }
    g.appendChild(sv("rect", { width: W, height: H, rx: 24, fill: cat.f, stroke: on ? YELLOW : cat.s, "stroke-width": on ? 44 : 18 }));
    if (on) g.appendChild(sv("rect", { x: -70, y: -70, width: W + 140, height: H + 140, rx: 40, fill: "none", stroke: YELLOW, "stroke-width": 16, "stroke-dasharray": "80 50" }));
    const br = clampN(Math.min(W, H) / 2 - 15, 45, 110);
    g.appendChild(sv("circle", { cx: br + 28, cy: br + 28, r: br, fill: cat.s === "none" ? INK : cat.s }));
    g.appendChild(txt(br + 28, br + 28 + br * 0.38, String(i + 1), { "font-size": br * 1.15, "font-weight": 800, "text-anchor": "middle", fill: "#FFFFFF", "font-family": FONT_D }));
    const ink = cat.ink || INK, soft = cat.ink || SOFT, lines = [], pad = W * 0.9;
    if (W >= 400 && H >= 260) wrapFit(it.n, pad, 108, 62, H >= 620 ? 2 : 1).forEach((l) => lines.push([l[0], l[1], 700, ink]));
    if (it.m && W >= 500 && H >= 560) { const f = fitOne(it.m, pad, 86, 54); lines.push([f[0], f[1], 500, soft]); }
    if (W >= 480 && H >= 430) { const f = fitOne(fmtMm(it), pad, 84, 54); lines.push([f[0], f[1], 500, soft]); }
    const heightOf = () => lines.reduce((s, l) => s + l[1] * 1.15, 0);
    while (lines.length > 1 && heightOf() > H * 0.92) lines.pop();
    const total = heightOf(); let y = H / 2 - total / 2 + (lines.length ? lines[0][1] * 0.85 : 0);
    lines.forEach((l) => { g.appendChild(txt(W / 2, y, l[0], { "font-size": l[1], "font-weight": l[2], "text-anchor": "middle", fill: l[3] })); y += l[1] * 1.15; });
    return g;
  }
  function renderCanvas() {
    const d = doc(); if (!ui || !d) return;
    const svg = ui.svg, r = d.room; svg.textContent = "";
    svg.appendChild(sv("rect", { x: 0, y: 0, width: r.w, height: r.d, fill: PAPER }));
    const grid = sv("g", { "shape-rendering": "crispEdges" });
    for (let x = 500; x < r.w; x += 500) grid.appendChild(sv("line", { x1: x, y1: 0, x2: x, y2: r.d, stroke: x % 1000 ? GRID : GRID2, "stroke-width": x % 1000 ? 6 : 10 }));
    for (let y = 500; y < r.d; y += 500) grid.appendChild(sv("line", { x1: 0, y1: y, x2: r.w, y2: y, stroke: y % 1000 ? GRID : GRID2, "stroke-width": y % 1000 ? 6 : 10 }));
    svg.appendChild(grid);
    svg.appendChild(sv("rect", { x: 0, y: 0, width: r.w, height: r.d, fill: "none", stroke: INK, "stroke-width": 90 }));
    svg.appendChild(dim(0, -400, r.w, -400, fmtM(r.w), false));
    svg.appendChild(dim(-400, 0, -400, r.d, fmtM(r.d), true));
    svg.appendChild(txt(0, -640, trunc(d.name, 40), { "font-size": 200, "font-weight": 800, "font-style": "italic", fill: RED, "font-family": FONT_D }));
    svg.appendChild(txt(r.w, -640, fmtArea(r), { "font-size": 170, "font-weight": 800, "text-anchor": "end", fill: SOFT, "font-family": FONT_D }));
    d.items.forEach((it, i) => svg.appendChild(itemNode(it, i)));
    svg.setAttribute("aria-label", "Schița " + d.name + ": " + d.items.length + " obiecte într-o încăpere de " + fmtArea(r));
    applyView();
  }

  /* ── panourile laterale ── */
  function renderTabs() {
    const box = ui.tabs; box.textContent = "";
    ids().forEach((id) => { const b = el("button", "sk-tab" + (id === cur ? " on" : ""), docs[id].name || "Schiță"); b.type = "button"; b.addEventListener("click", () => selectSketch(id)); box.appendChild(b); });
    const add = el("button", "linkish edit-only", "+ Schiță nouă"); add.type = "button"; add.id = "sk-new"; add.addEventListener("click", () => createSketch(false)); box.appendChild(add);
    const tpl = el("button", "linkish edit-only", "+ Bucătăria din oferta de echipamente"); tpl.type = "button"; tpl.id = "sk-tpl"; tpl.addEventListener("click", () => createSketch(true)); box.appendChild(tpl);
  }
  function renderSel() {
    const box = ui.sel; box.textContent = ""; const it = sel && itemById(sel);
    if (!it) { box.appendChild(el("p", "hint", canWrite() ? "Apasă pe un obiect din schiță ca să îl muți, să îl rotești sau să îi schimbi cotele. Adaugă obiecte din bibliotecă." : "Apasă pe un obiect ca să îi vezi cotele.")); return; }
    const i = items().indexOf(it); const cat = CATS[it.c] || CATS.custom;
    const h = el("h4", "", "Obiectul " + (i + 1)); h.appendChild(el("span", "sk-cat", cat.n)); box.appendChild(h);
    const upd = (patch, now, redrawSide) => { Object.assign(it, patch); renderCanvas(); renderLegend(); save(cur, now); if (redrawSide) renderSel(); };
    const g = el("div", "fgrid sk-fields");
    const n = input("sk-i-n", "text", it.n, { maxlength: 60 }); n.addEventListener("input", () => upd({ n: n.value })); g.appendChild(field("Denumire", n));
    const m = input("sk-i-m", "text", it.m, { maxlength: 60, placeholder: "model, detaliu" }); m.addEventListener("input", () => upd({ m: m.value })); g.appendChild(field("Model / detaliu", m));
    const w = input("sk-i-w", "number", it.w, { min: 50, max: 30000, step: 10, inputmode: "numeric" }); w.addEventListener("change", () => { const v = parseInt(w.value, 10); if (v >= 50) upd({ w: clampN(v, 50, 30000) }, true); else w.value = it.w; }); g.appendChild(field("Lățime (mm)", w));
    const dd = input("sk-i-d", "number", it.d, { min: 50, max: 30000, step: 10, inputmode: "numeric" }); dd.addEventListener("change", () => { const v = parseInt(dd.value, 10); if (v >= 50) upd({ d: clampN(v, 50, 30000) }, true); else dd.value = it.d; }); g.appendChild(field("Adâncime (mm)", dd));
    const c = el("select"); c.id = "sk-i-c"; Object.keys(CATS).forEach((k) => { const o = el("option", "", CATS[k].n); o.value = k; if (k === it.c) o.selected = true; c.appendChild(o); }); if (!canWrite()) c.disabled = true; c.addEventListener("change", () => upd({ c: c.value }, true, true)); g.appendChild(field("Tip", c));
    const nt = input("sk-i-note", "text", it.note, { maxlength: 140, placeholder: "ex. priză 400 V, apă caldă" }); nt.addEventListener("input", () => upd({ note: nt.value })); g.appendChild(field("Notă", nt));
    box.appendChild(g);
    const pos = el("p", "hint", "Poziție: " + fmtM(it.x) + " de la stânga, " + fmtM(it.y) + " de sus · " + (it.rot % 180 ? "rotit 90°" : "nerotit") + " · pe schiță " + ew(it) + " × " + ed(it) + " mm"); box.appendChild(pos);
    if (canWrite()) {
      const acts = el("div", "tool-actions sk-acts");
      const rot = el("button", "btn ghost", "Rotește 90°"); rot.type = "button"; rot.id = "sk-rot"; rot.addEventListener("click", rotateItem); acts.appendChild(rot);
      const dup = el("button", "btn ghost", "Duplică"); dup.type = "button"; dup.id = "sk-dup"; dup.addEventListener("click", duplicateItem); acts.appendChild(dup);
      const del = el("button", "linkish danger", "Șterge"); del.type = "button"; del.id = "sk-del"; arm(del, "Șterge", "Sigur? Șterge", removeItem); acts.appendChild(del);
      const ok = el("button", "linkish", "Gata"); ok.type = "button"; ok.addEventListener("click", () => { sel = null; draw(); }); acts.appendChild(ok);
      box.appendChild(acts);
    }
  }
  function libMatches(l) {
    if (query && !(l.n + " " + l.m).toLowerCase().includes(query)) return false;
    if (filter === "tot") return true;
    if (filter === "oferta") return !!l.o;
    if (filter === "bucatarie") return ["frig", "cald", "prep", "spalare", "depozit"].includes(l.c);
    if (filter === "sala") return l.c === "client";
    return ["constructie", "text", "custom"].includes(l.c);
  }
  function renderLib() {
    const box = ui.lib; box.textContent = ""; if (!canWrite()) return;
    box.appendChild(el("h4", "", "Biblioteca de obiecte"));
    const q = el("input"); q.type = "search"; q.id = "sk-q"; q.placeholder = "caută: frigider, masă, ușă…"; q.value = query; q.setAttribute("aria-label", "Caută în bibliotecă");
    q.addEventListener("input", () => { query = q.value.trim().toLowerCase(); renderLibList(); }); box.appendChild(q);
    const chips = el("div", "sk-chips"); FILTERS.forEach((f) => { const b = el("button", "sk-chip" + (filter === f[0] ? " on" : ""), f[1]); b.type = "button"; b.addEventListener("click", () => { filter = f[0]; renderLib(); }); chips.appendChild(b); }); box.appendChild(chips);
    const list = el("div", "sk-lib-list"); list.id = "sk-lib-list"; box.appendChild(list); renderLibList();
  }
  function renderLibList() {
    const list = document.getElementById("sk-lib-list"); if (!list) return; list.textContent = "";
    const hits = LIB.filter(libMatches);
    if (!hits.length) { list.appendChild(el("p", "hint", "Nimic cu numele ăsta. Încearcă „Bloc personalizat” din „Construcție”.")); return; }
    hits.forEach((l) => {
      const b = el("button", "sk-lib-item"); b.type = "button"; b.dataset.k = l.k; const cat = CATS[l.c] || CATS.custom;
      const dot = el("i"); dot.style.background = cat.f === "none" ? "transparent" : cat.f; dot.style.borderColor = cat.s === "none" ? INK : cat.s; b.appendChild(dot);
      const t = el("span"); t.appendChild(el("b", "", l.n)); t.appendChild(el("small", "", (l.m ? l.m + " · " : "") + l.w + " × " + l.d + " mm")); b.appendChild(t);
      b.appendChild(el("span", "sk-plus", "+")); b.addEventListener("click", () => addItem(l.k)); list.appendChild(b);
    });
  }
  function renderLegend() {
    const box = ui.legend; box.textContent = ""; const list = items();
    box.appendChild(el("h4", "", "Pe schiță · " + list.length + (list.length === 1 ? " obiect" : " obiecte")));
    if (!list.length) { box.appendChild(el("p", "hint", "Încă nimic. Adaugă din bibliotecă sau pornește de la bucătăria din ofertă.")); return; }
    const ol = el("ol", "sk-legend");
    list.forEach((it, i) => {
      const li = el("li", it.id === sel ? "on" : ""); const b = el("button"); b.type = "button"; b.dataset.id = it.id;
      b.appendChild(el("b", "", (i + 1) + ". " + (it.n || "—"))); b.appendChild(el("small", "", (it.m ? it.m + " · " : "") + fmtMm(it) + (it.rot % 180 ? " · rotit" : "") + (it.note ? " · " + it.note : "")));
      b.addEventListener("click", () => { sel = it.id; renderCanvas(); renderSel(); renderLegend(); ui.svg.focus({ preventScroll: true }); }); li.appendChild(b); ol.appendChild(li);
    });
    box.appendChild(ol);
  }
  function renderRoom() {
    const box = ui.room; box.textContent = ""; const d = doc(); if (!d) return;
    const det = el("details", "sk-room"); det.open = !!ui.roomOpen; det.addEventListener("toggle", () => { ui.roomOpen = det.open; });
    det.appendChild(el("summary", "", "Încăperea: " + fmtM(d.room.w) + " × " + fmtM(d.room.d) + " · " + fmtArea(d.room) + (canWrite() ? " · redenumește, cote, șterge" : "")));
    const g = el("div", "fgrid sk-fields");
    const n = input("sk-r-n", "text", d.name, { maxlength: 60 }); n.addEventListener("input", () => { d.name = n.value; renderCanvas(); save(cur); }); n.addEventListener("change", () => { renderTabs(); }); g.appendChild(field("Numele schiței", n));
    const w = input("sk-r-w", "number", d.room.w / 1000, { min: 1, max: 60, step: 0.01, inputmode: "decimal" }); w.addEventListener("change", () => { const v = parseFloat(String(w.value).replace(",", ".")); if (v >= 1 && v <= 60) { d.room.w = Math.round(v * 1000); fit(); renderCanvas(); renderRoom(); save(cur, true); } else w.value = d.room.w / 1000; }); g.appendChild(field("Lățime (m)", w));
    const dd = input("sk-r-d", "number", d.room.d / 1000, { min: 1, max: 60, step: 0.01, inputmode: "decimal" }); dd.addEventListener("change", () => { const v = parseFloat(String(dd.value).replace(",", ".")); if (v >= 1 && v <= 60) { d.room.d = Math.round(v * 1000); fit(); renderCanvas(); renderRoom(); save(cur, true); } else dd.value = d.room.d / 1000; }); g.appendChild(field("Adâncime (m)", dd));
    const sn = el("select"); sn.id = "sk-snap"; [[0, "liberă"], [10, "10 mm"], [50, "50 mm"], [100, "100 mm"], [250, "250 mm"]].forEach((o) => { const op = el("option", "", o[1]); op.value = o[0]; if (o[0] === snap) op.selected = true; sn.appendChild(op); });
    sn.addEventListener("change", () => { snap = parseInt(sn.value, 10) || 0; try { localStorage.setItem("heat-sk-snap", String(snap)); } catch (e) { /* */ } }); g.appendChild(field("Prindere la grilă", sn));
    det.appendChild(g);
    const nt = el("textarea"); nt.id = "sk-r-note"; nt.value = d.note || ""; nt.maxLength = 500; nt.placeholder = "notițe despre spațiu: de unde vin cotele, ce lipsește, întrebări pentru arhitect"; nt.rows = 2; if (!canWrite()) nt.disabled = true;
    nt.addEventListener("input", () => { d.note = nt.value; save(cur); }); const nf = el("div", "field"); nf.style.marginTop = "10px"; const nl = el("label", "", "Notițe"); nl.htmlFor = nt.id; nf.appendChild(nl); nf.appendChild(nt); det.appendChild(nf);
    if (canWrite()) {
      const acts = el("div", "tool-actions");
      const dup = el("button", "btn ghost", "Duplică schița"); dup.type = "button"; dup.addEventListener("click", duplicateSketch); acts.appendChild(dup);
      const del = el("button", "linkish danger", "Șterge schița"); del.type = "button"; del.id = "sk-del-sketch"; arm(del, "Șterge schița", "Sigur? Șterge toată schița", deleteSketch); acts.appendChild(del);
      det.appendChild(acts);
    }
    box.appendChild(det);
  }
  function renderHint() {
    if (!ui) return; const d = doc(); const h = ui.hint; h.textContent = ""; if (!d) return;
    const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    h.appendChild(el("span", "", canWrite() ? (coarse ? "Trage obiectele cu degetul. Pe telefon: „Ecran întreg”, apoi apropie cu două degete ca să vezi detaliile. " : "Trage obiectele cu mouse-ul. Ctrl + rotiță: zoom. Săgeți: mută obiectul ales, R: rotește, Delete: șterge. ") : ""));
    if (d.updatedAt) { h.appendChild(el("span", "", (dirty[cur] ? "Se salvează… · " : "Salvat · ") + "modificat de ")); h.appendChild(ctx.who(d.updatedBy)); h.appendChild(el("span", "", " · " + ctx.when(d.updatedAt))); ctx.names(); }
  }
  function renderSide() { renderSel(); renderLib(); renderLegend(); renderRoom(); }
  function renderEmpty() {
    ui.tabs.textContent = ""; ui.work.hidden = true; ui.empty.hidden = false; ui.empty.textContent = "";
    ui.empty.appendChild(el("p", "rendered empty", "Nicio schiță încă. " + (canWrite() ? "Pornește de la bucătăria din oferta de echipamente sau de la o încăpere goală." : "")));
    if (canWrite()) {
      const acts = el("div", "tool-actions");
      const tpl = el("button", "btn yellow", "Bucătăria din oferta de echipamente"); tpl.type = "button"; tpl.id = "sk-tpl"; tpl.addEventListener("click", () => createSketch(true)); acts.appendChild(tpl);
      const add = el("button", "btn ghost", "Schiță goală"); add.type = "button"; add.id = "sk-new"; add.addEventListener("click", () => createSketch(false)); acts.appendChild(add);
      ui.empty.appendChild(acts);
    }
  }
  function draw() {
    if (!ui) return;
    if (drag) { pendingDraw = true; return; }
    const ae = document.activeElement;
    if (ae && ui.box.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) { pendingDraw = true; return; }
    pendingDraw = false;
    if (!cur || !docs[cur]) { const all = ids(); cur = all.length ? all[all.length - 1] : null; }
    if (!cur) { renderEmpty(); return; }
    ui.empty.hidden = true; ui.work.hidden = false;
    if (sel && !itemById(sel)) sel = null;
    renderTabs(); renderCanvas(); renderSide(); renderHint();
  }

  /* ── acțiuni pe obiecte ── */
  function addItem(k) {
    const d = doc(); if (!d || !canWrite()) return;
    const it = mk(k, 0, 0); const v = view(); const W = ew(it), H = ed(it);
    let x = roundTo(clampN(v.x + v.w / 2 - W / 2, 0, Math.max(0, d.room.w - W)), snap || 10), y = roundTo(clampN(v.y + v.h / 2 - H / 2, 0, Math.max(0, d.room.d - H)), snap || 10);
    for (let n = 0; n < 12 && d.items.some((o) => o.x === x && o.y === y); n++) { x += 250; y += 250; }
    it.x = x; it.y = y; d.items.push(it); sel = it.id; save(cur, true); renderCanvas(); renderSel(); renderLegend(); renderHint();
    ui.svg.focus({ preventScroll: true }); ctx.toast(it.n + " adăugat");
  }
  function rotateItem() { const it = sel && itemById(sel); if (!it || !canWrite()) return; it.rot = it.rot % 180 ? 0 : 90; save(cur, true); renderCanvas(); renderSel(); renderLegend(); }
  function duplicateItem() { const it = sel && itemById(sel); if (!it || !canWrite()) return; const c = clone(it); c.id = newId(); c.x += 300; c.y += 300; items().push(c); sel = c.id; save(cur, true); renderCanvas(); renderSel(); renderLegend(); }
  function removeItem() { const list = items(); const i = list.findIndex((x) => x.id === sel); if (i < 0 || !canWrite()) return; list.splice(i, 1); sel = null; save(cur, true); renderCanvas(); renderSel(); renderLegend(); ctx.toast("Obiect șters"); }
  function nudge(dx, dy) { const it = sel && itemById(sel); if (!it || !canWrite()) return; const d = doc(); it.x = clampN(it.x + dx, -1500, d.room.w + 1500 - ew(it)); it.y = clampN(it.y + dy, -1500, d.room.d + 1500 - ed(it)); save(cur); renderCanvas(); }

  /* ── mouse, deget, tastatură ── */
  function onDown(e) {
    if (!ui) return; pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && full) { const p = Array.from(pointers.values()); const m = toMm((p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2); pinch = { d0: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), v0: clone(view()), mx: m.x, my: m.y }; drag = null; return; }
    if (pointers.size > 1) return;
    const g = e.target && e.target.closest ? e.target.closest("g.sk-item") : null;
    const ctm = ui.svg.getScreenCTM(); const k = ctm && ctm.a ? ctm.a : 1;
    if (g) {
      const id = g.getAttribute("data-id"); const it = itemById(id); if (!it) return;
      if (sel !== id) { sel = id; renderCanvas(); renderSel(); renderLegend(); }
      if (!canWrite()) return;
      drag = { kind: "item", id, sx: e.clientX, sy: e.clientY, ox: it.x, oy: it.y, nx: it.x, ny: it.y, k, moved: false };
      try { ui.svg.setPointerCapture(e.pointerId); } catch (x) { /* */ }
      e.preventDefault(); ui.svg.focus({ preventScroll: true });
    } else if (e.pointerType === "mouse" || full) {
      const v = view(); drag = { kind: "pan", sx: e.clientX, sy: e.clientY, vx: v.x, vy: v.y, k };
      try { ui.svg.setPointerCapture(e.pointerId); } catch (x) { /* */ }
      if (e.pointerType === "mouse") e.preventDefault();
    } else if (sel) { sel = null; renderCanvas(); renderSel(); renderLegend(); }
  }
  function onMove(e) {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size >= 2) {
      const p = Array.from(pointers.values()); const dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
      const f = clampN(pinch.d0 / dist, 0.2, 5); const v = view(); const nw = clampN(pinch.v0.w * f, 600, 80000); const ff = nw / pinch.v0.w;
      v.w = nw; v.h = pinch.v0.h * ff; v.x = pinch.mx - (pinch.mx - pinch.v0.x) * ff; v.y = pinch.my - (pinch.my - pinch.v0.y) * ff; applyView(); return;
    }
    if (!drag) return;
    const dx = (e.clientX - drag.sx) / drag.k, dy = (e.clientY - drag.sy) / drag.k;
    if (drag.kind === "pan") { const v = view(); v.x = drag.vx - dx; v.y = drag.vy - dy; applyView(); return; }
    const it = itemById(drag.id); const d = doc(); if (!it || !d) return;
    const nx = clampN(roundTo(drag.ox + dx, snap), -1500, d.room.w + 1500 - ew(it)), ny = clampN(roundTo(drag.oy + dy, snap), -1500, d.room.d + 1500 - ed(it));
    if (nx !== drag.nx || ny !== drag.ny) { drag.nx = nx; drag.ny = ny; drag.moved = nx !== drag.ox || ny !== drag.oy; const g = ui.svg.querySelector('g.sk-item[data-id="' + drag.id + '"]'); if (g) g.setAttribute("transform", "translate(" + nx + " " + ny + ")"); }
  }
  function onUp(e) {
    pointers.delete(e.pointerId); if (pinch && pointers.size < 2) pinch = null;
    if (!drag) return; const dr = drag; drag = null;
    try { ui.svg.releasePointerCapture(e.pointerId); } catch (x) { /* */ }
    if (dr.kind === "item") { const it = itemById(dr.id); if (it && dr.moved) { it.x = dr.nx; it.y = dr.ny; save(cur, true); } renderCanvas(); renderSel(); renderLegend(); }
    else if (Math.abs(e.clientX - dr.sx) < 4 && Math.abs(e.clientY - dr.sy) < 4 && sel) { sel = null; renderCanvas(); renderSel(); renderLegend(); }
    if (pendingDraw) draw();
  }
  function onWheel(e) { if (!e.ctrlKey && !e.metaKey && !full) return; e.preventDefault(); const p = toMm(e.clientX, e.clientY); zoomBy(e.deltaY > 0 ? 1.15 : 1 / 1.15, p.x, p.y); }
  function onKey(e) {
    if (e.key === "Escape") { if (full) toggleFull(); else if (sel) { sel = null; draw(); } return; }
    if (!sel || !canWrite()) return;
    const step = (e.shiftKey ? 5 : 1) * (snap || 10);
    const map = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (map[e.key]) { e.preventDefault(); nudge(map[e.key][0], map[e.key][1]); renderSel(); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeItem(); }
    else if (e.key === "r" || e.key === "R") { e.preventDefault(); rotateItem(); }
    else if ((e.key === "d" || e.key === "D") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); duplicateItem(); }
  }
  function toggleFull() {
    full = !full; ui.box.classList.toggle("full", full); document.body.classList.toggle("sk-fullscreen", full);
    ui.svg.style.touchAction = full ? "none" : "pan-y"; ui.fullBtn.textContent = full ? "Ieși din ecranul întreg" : "Ecran întreg";
    requestAnimationFrame(() => { fit(); ui.svg.focus({ preventScroll: true }); });
  }

  /* ── export PNG: foaia cu schița, cotele și lista numerotată ── */
  function exportPng() {
    const d = doc(); if (!d || !ui) return;
    const keep = sel; sel = null; renderCanvas();
    const legendH = d.items.length * 150 + 450; const b = bounds(d, legendH); const scale = Math.min(0.3, 2400 / b.w);
    const W = Math.round(b.w * scale), H = Math.round(b.h * scale);
    const c = ui.svg.cloneNode(true); c.removeAttribute("style"); c.removeAttribute("tabindex"); c.removeAttribute("class");
    c.setAttribute("xmlns", NS); c.setAttribute("viewBox", b.x + " " + b.y + " " + b.w + " " + b.h); c.setAttribute("width", W); c.setAttribute("height", H);
    c.insertBefore(sv("rect", { x: b.x, y: b.y, width: b.w, height: b.h, fill: PAPER }), c.firstChild);
    let y = d.room.d + 850;
    c.appendChild(txt(0, y, "Obiectele de pe schiță", { "font-size": 130, "font-weight": 800, fill: RED, "font-family": FONT_D })); y += 190;
    d.items.forEach((it, i) => { c.appendChild(txt(0, y, (i + 1) + ". " + it.n + (it.m ? " · " + it.m : "") + " · " + fmtMm(it) + (it.rot % 180 ? " · rotit 90°" : "") + (it.note ? " · " + it.note : ""), { "font-size": 105, fill: INK })); y += 150; });
    c.appendChild(txt(0, b.y + b.h - 120, "Heat · " + d.name + " · " + fmtM(d.room.w) + " × " + fmtM(d.room.d) + " · " + fmtArea(d.room) + " · " + new Date().toLocaleDateString("ro-RO"), { "font-size": 95, fill: SOFT }));
    sel = keep; renderCanvas();
    const xml = new XMLSerializer().serializeToString(c);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas"); cv.width = W * 2; cv.height = H * 2; const g = cv.getContext("2d");
      g.fillStyle = PAPER; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      const done = (blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "schita-" + slug(d.name) + ".png"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); ctx.toast("PNG descărcat"); };
      if (cv.toBlob) cv.toBlob(done, "image/png"); else { const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = "schita-" + slug(d.name) + ".png"; a.click(); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); ctx.toast("Nu am putut face PNG-ul"); };
    img.src = url;
  }

  /* ── scheletul ── */
  function buildShell() {
    root.textContent = ""; ui = { roomOpen: false };
    ui.box = el("div", "sk"); ui.box.id = "sk";
    ui.tabs = el("div", "sk-tabs"); ui.tabs.id = "sk-tabs"; ui.tabs.setAttribute("role", "tablist"); ui.box.appendChild(ui.tabs);
    ui.empty = el("div", "sk-empty"); ui.empty.hidden = true; ui.box.appendChild(ui.empty);
    ui.work = el("div", "sk-work"); ui.box.appendChild(ui.work);
    const canvas = el("div", "sk-canvas"); ui.work.appendChild(canvas);
    const bar = el("div", "sk-bar");
    const mkBtn = (id, label, title, fn) => { const b = el("button", "btn ghost", label); b.type = "button"; b.id = id; if (title) b.title = title; b.addEventListener("click", fn); bar.appendChild(b); return b; };
    mkBtn("sk-fit", "Potrivește", "Toată schița în ecran", fit); mkBtn("sk-zout", "−", "Micșorează", () => zoomBy(1.25)); mkBtn("sk-zin", "+", "Mărește", () => zoomBy(0.8));
    ui.fullBtn = mkBtn("sk-full", "Ecran întreg", "", toggleFull); mkBtn("sk-png", "Descarcă PNG", "Imaginea schiței cu lista obiectelor", exportPng);
    canvas.appendChild(bar);
    ui.svg = sv("svg", { class: "sk-svg", tabindex: "0", role: "img", preserveAspectRatio: "xMidYMid meet" }); ui.svg.id = "sk-svg"; ui.svg.style.touchAction = "pan-y";
    ui.svg.addEventListener("pointerdown", onDown); ui.svg.addEventListener("pointermove", onMove); ui.svg.addEventListener("pointerup", onUp); ui.svg.addEventListener("pointercancel", onUp);
    ui.svg.addEventListener("wheel", onWheel, { passive: false }); ui.svg.addEventListener("keydown", onKey);
    canvas.appendChild(ui.svg);
    ui.hint = el("p", "hint sk-hint"); ui.hint.id = "sk-hint"; canvas.appendChild(ui.hint);
    const side = el("aside", "sk-side"); ui.work.appendChild(side);
    ui.sel = el("div", "sk-panel"); ui.sel.id = "sk-sel"; side.appendChild(ui.sel);
    ui.lib = el("div", "sk-panel edit-only"); ui.lib.id = "sk-lib"; side.appendChild(ui.lib);
    ui.legend = el("div", "sk-panel"); ui.legend.id = "sk-legend"; side.appendChild(ui.legend);
    ui.room = el("div", "sk-panel"); ui.room.id = "sk-room"; side.appendChild(ui.room);
    ui.box.addEventListener("focusout", () => setTimeout(() => { if (pendingDraw && !drag && !(ui && ui.box.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) draw(); }, 0));
    root.appendChild(ui.box);
  }

  /* ── API pentru part3.js ── */
  function render(container, dbState) {
    root = container || root; if (dbState) state = dbState; if (!root) return;
    if (state !== "ready" || !loaded) {
      ui = null; root.textContent = "";
      root.appendChild(el("p", "rendered empty", state === "none" ? "Intră cu emailul echipei ca să vezi schițele." : "Se încarcă…"));
      return;
    }
    if (!ui || !root.contains(ui.box)) buildShell();
    draw();
  }
  function init(c) {
    ctx = c; root = c.container || root;
    try { const last = localStorage.getItem("heat-sk-cur"); if (last) cur = last; } catch (e) { /* */ }
    ctx.db.collection("sketches").onSnapshot((snap) => {
      const seen = {};
      snap.docs.forEach((s) => { seen[s.id] = 1; if (!dirty[s.id]) docs[s.id] = s.data(); });
      Object.keys(docs).forEach((id) => { if (!seen[id] && !dirty[id]) delete docs[id]; });
      loaded = true; render(root, "ready");
    }, (e) => { console.error(e); });
    window.addEventListener("pagehide", flushAll);
    let rs; window.addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { if (ui && cur && views[cur]) sizeCanvas(views[cur]); }, 200); });
  }
  return { init, render, LIB, CATS, TEMPLATE };
})();
