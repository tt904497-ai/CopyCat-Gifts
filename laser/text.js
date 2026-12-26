/* النص → محيط حروف متصلة (تشكيل عربي بـ HarfBuzz) */
{
const T = { list: [
  ['lalezar', 'عريض', 'Bold'], ['cairo', 'حديث', 'Modern'], ['reemkufi', 'كوفي', 'Kufi'], ['marhey', 'مرح', 'Playful'], ['lemonada', 'ناعم', 'Soft'], ['rakkas', 'ديواني', 'Diwani'],
  ['ruqaa', 'رقعة', 'Ruqaa'], ['amiri', 'نسخ', 'Naskh'], ['pacifico', 'Pacifico', 'Pacifico'], ['fredoka', 'Fredoka', 'Fredoka']] };
let hbP; const fonts = {}, files = {};
const load = src => files[src] ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete files[src]; s.remove(); no(Error(src)); }; document.head.append(s); });
T.load = load; T.base = '';
const LAT = ['pacifico', 'fredoka'];
T.pick = (s, id) => LAT.includes(id) && /[\u0600-\u06FF]/.test(s || '') ? 'lalezar' : id;
T.ready = id => !!fonts[id];
T.need = async id => {
  if (fonts[id]) return; await Promise.all([self.loadHB ? 0 : load(T.base + 'lib/harfbuzz.js'), self.FONT_DATA?.[id] ? 0 : load(`${T.base}fonts/${id}.js`)]);
  const hb = await (hbP ??= self.loadHB()); if (fonts[id]) return;
  const bytes = Uint8Array.from(atob(FONT_DATA[id]), c => c.charCodeAt(0)), face = hb.createFace(hb.createBlob(bytes.buffer), 0), font = hb.createFont(face);
  fonts[id] = { hb, font, upem: face.upem, g: {} };
};
const flatten = d => { const out = []; let c = null, p = [0, 0]; for (const m of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) { const v = (m[2].match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
  if (m[1] === 'M') { c = [p = [v[0], v[1]]]; out.push(c); } else if (m[1] === 'L') c.push(p = [v[0], v[1]]);
  else if (m[1] === 'Q') { const a = p, b = [v[0], v[1]], e = [v[2], v[3]]; c.push(...LZ.bez(a, [a[0] + 2 / 3 * (b[0] - a[0]), a[1] + 2 / 3 * (b[1] - a[1])], [e[0] + 2 / 3 * (b[0] - e[0]), e[1] + 2 / 3 * (b[1] - e[1])], e, 9)); p = e; }
  else if (m[1] === 'C') { const e = [v[4], v[5]]; c.push(...LZ.bez(p, [v[0], v[1]], [v[2], v[3]], e, 12)); p = e; } } return out.filter(q => q.length > 2); };
const AR = /[\u0600-\u06FF]/, NUM = /[A-Za-z0-9\u00C0-\u00FF]/;
/* تقسيم بسيط لاتجاه الكتابة: كلام عربي، وكلام لاتيني أو أرقام */
const runs = s => { const rtl = AR.test(s), out = []; let cur = null; for (const ch of s) { const k = AR.test(ch) && !/[\u0660-\u0669]/.test(ch) ? 'r' : NUM.test(ch) || /[\u0660-\u0669]/.test(ch) ? 'l' : null, d = k || (cur ? cur.d : rtl ? 'r' : 'l'); if (cur && cur.d === d) cur.s += ch; else out.push(cur = { d, s: ch }); }
  if (rtl) out.forEach(r => { if (r.d === 'l') { const m = r.s.match(/^(.*?)(\s+)$/); if (m) { r.s = m[1]; r.sp = m[2].length; } } }); return rtl ? out.reverse() : out; };
/* منطقة النص بعرض/ارتفاع محدد، والأصل في نص الكلمة */
T.raw = (s, id) => { const F = fonts[id = T.pick(s, id)]; if (!F || !s.trim()) return []; let x = 0; const polys = [];
  for (const r of runs(s.trim())) { const b = F.hb.createBuffer(); b.addText(r.s); b.setDirection(r.d === 'r' ? 'rtl' : 'ltr'); b.guessSegmentProperties(); if (r.d === 'r') b.setDirection('rtl'); if (r.sp) x += F.upem * .25 * r.sp;
    F.hb.shape(F.font, b); for (const g of b.json(F.font)) { const G = F.g[g.g] ??= flatten(F.font.glyphToPath(g.g)); for (const p of G) polys.push(LZ.move(p, x + g.dx, g.dy)); x += g.ax; } b.destroy(); }
  return polys; };
T.region = (s, id, { w = 1e9, h = 1e9, cx = 0, cy = 0, bold = 0 } = {}) => { const p = T.raw(s, id); if (!p.length) return []; const b = LZ.bbox(p), k = Math.min(w / b.w, h / b.h); let r = LZ.raw(p.map(q => q.map(([x, y]) => [(x - b.x - b.w / 2) * k + cx, (y - b.y - b.h / 2) * k + cy]))); if (bold) r = LZ.offset(r, bold); return r; };
T.upem = id => fonts[id].upem;
self.TX = T;
}
