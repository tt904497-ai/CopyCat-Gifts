/* محرك القص: أشكال، تعشيق، توزيع على اللوح، SVG و DXF. كل المقاسات بالمللي. */
{
const C = ClipperLib, K = 1000, PI = Math.PI;
const E = {};

/* ---------- أشكال أساسية ---------- */
E.rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
E.circle = (cx, cy, r, n = Math.max(24, Math.ceil(PI / Math.acos(1 - Math.min(.9, .02 / r))))) =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos(2 * PI * i / n), cy + r * Math.sin(2 * PI * i / n)]);
E.ellipse = (cx, cy, a, b, n = 160) => Array.from({ length: n }, (_, i) => [cx + a * Math.cos(2 * PI * i / n), cy + b * Math.sin(2 * PI * i / n)]);
E.rrect = (x, y, w, h, r) => {
  r = Math.min(r, w / 2, h / 2); if (r < .05) return E.rect(x, y, w, h);
  const out = [], n = Math.max(6, Math.ceil(r * 1.5));
  [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]].forEach(([cx, cy, a]) => {
    for (let i = 0; i <= n; i++) { const q = (a + 90 * i / n) * PI / 180; out.push([cx + r * Math.cos(q), cy + r * Math.sin(q)]); }
  });
  return out;
};
E.ngon = (n, apothem, rot = 0) => { const R = apothem / Math.cos(PI / n); return Array.from({ length: n }, (_, i) => { const a = rot + PI / n + 2 * PI * i / n; return [R * Math.cos(a), R * Math.sin(a)]; }); };
E.bez = (a, b, c, d, n = 14) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
E.move = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]);
E.rot = (p, a, cx = 0, cy = 0) => { const c = Math.cos(a), s = Math.sin(a); return p.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
E.scale = (p, k, l = k) => p.map(([x, y]) => [x * k, y * l]);
E.area = p => { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
E.len = (p, closed = true) => { let s = 0; for (let i = closed ? 0 : 1; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i]; s += Math.hypot(a[0] - b[0], a[1] - b[1]); } return s; };
E.bbox = ps => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of ps) for (const [x, y] of p) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return { x: a, y: b, w: c - a, h: d - b, X: c, Y: d }; };

/* ---------- منطقة = [{o: محيط, h: [فراغات]}] ---------- */
const toC = ps => ps.map(p => p.map(([x, y]) => ({ X: Math.round(x * K), Y: Math.round(y * K) })));
const flat = r => r.flatMap(i => i.o ? [i.o, ...i.h] : [i]);
E.flat = flat;
const orient = r => r.flatMap(i => i.o ? [ccw(i.o), ...i.h.map(h => ccw(h).slice().reverse())] : [ccw(i)]);
const ccw = p => E.area(p) < 0 ? p.slice().reverse() : p;
const fromTree = t => {
  const out = [], pt = p => p.map(q => [q.X / K, q.Y / K]);
  const walk = n => { for (const c of n.Childs()) { const o = { o: pt(c.Contour()), h: c.Childs().map(h => pt(h.Contour())) }; if (Math.abs(E.area(o.o)) > .02) { o.h = o.h.filter(h => Math.abs(E.area(h)) > .02); out.push(o); } c.Childs().forEach(walk); } };
  walk(t); return out;
};
const op = (type, a, b, rule = 1) => {
  const c = new C.Clipper(); c.StrictlySimple = true;
  c.AddPaths(toC(orient(a)), 0, true); if (b && b.length) c.AddPaths(toC(orient(b)), 1, true);
  const t = new C.PolyTree(); c.Execute(type, t, rule, rule); return fromTree(t);
};
E.union = (...rs) => op(1, rs.flat(), []);
E.diff = (a, ...b) => op(2, a, E.union(...b));
E.inter = (a, b) => op(0, a, b);
E.raw = polys => { const c = new C.Clipper(); c.AddPaths(toC(polys), 0, true); const t = new C.PolyTree(); c.Execute(1, t, 1, 1); return fromTree(t); };
E.offset = (r, d, join = 'round') => {
  if (Math.abs(d) < 1e-6) return E.union(r);
  const o = new C.ClipperOffset(4, .02 * K); o.AddPaths(toC(orient(r)), { round: 1, miter: 2, square: 0 }[join], 4);
  const t = new C.PolyTree(); o.Execute(t, d * K); return fromTree(t);
};
E.stroke = (lines, w, closed = false) => {
  const o = new C.ClipperOffset(2, .02 * K); o.AddPaths(toC(lines), 1, closed ? 3 : 1);
  const t = new C.PolyTree(); o.Execute(t, w / 2 * K); return fromTree(t);
};
E.shift = (r, dx, dy) => r.map(i => ({ o: E.move(i.o, dx, dy), h: i.h.map(h => E.move(h, dx, dy)) }));
E.map = (r, f) => r.map(i => ({ o: i.o.map(f), h: i.h.map(h => h.map(f)) }));
E.fill = r => E.union(r.map(i => i.o));
E.clean = (p, tol = .012) => { const q = C.Clipper.CleanPolygon(toC([p])[0], tol * K); return q.length > 2 ? q.map(a => [a.X / K, a.Y / K]) : p; };

/* ---------- وصل القطع المنفصلة (نقط الحروف) بأقصر جسر ---------- */
const nearSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return [a[0] + t * dx, a[1] + t * dy]; };
const nearest = (A, B) => { let m = 1e18, r; const go = (P, Q, sw) => { for (const p of P) for (let i = 0; i < Q.length; i++) { const q = nearSeg(p, Q[i], Q[(i + 1) % Q.length]), d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < m) { m = d; r = sw ? [q, p] : [p, q]; } } }; go(A, B, 0); go(B, A, 1); return { d: Math.sqrt(m), a: r[0], b: r[1] }; };
E.bridge = (reg, w) => {
  const n = reg.length; if (n < 2) return reg;
  const P = reg.map(i => i.o), inT = [0], left = new Set(P.keys()); left.delete(0); const bars = [];
  const best = {}; for (const j of left) best[j] = nearest(P[0], P[j]);
  while (left.size) {
    let k = -1; for (const j of left) if (k < 0 || best[j].d < best[k].d) k = j;
    const { a, b } = best[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = w * .7, v = [-u[1] * w / 2, u[0] * w / 2];
    const A = [a[0] - u[0] * e, a[1] - u[1] * e], B = [b[0] + u[0] * e, b[1] + u[1] * e];
    bars.push([[A[0] + v[0], A[1] + v[1]], [A[0] - v[0], A[1] - v[1]], [B[0] - v[0], B[1] - v[1]], [B[0] + v[0], B[1] + v[1]]]);
    left.delete(k); for (const j of left) { const c = nearest(P[k], P[j]); if (c.d < best[j].d) best[j] = c; }
  }
  return E.union(reg, bars);
};

/* ---------- التعشيق ---------- */
/* تقسيم ضلع طوله L لأسنان. opt = {n: عدد الأسنان, g: المسافة بينهم, m: أقل طرف}، ومن غيره تقسيم متساوي تلقائي.
   الترتيب: طرف، سن، مسافة، سن ... طرف. الطرف = المسافة، بس مش أقل من التخانة + ٢ عشان الركن يفضل سليم */
E.joint = (L, t, opt, fw) => {
  if (!opt) { let n = E.fingers(L, fw); if (L / n < t + .5) n = 1; const s = L / n; return { b: Array.from({ length: n + 1 }, (_, i) => i * s), n: (n - 1) / 2, g: s, w: s, L }; }
  const m0 = opt.m ?? t + 2, wm = Math.max(2, t * .7), want = [Math.max(1, Math.round(opt.n)), Math.max(1, +opt.g)]; let [n, g] = want, w = 0;
  if (L < 2 * m0 + wm) return { b: [0, L], n: 0, g: 0, w: 0, L, adj: true };
  /* لو الأرقام أكبر من الضلع: نقسّمه بالتساوي على نفس العدد، ولو الأسنان هتطلع رفيعة نقلل العدد */
  const fit = () => (L - (n - 1) * g - 2 * Math.max(g, m0)) / n;
  for (; n >= 1; n--) { g = want[1]; w = fit(); if (w >= wm - 1e-9) break; g = L / (2 * n + 1); if (g < m0) g = (L - 2 * m0) / (2 * n - 1); g = Math.floor(g * 10) / 10; w = fit(); if (g >= wm && w >= wm - 1e-9 || n === 1) break; }
  const m = Math.max(g, m0), b = [0]; let x = m; for (let i = 0; i < n; i++) { b.push(x, x + w); x += w + g; } b.push(L); return { b, n, g, w, L, adj: n !== want[0] || Math.abs(g - want[1]) > .05 };
};
E.fingers = (L, fw) => { let n = Math.max(1, Math.floor(L / fw)); if (n % 2 === 0) n--; return Math.max(n, L > 3 * 4 ? 3 : 1); };
/* لوح w×h، لكل ضلع: null سادة، أو {ends:true لو القطعة دي ماسكة الأطراف, j: تقسيم الضلع, from} */
E.panel = (w, h, t, ed) => {
  const cut = [], side = (e, L, f) => {
    if (!e) return; const a = e.from ?? 0, b = e.j.b;
    for (let i = 0; i < b.length - 1; i++) if ((i % 2 === 0) !== e.ends) cut.push(f(a + b[i], b[i + 1] - b[i]));
  };
  side(ed.b, w, (x, s) => E.rect(x, -1, s, t + 1)); side(ed.t, w, (x, s) => E.rect(x, h - t, s, t + 1));
  side(ed.l, h, (y, s) => E.rect(-1, y, t + 1, s)); side(ed.r, h, (y, s) => E.rect(w - t, y, t + 1, s));
  return cut.length ? E.diff([E.rect(0, 0, w, h)], cut) : [{ o: E.rect(0, 0, w, h), h: [] }];
};
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], N = v => v.map(a => -a);
E.X = X; E.Y = Y; E.Z = Z; E.N = N;
/* صندوق خارجي W×D×H. الأولوية في الأركان: أمام/خلف ثم الجوانب ثم القاعدة/السقف */
E.box = (W, D, H, t, { skip = '', fw = Math.max(10, 3.5 * t), hf = H, at = [0, 0, 0], names, joint = {} } = {}) => {
  const has = c => !skip.includes(c), nW = E.joint(W, t, joint.x, fw), nD = E.joint(D, t, joint.y, fw), nH = E.joint(H, t, joint.z, fw), nF = hf === H ? nH : E.joint(hf, t, joint.z, fw), P = [], A = (o) => o.map((v, i) => v + at[i]);
  const nm = { f: ['الواجهة', 'Front'], k: ['الظهر', 'Back'], l: ['الجانب الأيسر', 'Left side'], r: ['الجانب الأيمن', 'Right side'], b: ['القاعدة', 'Base'], t: ['السقف', 'Top'], ...names };
  const T = has('t'), B = has('b');
  const fb = h2 => ({ b: B && { ends: true, j: nW }, t: T && h2 === H && { ends: true, j: nW } });
  if (has('f')) P.push({ id: 'f', name: nm.f, r: E.panel(W, hf, t, { ...fb(hf), l: has('l') && { ends: true, j: nF }, r: has('r') && { ends: true, j: nF } }), place: { o: A([0, t, 0]), u: X, v: Z }, ex: [0, -1, 0] });
  if (has('k')) P.push({ id: 'k', name: nm.k, r: E.panel(W, H, t, { ...fb(H), l: has('r') && { ends: true, j: nH }, r: has('l') && { ends: true, j: nH } }), place: { o: A([W, D - t, 0]), u: N(X), v: Z }, ex: [0, 1, 0] });
  const lr = { b: B && { ends: true, j: nD }, t: T && { ends: true, j: nD } }, eF = has('f') && { ends: false, j: nF, from: 0 }, eK = has('k') && { ends: false, j: nH };
  if (has('l')) P.push({ id: 'l', name: nm.l, r: E.panel(D, H, t, { ...lr, l: eK, r: eF }), place: { o: A([t, D, 0]), u: N(Y), v: Z }, ex: [-1, 0, 0] });
  if (has('r')) P.push({ id: 'r', name: nm.r, r: E.panel(D, H, t, { ...lr, l: eF, r: eK }), place: { o: A([W - t, 0, 0]), u: Y, v: Z }, ex: [1, 0, 0] });
  const bt = { b: has('f') && { ends: false, j: nW }, t: has('k') && { ends: false, j: nW }, l: has('l') && { ends: false, j: nD }, r: has('r') && { ends: false, j: nD } };
  if (B) P.push({ id: 'b', name: nm.b, r: E.panel(W, D, t, bt), place: { o: A([0, 0, 0]), u: X, v: Y }, ex: [0, 0, -1] });
  if (T) P.push({ id: 't', name: nm.t, r: E.panel(W, D, t, bt), place: { o: A([0, 0, H - t]), u: X, v: Y }, ex: [0, 0, 1] });
  P.joint = { x: nW, y: nD, z: nH }; return P;
};

/* ---------- مسار مغلق بطول القوس: نقطة، مماس، انحناء ---------- */
E.path = poly => {
  const p = ccw(poly), n = p.length, S = [0]; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; S.push(S[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = S[n], at = s => { s = ((s % L) + L) % L; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; S[m] <= s ? lo = m : hi = m; } const a = p[lo], b = p[(lo + 1) % n], f = (s - S[lo]) / ((S[lo + 1] - S[lo]) || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const tan = (s, e = 1.2) => { const a = at(s - e), b = at(s + e), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const curv = (s, e = 3) => { const a = tan(s - e), b = tan(s + e); return Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) / (2 * e); };
  const off = (s, d) => { const q = at(s), [x, y] = tan(s); return [q[0] + y * d, q[1] - x * d]; };
  return { L, at, tan, curv, off };
};

/* ---------- قطعة جاهزة للقص: تعويض عرض الشعاع ---------- */
E.finish = (part, kerf) => {
  const r = part.r ? (kerf && !part.nokerf ? E.offset(part.r, kerf / 2, 'miter') : part.r) : [];
  const g = { cut: r.flatMap(i => [...i.h, i.o]).map(p => E.clean(p)), lines: part.lines || [], score: part.score || [], eng: part.eng || [] };
  g.box = E.bbox(g.cut.length ? g.cut : g.lines.map(l => l.p)); return g;
};

/* ---------- توزيع القطع على ألواح الماكينة ---------- */
E.nest = (items, bw, bh, gap = 3, m = 3) => {
  const L = items.map((it, i) => ({ i, w: it.box.w + gap, h: it.box.h + gap })).sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h);
  const sheets = [], big = [], W = bw - 2 * m + gap, H = bh - 2 * m + gap;
  const tryPut = (s, w, h) => { let b = null; for (const f of s.free) if (w <= f.w + 1e-6 && h <= f.h + 1e-6) { const v = [f.y + h, f.x + w]; if (!b || v[0] < b.v[0] - 1e-6 || Math.abs(v[0] - b.v[0]) < 1e-6 && v[1] < b.v[1]) b = { x: f.x, y: f.y, v }; } return b; };
  const place = (s, x, y, w, h) => { const nf = []; for (const f of s.free) { if (x >= f.x + f.w || x + w <= f.x || y >= f.y + f.h || y + h <= f.y) { nf.push(f); continue; } if (x > f.x) nf.push({ x: f.x, y: f.y, w: x - f.x, h: f.h }); if (x + w < f.x + f.w) nf.push({ x: x + w, y: f.y, w: f.x + f.w - x - w, h: f.h }); if (y > f.y) nf.push({ x: f.x, y: f.y, w: f.w, h: y - f.y }); if (y + h < f.y + f.h) nf.push({ x: f.x, y: y + h, w: f.w, h: f.y + f.h - y - h }); } s.free = nf.filter((a, i) => a.w > 2 && a.h > 2 && !nf.some((b, j) => i !== j && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.w !== b.w || a.h !== b.h))); };
  for (const q of L) {
    const fits = q.w <= W && q.h <= H || q.h <= W && q.w <= H; if (!fits) { big.push(q.i); continue; }
    let done = false;
    for (let k = 0; !done; k++) {
      if (k === sheets.length) sheets.push({ free: [{ x: 0, y: 0, w: W, h: H }], put: [], w: bw, h: bh });
      const s = sheets[k], a = tryPut(s, q.w, q.h), b = Math.abs(q.w - q.h) < .5 ? null : tryPut(s, q.h, q.w), rot = b && (!a || b.v[0] < a.v[0] - 1e-6), c = rot ? b : a;
      if (c) { const w = rot ? q.h : q.w, h = rot ? q.w : q.h; place(s, c.x, c.y, w, h); s.put.push({ i: q.i, x: c.x + m, y: c.y + m, rot }); done = true; }
    }
  }
  for (const i of big) { const b = items[i].box; sheets.push({ put: [{ i, x: m, y: m, rot: false }], w: b.w + 2 * m, h: b.h + 2 * m, big: true, free: [] }); }
  return sheets;
};
/* من إحداثيات القطعة (y لفوق) لإحداثيات اللوح (y لتحت زي الشاشة)، والدوران ٩٠ درجة من غير ما الكتابة تتقلب */
E.xf = (it, q) => { const b = it.box; return q.rot ? ([x, y]) => [r3(q.x + y - b.y), r3(q.y + x - b.x)] : ([x, y]) => [r3(q.x + x - b.x), r3(q.y + b.Y - y)]; };
const r3 = v => Math.round(v * 1000) / 1000;
E.sheetGeo = (items, s) => {
  const G = { cut: [], score: [], eng: [], w: s.w, h: s.h, labels: [] };
  for (const q of s.put) {
    const it = items[q.i], f = E.xf(it, q), h = p => p.map(f);
    it.eng.forEach(r => G.eng.push([h(r.o), ...r.h.map(h)])); it.score.forEach(l => G.score.push({ p: h(l.p), c: !!l.c }));
    it.lines.forEach(l => G.cut.push({ p: h(l.p), c: !!l.c })); it.cut.forEach(p => G.cut.push({ p: h(p), c: true }));
    const b = q.rot ? [it.box.h, it.box.w] : [it.box.w, it.box.h]; G.labels.push({ x: q.x, y: q.y, w: b[0], h: b[1], name: it.name, eng: it.eng.length > 0 });
  }
  return G;
};
E.cutLen = G => G.cut.reduce((a, l) => a + E.len(l.p, l.c), 0);

/* ---------- ملفات ---------- */
const d = (p, c) => 'M' + p.map(q => q[0] + ' ' + q[1]).join('L') + (c ? 'Z' : '');
E.d = d;
E.svg = (G, title) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${G.w}mm" height="${G.h}mm" viewBox="0 0 ${G.w} ${G.h}">
<title>${title.replace(/[<&>]/g, ' ')}</title>
<g id="engrave" fill="#000000" fill-rule="evenodd" stroke="none">${G.eng.map(r => `<path d="${r.map(p => d(p, 1)).join('')}"/>`).join('')}</g>
<g id="score" fill="none" stroke="#0000ff" stroke-width="0.1">${G.score.map(l => `<path d="${d(l.p, l.c)}"/>`).join('')}</g>
<g id="cut" fill="none" stroke="#ff0000" stroke-width="0.1">${G.cut.map(l => `<path d="${d(l.p, l.c)}"/>`).join('')}</g>
</svg>`;
E.dxf = G => {
  const o = [], w = (...a) => o.push(...a), f = v => (+v).toFixed(3);
  w(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, 4, 9, '$EXTMIN', 10, 0, 20, 0, 9, '$EXTMAX', 10, f(G.w), 20, f(G.h), 0, 'ENDSEC');
  w(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, '0.0', 0, 'ENDTAB', 0, 'TABLE', 2, 'LAYER', 70, 3);
  for (const [n, c] of [['CUT', 1], ['SCORE', 5], ['ENGRAVE', 7]]) w(0, 'LAYER', 2, n, 70, 0, 62, c, 6, 'CONTINUOUS');
  w(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  const pl = (p, c, L, col) => { w(0, 'POLYLINE', 8, L, 62, col, 66, 1, 10, '0.0', 20, '0.0', 30, '0.0', 70, c ? 1 : 0); for (const [x, y] of p) w(0, 'VERTEX', 8, L, 10, f(x), 20, f(G.h - y), 30, '0.0'); w(0, 'SEQEND', 8, L); };
  G.eng.forEach(r => r.forEach(p => pl(p, 1, 'ENGRAVE', 7))); G.score.forEach(l => pl(l.p, l.c, 'SCORE', 5)); G.cut.forEach(l => pl(l.p, l.c, 'CUT', 1));
  w(0, 'ENDSEC', 0, 'EOF'); return o.join('\r\n') + '\r\n';
};
self.LZ = E;
}
