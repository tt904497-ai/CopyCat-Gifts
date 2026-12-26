/* التصميمات: كل تصميم = خانات + دالة بترجع القطع. لإضافة تصميم جديد ضيف عنصر في الآخر بنفس الشكل. */
{
const { X, Y, Z, N, rect, rrect, circle, ellipse, ngon, bez, union, diff, inter, offset, stroke, shift, fill, bbox, bridge } = LZ, PI = Math.PI;
const num = (k, ar, en, d, min, max, step = 1) => ({ k, l: [ar, en], type: 'num', d, min, max, step });
const sel = (k, ar, en, d, o) => ({ k, l: [ar, en], type: 'sel', d, o });
const bool = (k, ar, en, d) => ({ k, l: [ar, en], type: 'bool', d });
const text = (k, ar, en, d, o = {}) => ({ k, l: [ar, en], type: 'text', d, ...o });
const joint = (...ax) => ({ k: 'j', l: ['التعشيق', 'Joints'], type: 'joint', ax: ax.map(a => ({ k: a[0], l: [a[1], a[2]] })), d: { on: false } });
/* الأسنان على امتداد ضلع واحد: [بداية السن، عرضه] */
const teeth = j => j.b.slice(1, -1).reduce((a, x, i, r) => (i % 2 || a.push([x, r[i + 1] - x]), a), []);
const font = (d = 'lalezar') => ({ k: 'font', l: ['الخط', 'Font'], type: 'font', d });
const reg = p => [{ o: p, h: [] }];
const rotR = (r, a) => LZ.map(r, ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
const DIM = sel('dim', 'المقاس محسوب', 'Dimensions are', 'in', [['in', 'من الداخل', 'Inside'], ['out', 'من الخارج', 'Outside']]);
const up = z => ({ u: X, v: Y, o: [0, 0, z] });

/* ---------- زخارف بتتقص جوه أي إطار ---------- */
const PAT = [['khatam', 'نجمة ثمانية', '8-point stars'], ['honey', 'خلية نحل', 'Honeycomb'], ['net', 'معيّنات', 'Diamonds']];
const lattice = (win, kind, g, s) => {
  const b = bbox(win.map(i => i.o)), cx = b.x + b.w / 2, cy = b.y + b.h / 2, L = [];
  if (kind === 'honey') { const R = g / 1.732, dy = R * 1.5, nx = Math.ceil(b.w / g / 2) + 1, ny = Math.ceil(b.h / dy / 2) + 1; for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) L.push(LZ.move(ngon(6, g / 2, 0), cx + (i + (j & 1) / 2) * g, cy + j * dy)); return stroke(L, s, true); }
  if (kind === 'net') { const d = b.w + b.h, n = Math.ceil(d / g) + 1; for (let i = -n; i <= n; i++) { const x = cx + i * g; L.push([[x - d * .6, cy - d], [x + d * .6, cy + d]], [[x + d * .6, cy - d], [x - d * .6, cy + d]]); } return stroke(L, s); }
  const nx = Math.ceil(b.w / g / 2) + 1, ny = Math.ceil(b.h / g / 2) + 1, R = g / 2 + s * .2;
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) for (const a of [0, PI / 4]) L.push(Array.from({ length: 4 }, (_, k) => [cx + i * g + R * Math.cos(a + k * PI / 2), cy + j * g + R * Math.sin(a + k * PI / 2)]));
  return stroke(L, s, true);
};
/* يفرّغ الشباك من اللوح ويسيب الزخرفة */
const pierce = (panel, win, ribs) => { const open = diff(win, ribs).filter(i => Math.abs(LZ.area(i.o)) > 3); return diff(panel, open); };
const arch = (x, y, w, h) => { const rise = Math.min(h * .45, w * .7), ys = y + h - rise, cx = x + w / 2, a = bez([x + w, ys], [x + w, ys + rise * .55], [cx + w * .2, y + h - rise * .28], [cx, y + h], 18); return [[x, y], [x + w, y], [x + w, ys], ...a, ...a.slice(0, -1).reverse().map(([p, q]) => [2 * cx - p, q]), [x, ys]]; };

/* ---------- أشكال للعلب المرنة ---------- */
const smooth = (r, a, b = a) => offset(offset(offset(r, b), -a - b), a);
const heartPoly = (w, d) => { const p = Array.from({ length: 220 }, (_, i) => { const a = 2 * PI * i / 220; return [16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)]; }), b = bbox([p]); return p.map(([x, y]) => [(x - b.x - b.w / 2) * w / b.w, (y - b.y - b.h / 2) * d / b.h]).reverse(); };
const SHAPES = [['round', 'دائرة', 'Round'], ['heart', 'قلب', 'Heart'], ['soft', 'مربع مدوّر', 'Soft square'], ['flower', 'وردة', 'Flower'], ['hex', 'مسدس مدوّر', 'Soft hexagon']];
const shape = (k, w, d) => k === 'heart' ? smooth([heartPoly(w, d)], Math.max(12, Math.min(w, d) * .14)) : k === 'soft' ? reg(rrect(-w / 2, -d / 2, w, d, Math.min(w, d) * .28)) : k === 'flower' ? reg(Array.from({ length: 360 }, (_, i) => { const a = 2 * PI * i / 360, r = (1 + .1 * Math.cos(6 * a)) / 1.1; return [w / 2 * r * Math.cos(a), d / 2 * r * Math.sin(a)]; })) : k === 'hex' ? smooth([LZ.scale(ngon(6, 50, PI / 6), w / 115.47, d / 100)], 14, 1) : reg(ellipse(0, 0, w / 2, d / 2, 240));

const label = (s, f, o, e) => s ? e.tx(s, f, o) : [];
const centred = (r, cx, cy) => { const b = bbox(LZ.flat(r)); return shift(r, cx - b.x - b.w / 2, cy - b.y - b.h / 2); };

const M = [
/* ==================== علب ==================== */
{ id: 'box', cat: 'box', name: ['علبة تعشيق', 'Finger-joint box'], d: ['علبة بأي مقاس: مفتوحة أو مغلقة أو بغطاء، مع فواصل داخلية عند الحاجة.', 'A box in any size: open, closed or with a lift-off lid, plus dividers.'],
  params: [num('w', 'الطول', 'Length', 160, 20, 1200), num('d', 'العرض', 'Width', 110, 20, 1200), num('h', 'الارتفاع', 'Height', 60, 12, 600), DIM,
    sel('top', 'الغطاء', 'Lid', 'lift', [['open', 'مفتوحة', 'Open'], ['lift', 'غطاء يُرفع', 'Lift-off'], ['closed', 'مغلقة', 'Closed']]), num('nx', 'خانات بالطول', 'Cells along length', 3, 1, 12), num('ny', 'خانات بالعرض', 'Cells along width', 2, 1, 12), joint(['x', 'الطول', 'Length'], ['y', 'العرض', 'Width'], ['z', 'الارتفاع', 'Height']), text('text', 'اسم محفور', 'Engraved name', ''), font()],
  build(p, e) {
    const t = e.t, i = p.dim === 'in', W = p.w + (i ? 2 * t : 0), D = p.d + (i ? 2 * t : 0), H = p.h + (i ? (p.top === 'closed' ? 2 : 1) * t + (p.top === 'lift' ? t : 0) : 0), P = LZ.box(W, D, H, t, { skip: p.top === 'closed' ? '' : 't', joint: e.j });
    const IW = W - 2 * t, ID = D - 2 * t, hd = H - t - (p.top === 'open' ? 0 : t) - .4, L = { w: W * .7, h: D * .4, cx: W / 2, cy: D / 2 };
    if (p.top === 'lift') P.push({ name: ['سطح الغطاء', 'Lid'], r: reg(rrect(0, 0, W, D, 1.5)), eng: label(p.text, p.font, L, e), place: up(H), ex: [0, 0, 1.5] }, { name: ['بطانة الغطاء', 'Lid lip'], r: reg(rect(0, 0, IW - .4, ID - .4)), place: { ...up(H - t), o: [t + .2, t + .2, H - t] }, ex: [0, 0, 1.15] });
    else if (p.top === 'closed') P.at(-1).eng = label(p.text, p.font, L, e);
    else P[0].eng = label(p.text, p.font, { w: W * .7, h: (H - t) * .5, cx: W / 2, cy: (H + t) / 2 }, e);
    const cx = (IW - (p.nx - 1) * t) / p.nx, cy = (ID - (p.ny - 1) * t) / p.ny, s = t + .1;
    const across = [], along = []; for (let k = 1; k < p.nx; k++) across.push(k * cx + (k - 1) * t); for (let k = 1; k < p.ny; k++) along.push(k * cy + (k - 1) * t);
    if (across.length) P.push({ name: ['فاصل بالعرض', 'Cross divider'], r: diff([rect(0, 0, ID - .3, hd)], along.map(y => rect(y - .15 - .05, hd / 2, s, hd))), places: across.map(x => ({ o: [t + x, t + .15, t], u: Y, v: Z })), ex: [0, 0, .75] });
    if (along.length) P.push({ name: ['فاصل بالطول', 'Long divider'], r: diff([rect(0, 0, IW - .3, hd)], across.map(x => rect(x - .15 - .05, -1, s, hd / 2 + 1))), places: along.map(y => ({ o: [t + .15, t + y + t, t], u: X, v: Z })), ex: [0, 0, 1] });
    if (Math.min(cx, cy) < 8) e.warn('الخانات ضيقة جدًا، قلّل عددها.', 'The cells are very narrow. Use fewer.');
    return { parts: P, size: [W, D, H + (p.top === 'lift' ? t : 0)] };
  },
  tips: [['ألصق الجوانب بالقاعدة أولًا، ثم الواجهة والظهر.', 'Glue the sides to the base first, then the front and back.'], ['الفواصل تُركّب بلا غراء: العرضية في الأسفل والطولية فوقها.', 'Dividers slot together dry: cross pieces first, long ones on top.']] },

{ id: 'slide', cat: 'box', name: ['علبة بغطاء منزلق', 'Sliding-lid box'], d: ['غطاء ينزلق في مجرى، مناسبة للأقلام والهدايا.', 'The lid runs in a groove. Good for pens and gifts.'],
  params: [num('w', 'العرض', 'Width', 90, 30, 800), num('d', 'الطول', 'Length', 190, 40, 1200), num('h', 'الارتفاع', 'Height', 45, 25, 400), DIM, joint(['x', 'العرض', 'Width'], ['y', 'الطول', 'Length'], ['z', 'الارتفاع', 'Height']), text('text', 'اسم على الغطاء', 'Name on the lid', 'مريم'), font('lalezar')],
  build(p, e) {
    const t = e.t, r = Math.max(5, 1.6 * t), g = t + .4, i = p.dim === 'in', W = p.w + (i ? 2 * t : 0), D = p.d + (i ? 2 * t : 0), H = p.h + (i ? t + g + r : 0), hf = H - r - g, IW = W - 2 * t;
    const P = LZ.box(W, D, H, t, { skip: 't', hf, joint: e.j }), lw = IW - .5, ld = D - t - .3;
    P.push({ name: ['الغطاء', 'Lid'], r: diff([rect(0, 0, lw, ld)], [rrect(lw / 2 - Math.min(14, lw * .2), 7, Math.min(28, lw * .4), 8, 4)]), eng: label(p.text, p.font, { w: lw * .74, h: ld * .3, cx: lw / 2, cy: ld * .54 }, e), place: { o: [t + .25, 0, hf + .2], u: X, v: Y }, ex: [0, -.9, .25] },
      { name: ['مجرى علوي', 'Upper rail'], r: reg(rect(0, 0, D - t, r)), places: [{ o: [t, 0, H - r], u: Y, v: Z }, { o: [W - 2 * t, 0, H - r], u: Y, v: Z }], ex: [0, 0, 1.1] },
      { name: ['مجرى سفلي', 'Lower rail'], r: reg(rect(0, 0, D - 2 * t, r)), places: [{ o: [t, t, hf - r], u: Y, v: Z }, { o: [W - 2 * t, t, hf - r], u: Y, v: Z }], ex: [0, 0, .7] });
    return { parts: P, size: [W, D, H] };
  },
  tips: [['ألصق المجاري السفلية بحيث يكون سطحها على مستوى حافة الواجهة تمامًا.', 'Glue the lower rails level with the top edge of the front wall.'], ['جرّب الغطاء قبل أن يجف الغراء، وإن كان ضيقًا فامسح حوافه بصنفرة ناعمة.', 'Try the lid before the glue sets. If it is tight, sand its edges lightly.']] },

{ id: 'drawer', cat: 'box', name: ['وحدة أدراج', 'Drawer unit'], d: ['من درج واحد إلى أربعة أدراج، للمكتب والإكسسوارات.', 'One to four stacked drawers for a desk or jewellery.'],
  params: [num('w', 'العرض', 'Width', 150, 50, 800), num('d', 'العمق', 'Depth', 120, 50, 800), num('h', 'الارتفاع الكلي', 'Total height', 110, 30, 800), num('n', 'عدد الأدراج', 'Drawers', 2, 1, 4), sel('pull', 'فتحة السحب', 'Pull', 'half', [['half', 'نصف دائرة', 'Half circle'], ['circle', 'دائرة', 'Circle'], ['heart', 'قلب', 'Heart']]), joint(['x', 'العرض', 'Width'], ['y', 'العمق', 'Depth'], ['z', 'الارتفاع', 'Height'])],
  build(p, e) {
    const t = e.t, W = p.w, D = p.d, H = p.h, n = p.n, ch = (H - (n + 1) * t) / n, P = LZ.box(W, D, H, t, { skip: 'f', joint: e.j }), tw = Math.min(24, D * .18), ys = [D * .3, D * .7], sh = [];
    for (let k = 1; k < n; k++) { const z = k * (ch + t); sh.push(z); P.filter(q => q.id === 'l' || q.id === 'r').forEach(q => q.r = diff(q.r, ys.map(y => rect(y - tw / 2 - .05, z - .05, tw + .1, t + .1)))); }
    if (sh.length) P.push({ name: ['رف', 'Shelf'], r: union([rect(0, 0, W - 2 * t, D - t)], ys.flatMap(y => [rect(-t, y - tw / 2, t + 1, tw), rect(W - 2 * t - 1, y - tw / 2, t + 1, tw)])), places: sh.map(z => ({ o: [t, 0, z], u: X, v: Y })), ex: [0, 0, 0] });
    const c = .5, w = W - 2 * t - 2 * c, h = ch - 2 * c, d = D - t - .5, r = Math.min(11, h * .3, w * .16);
    if (h < 14) { e.warn('ارتفاع الدرج أقل من 14 مم. زد الارتفاع أو قلّل الأدراج.', 'Each drawer is under 14 mm high. Raise the height or use fewer drawers.'); }
    const one = LZ.box(w, d, h, t, { skip: 't', joint: { x: e.j.x, y: e.j.y }, names: { f: ['واجهة الدرج', 'Drawer front'], k: ['ظهر الدرج', 'Drawer back'], l: ['جانب الدرج', 'Drawer side'], r: ['جانب الدرج', 'Drawer side'], b: ['قاعدة الدرج', 'Drawer base'] } });
    one[0].r = diff(one[0].r, p.pull === 'heart' ? [LZ.move(heartPoly(r * 2.2, r * 2), w / 2, h * .56)] : [circle(w / 2, p.pull === 'half' ? h : h * .55, r)]);
    for (const q of one) { q.places = Array.from({ length: n }, (_, k) => ({ ...q.place, o: [q.place.o[0] + t + c, q.place.o[1] - (n > 1 && k === n - 1 ? d * .34 : k * d * .0), q.place.o[2] + t + k * (ch + t) + .1] })); q.ex = [q.ex[0] * .0, -1.6 + q.ex[1] * .35, 0]; q.id = 'd' + q.id; P.push(q); }
    return { parts: P, size: [W, D, H] };
  },
  tips: [['ركّب الرفوف في الجوانب أثناء تجميع الهيكل وليس بعده.', 'Fit the shelves into the sides while closing the frame, not after.'], ['الأدراج أصغر من مكانها بنصف مليمتر من كل جهة لتنزلق بسهولة.', 'Drawers are 0.5 mm smaller on each side so they slide freely.']] },

{ id: 'flex', cat: 'box', name: ['علبة بجدار مرن', 'Curved-wall box'], d: ['دائرة أو قلب أو وردة: شقوق رفيعة تجعل الجدار ينثني بلا بخار.', 'Round, heart or flower. Relief cuts let the wall bend cold.'],
  params: [sel('shape', 'الشكل', 'Shape', 'heart', SHAPES), num('w', 'الطول من الداخل', 'Inside length', 140, 50, 600), num('d', 'العرض من الداخل', 'Inside width', 125, 50, 600), num('h', 'ارتفاع الجدار', 'Wall height', 55, 20, 300),
    sel('pat', 'نمط الثني', 'Bend pattern', 'line', [['line', 'خطوط', 'Lines'], ['wave', 'موج', 'Waves'], ['lens', 'سنابل', 'Grains']]), num('p', 'المسافة بين الخطوط', 'Line spacing', 2.4, 1.6, 5, .1), { ...joint(['x', 'محيط الجدار', 'Around the wall']), fixed: true }, bool('lid', 'مع غطاء', 'With lid', true), text('text', 'اسم على الغطاء', 'Name on the lid', ''), font('ruqaa')],
  build(p, e) {
    const t = e.t, inn = shape(p.shape, p.w, p.d), mid = offset(inn, t / 2), path = LZ.path(mid[0].o), L = path.L, plate = offset(inn, t + 4), Hw = p.h, tw = 8, P = [];
    let s0 = 0, bestK = 9; for (let i = 0; i < 240; i++) { const s = L * i / 240, k = Math.max(...[-9, -5, 0, 5, 9].map(q => Math.abs(path.curv(s + q)))); if (k < bestK - 1e-4) { bestK = k; s0 = s; } }
    let minR = 1e9; for (let s = 0; s < L; s += 2) minR = Math.min(minR, 1 / Math.max(1e-6, Math.abs(path.curv(s, 4))));
    if (minR < 4.5 * t) e.warn(`يوجد انحناء نصف قطره نحو ${Math.round(minR)} مم. قرّب الخطوط أو كبّر العلبة حتى لا ينكسر الخشب.`, `The tightest bend is about ${Math.round(minR)} mm. Bring the lines closer or enlarge the box so the wall does not crack.`);
    const k = Math.ceil(L / (Math.max(...e.bed) - 10)), len = L / k, rows = Math.max(1, Math.round(Hw / 30)), Pz = Hw / rows, gap = Math.max(2.6, t), slots = [];
    for (let q = 0; q < k; q++) {
      const most = Math.max(3, Math.floor((len - 18) / 12) + 1), n = e.j.x ? Math.max(2, Math.min(most, Math.round(e.j.x.n / k))) : Math.max(3, Math.round(len / 42)), tabs = Array.from({ length: n }, (_, i) => 9 + (len - 18) * i / (n - 1)), lines = []; const cols = Math.floor((len - 3) / p.p), x0 = (len - (cols - 1) * p.p) / 2;
      for (const s of tabs) { const a = [], b = []; for (let i = 0; i <= 8; i++) { const v = s0 + q * len + s - tw / 2 - .1 + (tw + .2) * i / 8; a.push(path.off(v, t / 2 + .08)); b.push(path.off(v, -t / 2 - .08)); } slots.push([...a, ...b.reverse()]); }
      for (let j = 0; j < cols; j++) {
        const x = x0 + j * p.p, s = s0 + q * len + x; if (Math.max(...[-4, 0, 4].map(v => Math.abs(path.curv(s + v)))) < .0025) continue;
        const seg = []; if (j % 2) for (let i = 0; i <= rows; i++) seg.push([i * Pz - (Pz - gap) / 2, i * Pz + (Pz - gap) / 2]); else for (let i = 0; i < rows; i++) seg.push([i * Pz + gap / 2, (i + 1) * Pz - gap / 2]);
        const near = tabs.some(v => Math.abs(v - x) < tw / 2 + .6), wv = z => p.pat === 'wave' ? 1.6 * Math.sin(2 * PI * z / 16) : 0;
        for (let [a, b] of seg) {
          const openA = a < 0, openB = b > Hw; a = Math.max(a, near ? 3 : 0); b = Math.min(b, Hw); if (b - a < 2) continue; if ((j < 2 || j > cols - 3) && p.pat === 'wave') { lines.push({ p: [[x, a], [x, b]] }); continue; }
          if (p.pat === 'line') lines.push({ p: [[x, a], [x, b]] });
          else if (p.pat === 'wave') { const m = Math.ceil((b - a) / 1.2); lines.push({ p: Array.from({ length: m + 1 }, (_, i) => { const z = a + (b - a) * i / m; return [x + wv(z), z]; }) }); }
          else { if (openA) a += 1.5; if (openB) b -= 1.5; const hw = p.p * .27, m = 10, R = Array.from({ length: m + 1 }, (_, i) => [hw * Math.sin(PI * i / m), a + (b - a) * i / m]); lines.push({ p: [...R.map(([u, z]) => [x + u, z]), ...R.slice(1, -1).reverse().map(([u, z]) => [x - u, z])], c: true }); }
        }
      }
      P.push({ name: k > 1 ? [`الجدار ${q + 1}`, `Wall ${q + 1}`] : ['الجدار', 'Wall'], r: union([rect(0, 0, len, Hw)], tabs.map(s => rect(s - tw / 2, -t, tw, t + 1))), lines, bent: { path, s: s0 + q * len, len, t, z: t, h: Hw }, ex: [0, 0, .5] });
    }
    P.unshift({ name: ['القاعدة', 'Base'], r: diff(plate, slots), place: up(0), ex: [0, 0, -.6] });
    if (p.lid) { const eg = p.shape === 'heart' ? { w: p.w * .56, h: p.d * .26, cx: 0, cy: p.d * .1 } : { w: p.w * .62, h: p.d * .34 }; P.push({ name: ['سطح الغطاء', 'Lid'], r: plate, eng: label(p.text, p.font, eg, e), place: up(t + Hw), ex: [0, 0, 1.7] }, { name: ['بطانة الغطاء', 'Lid lip'], r: offset(inn, -.35), place: up(Hw), ex: [0, 0, 1.3] }); }
    const b = bbox([plate[0].o]), tn = slots.length / k; return { parts: P, joint: { x: { n: slots.length, w: tw, g: Math.round(((len - 18) / (tn - 1) - tw) * 10) / 10, adj: !!e.j.x && Math.round(e.j.x.n) !== slots.length } }, size: [b.w, b.h, Hw + (p.lid ? 2 : 1) * t] };
  },
  tips: [['اثنِ الجدار برفق، وابدأ بتركيب الأسنان في القاعدة من جهة الوصلة ثم أكمل الدوران.', 'Bend the wall gently and seat the tabs in the base, starting at the seam.'], ['خشب الأبلكاش أفضل من MDF في الثني. وإن كان قاسيًا فبلّل ظهر الجدار قليلًا.', 'Plywood bends better than MDF. If it is stiff, dampen the back of the wall slightly.']] },

{ id: 'poly', cat: 'box', name: ['علبة مضلّعة', 'Polygon box'], d: ['من ثلاثة إلى ثمانية أضلاع، ويمكن تفريغ الجوانب بزخرفة.', 'Three to eight sides, with optional pierced walls.'],
  params: [num('n', 'عدد الأضلاع', 'Sides', 6, 3, 8), num('w', 'العرض من الداخل', 'Inside width', 110, 40, 500), num('h', 'ارتفاع الجوانب', 'Wall height', 55, 20, 300), sel('pat', 'الجوانب', 'Walls', 'none', [['none', 'سادة', 'Plain'], ...PAT]), joint(['x', 'كل ضلع', 'Each side']), text('text', 'اسم على الغطاء', 'Name on the lid', ''), font()],
  build(p, e) {
    const t = e.t, n = p.n, A = p.w / 2, a = 2 * A * Math.tan(PI / n), Hw = p.h, tw = Math.min(30, a * .45), jx = LZ.joint(a, t, { m: 2, ...(e.j.x || { n: 1, g: (a - tw) / 2 }) }), tt = teeth(jx), rot = n % 2 ? -PI / 2 : n === 4 ? 0 : -PI / 2, out = ngon(n, A + t + 4, rot), hole = 4;
    const slots = Array.from({ length: n }, (_, i) => tt.map(([x, w]) => LZ.rot(rect(A - .05, x - a / 2 - .05, t + .1, w + .1), rot + 2 * PI * i / n))).flat();
    let wall = union([rect(0, 0, a, Hw)], tt.flatMap(([x, w]) => [rect(x, -t, w, t + 1), rect(x, Hw - 1, w, t + 1)]));
    if (p.pat !== 'none') { const win = reg(rrect(6, 7, a - 12, Hw - 14, 2)); if (a > 26 && Hw > 28) wall = pierce(wall, win, lattice(win, p.pat, Math.max(11, Math.min(a, Hw) / 3), 2)); }
    const pl = Array.from({ length: n }, (_, i) => { const f = rot + 2 * PI * i / n, w = [Math.cos(f), Math.sin(f), 0], u = [-Math.sin(f), Math.cos(f), 0]; return { o: [A * w[0] - a / 2 * u[0], A * w[1] - a / 2 * u[1], t], u, v: Z, ex: [w[0], w[1], 0] }; });
    const top = t + Hw;
    return { parts: [{ name: ['القاعدة', 'Base'], r: diff([out], slots), place: up(0), ex: [0, 0, -.6] }, { name: ['جانب', 'Wall'], r: wall, places: pl }, { name: ['إطار علوي', 'Top ring'], r: diff([out], slots, [ngon(n, A - hole, rot)]), place: up(top), ex: [0, 0, .7] },
      { name: ['سطح الغطاء', 'Lid'], r: reg(out), eng: label(p.text, p.font, { w: A * 1.15, h: A * .5 }, e), place: up(top + t), ex: [0, 0, 1.6] }, { name: ['بطانة الغطاء', 'Lid lip'], r: reg(ngon(n, A - hole - .3, rot)), place: up(top), ex: [0, 0, 1.25] }], joint: { x: jx }, size: [bbox([out]).w, bbox([out]).h, Hw + 3 * t] };
  },
  tips: [['ركّب كل الجوانب في القاعدة بلا غراء، ثم الإطار العلوي، ثم ضع الغراء في الوصلات.', 'Dry-fit all walls into the base, add the top ring, then run in the glue.']] },

{ id: 'tray', cat: 'box', name: ['صينية بمقابض', 'Serving tray'], d: ['صينية تقديم بمقابض مفرّغة في الجانبين، وكتابة محفورة في الوسط.', 'A tray with cut-out handles and a name engraved in the middle.'],
  params: [num('w', 'الطول', 'Length', 320, 120, 1200), num('d', 'العرض', 'Width', 220, 110, 900), num('h', 'ارتفاع الحافة', 'Rim height', 38, 18, 150), joint(['x', 'الطول', 'Length'], ['y', 'العرض', 'Width'], ['z', 'الارتفاع', 'Height']), text('text', 'كتابة في الوسط', 'Centre text', 'نوّرتونا'), font('rakkas')],
  build(p, e) {
    const t = e.t, W = p.w, D = p.d, H = p.h, P = LZ.box(W, D, H, t, { skip: 't', joint: e.j }), hw = Math.min(D * .74, 170), gw = Math.min(hw * .62, 96), up2 = 34, a = D / 2 - hw / 2, s = hw * .24;
    const hump = [[a, H - 4], [a + hw, H - 4], [a + hw, H], ...bez([a + hw, H], [a + hw - s * .7, H], [a + hw - s * .6, H + up2], [a + hw - s * 1.5, H + up2]), ...bez([a + s * 1.5, H + up2], [a + s * .6, H + up2], [a + s * .7, H], [a, H])];
    P.filter(q => q.id === 'l' || q.id === 'r').forEach(q => q.r = diff(union(q.r, [hump]), [rrect(D / 2 - gw / 2, H + up2 - 10 - 22, gw, 22, 11)]));
    P.find(q => q.id === 'b').eng = label(p.text, p.font, { w: W * .6, h: D * .42, cx: W / 2, cy: D / 2 }, e);
    return { parts: P, size: [W, D, H + up2] };
  },
  tips: [['للطعام والشراب: ادهن الصينية بورنيش آمن للطعام قبل الاستخدام.', 'Seal the tray with a food-safe finish before using it for food.'], ['للأحمال الثقيلة استخدم خامة 4 أو 5 مم.', 'For heavy loads use 4 or 5 mm material.']] },

/* ==================== أسماء ==================== */
{ id: 'name', cat: 'name', name: ['اسم واقف على قاعدة', 'Standing name'], d: ['تتصل الحروف والنقاط تلقائيًا، فيخرج الاسم قطعة واحدة.', 'Letters and dots are joined automatically, so the name comes out in one piece.'],
  params: [text('text', 'الاسم', 'Name', 'ياسمين'), font('lalezar'), num('w', 'عرض الاسم', 'Name width', 200, 50, 900), num('b', 'عرض الوصلات', 'Joint width', 3, 1.5, 10, .5), num('bold', 'تغليظ الحروف', 'Thicken letters', .4, 0, 4, .2), sel('mode', 'التثبيت', 'Mounting', 'stand', [['stand', 'قاعدة', 'Base'], ['wall', 'بلا قاعدة', 'No base']]), joint(['x', 'مع القاعدة', 'Into the base']), text('sub', 'سطر على القاعدة', 'Line on the base', '')],
  build(p, e) {
    const t = e.t; let r = e.tx(p.text, p.font, { w: p.w, h: p.w * .9, bold: p.bold }); if (!r.length) return { parts: [], size: [0, 0, 0] };
    let b = bbox(LZ.flat(r)); r = shift(r, 0, -b.y);
    if (p.mode === 'wall') { r = bridge(r, p.b); return { parts: [{ name: ['الاسم', 'Name'], r, place: { o: [0, t, 0], u: X, v: Z }, ex: [0, 0, 0] }], size: [b.w, t, b.h] }; }
    const bh = Math.max(7, p.b * 2), L = b.w, n = L > 260 ? 3 : 2, tw = Math.max(10, Math.min(26, L * .13)), xs = n === 2 ? [-L * .3, L * .3] : [-L * .36, 0, L * .36], depth = Math.max(42, Math.min(80, b.h * .55)), jx = e.j.x ? LZ.joint(L, t, e.j.x) : null, tt = jx ? teeth(jx).map(([x, w]) => [x - L / 2, w]) : xs.map(x => [x - tw / 2, tw]);
    r = bridge(union(shift(r, 0, bh - 1.4), [rrect(-L / 2, 0, L, bh, 1.2)]), p.b); r = union(r, tt.map(([x, w]) => rect(x, -t, w, t + 1)));
    const base = reg(rrect(-L / 2 - 9, -depth / 2, L + 18, depth, 9)), y = p.sub ? depth * .14 : 0;
    return { parts: [{ name: ['الاسم', 'Name'], r, place: { o: [0, y + t / 2, 2 * t], u: X, v: Z }, ex: [0, 0, .8] }, { name: ['قاعدة بفتحات', 'Slotted base'], r: diff(base, tt.map(([x, w]) => rect(x - .05, y - t / 2 - .05, w + .1, t + .1))), eng: label(p.sub, p.font, { w: L * .8, h: depth * .24, cy: -depth * .24 }, e), place: up(t), ex: [0, 0, 0] }, { name: ['قاعدة سفلية', 'Lower base'], r: base, place: up(0), ex: [0, 0, -.5] }], joint: { x: jx || { n, w: tw, g: xs[1] - xs[0] - tw, pre: (L - n * tw) / (n + 1) } }, size: [L + 18, depth, b.h + bh + 2 * t] };
  },
  tips: [['إن لم يعجبك شكل وصلة فجرّب خطًا آخر أو زد تغليظ الحروف.', 'If a joint looks awkward, try another font or thicken the letters.']] },

{ id: 'key', cat: 'name', name: ['ميداليات بالأسماء', 'Name keychains'], d: ['اكتب اسمًا واحدًا أو قائمة كاملة، وكل اسم يصبح ميدالية بحدود الاسم نفسه.', 'Type one name or a whole list. Each becomes a tag that follows its own outline.'],
  params: [text('text', 'الأسماء، تفصل بينها فاصلة', 'Names, separated by commas', 'سلمى، عمر، نور', { area: true }), font('marhey'), num('w', 'أقصى عرض للاسم', 'Maximum name width', 52, 20, 200), num('h', 'ارتفاع الاسم', 'Name height', 20, 8, 100), num('m', 'الإطار حول الاسم', 'Border around name', 3.5, 1.5, 12, .5), num('hole', 'قطر فتحة الحلقة', 'Ring hole', 4, 2, 10, .5), sel('mode', 'النوع', 'Style', 'eng', [['eng', 'قطعة واحدة محفورة', 'One layer, engraved'], ['two', 'طبقتان', 'Two layers']])],
  build(p, e) {
    const t = e.t, names = p.text.split(/[،,\n]+/).map(s => s.trim()).filter(Boolean).slice(0, 80), P = []; let y = 0, mx = 0;
    names.forEach((s, i) => {
      const r = e.tx(s, p.font, { w: p.w, h: p.h }); if (!r.length) return; const body0 = fill(bridge(offset(r, p.m), p.m * 1.6)), b = bbox(body0.map(q => q.o)), R = p.hole / 2 + 2.8, ar = /[\u0600-\u06FF]/.test(s), sx = ar ? 1 : -1;
      const pts = body0.flatMap(q => q.o), ex = pts.reduce((a, c) => c[0] * sx > a[0] * sx ? c : a), cx = ex[0] + sx * (R * .45), body = diff(offset(offset(union(body0, [circle(cx, ex[1], R)]), 1.5), -1.5), [circle(cx, ex[1], p.hole / 2)]);
      const col = i % 3, oy = -Math.floor(i / 3) * (p.h + 2 * p.m + 10), ox = -(col - Math.min(2, names.length - 1) / 2) * (p.w + 2 * p.m + 16), at = (z, k) => ({ o: [ox, oy, z], u: X, v: Y, ex: [0, 0, k] });
      if (p.mode === 'two') { const top = bridge(r, 1.8); P.push({ name: [`ظهر ${s}`, `Back ${s}`], r: body, score: top.map(q => ({ p: q.o, c: true })), place: at(0, 0) }, { name: [`اسم ${s}`, `Name ${s}`], r: top, place: at(t, 1), tone: 1 }); }
      else P.push({ name: [s, s], r: body, eng: r, place: at(0, 0) }); y = Math.min(y, oy - b.h); mx = Math.max(mx, b.w + 2 * R);
    });
    return { parts: P, size: [mx, bboxH(P), p.mode === 'two' ? 2 * t : t] };
  },
  tips: [['في نوع الطبقتين، الخط الأزرق على الظهر يحدد مكان لصق الاسم.', 'For two layers, the blue line on the back shows where to glue the name.']] },

{ id: 'sign', cat: 'name', name: ['لوحة باسم', 'Name plate'], d: ['لوحة باب أو مكتب أو درع تكريم، بسطرين وإطار.', 'A door sign, desk plate or award with two lines and a border.'],
  params: [sel('shape', 'الشكل', 'Shape', 'rr', [['rr', 'مستطيل مدوّر', 'Rounded'], ['oval', 'بيضاوي', 'Oval'], ['arch', 'قوس', 'Arch'], ['cut', 'أركان مقوّسة', 'Notched corners']]), text('a', 'السطر الأول', 'First line', 'د. هبة منصور'), text('b', 'السطر الثاني', 'Second line', 'طب الأسنان'), font('cairo'), num('w', 'العرض', 'Width', 260, 50, 1200), num('h', 'الارتفاع', 'Height', 110, 30, 900), bool('border', 'إطار محفور', 'Engraved border', true), sel('mount', 'التثبيت', 'Mounting', 'feet', [['feet', 'قدمان للمكتب', 'Desk feet'], ['two', 'فتحتان للتعليق', 'Two screw holes'], ['four', 'أربع فتحات', 'Four screw holes'], ['none', 'بلا تثبيت', 'None']])],
  build(p, e) {
    const t = e.t, w = p.w, h = p.h, m = Math.min(w, h), o = p.shape === 'oval' ? reg(ellipse(0, 0, w / 2, h / 2)) : p.shape === 'arch' ? reg(arch(-w / 2, -h / 2, w, h)) : p.shape === 'cut' ? diff([rect(-w / 2, -h / 2, w, h)], [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => circle(a * w / 2, b * h / 2, m * .13))) : reg(rrect(-w / 2, -h / 2, w, h, m * .1));
    const two = p.a.trim() && p.b.trim(), f = p.shape === 'oval' ? .8 : 1, sh = p.shape === 'arch' ? -h * .1 : 0, side = p.mount === 'two' && p.shape !== 'arch' ? .7 : .78;
    const eng = [...label(p.a, p.font, { w: w * side * f, h: h * (two ? .34 : .46), cy: sh + (two ? h * .13 : 0) }, e), ...label(p.b, p.font, { w: w * side * .86 * f, h: h * .16, cy: sh - h * .22 }, e)];
    if (p.border) { const g = m * .055 + 1.5; eng.push(...diff(offset(o, -g), offset(o, -g - Math.max(.8, m * .012)))); }
    const hx = w / 2 - m * .1 - 5, hy = p.mount === 'four' ? h / 2 - m * .1 - 5 : 0, hs = p.mount === 'two' || p.mount === 'four' ? (p.shape === 'arch' ? [[0, h / 2 - m * .26]] : p.shape === 'oval' && p.mount === 'four' ? [[-w * .28, h * .3], [w * .28, h * .3], [-w * .28, -h * .3], [w * .28, -h * .3]] : p.mount === 'two' ? [[-hx, 0], [hx, 0]] : [[-hx, hy], [hx, hy], [-hx, -hy], [hx, -hy]]) : [];
    const r = hs.length ? diff(o, hs.map(([x, y]) => circle(x, y, 2.2))) : o, feet = p.mount === 'feet', sd = 12, fh = 30, z = feet ? fh - sd + h / 2 : h / 2;
    if (feet && p.shape === 'oval') e.warn('القدمان تمسكان الشكل البيضاوي من حافة ضيقة. المستطيل أو القوس أنسب.', 'Feet hold an oval by a narrow edge. A rounded or arch shape works better.');
    const P = [{ name: ['اللوحة', 'Plate'], r, eng, place: { o: [0, t / 2, z], u: X, v: Z }, ex: [0, 0, .5] }];
    if (feet) P.push({ name: ['قدم', 'Foot'], r: diff([[[-34, 0], [34, 0], [34, 6], ...bez([34, 6], [22, 8], [16, fh], [9, fh]), [-9, fh], ...bez([-9, fh], [-16, fh], [-22, 8], [-34, 6])]], [rect(-t / 2 - .03, fh - sd, t + .06, sd + 1)]), places: [-w * .3, w * .3].map(x => ({ o: [x - t / 2, 0, 0], u: Y, v: Z })) });
    return { parts: P, size: [w, feet ? 68 : t, z + h / 2] };
  }, tips: [['للحفر على الأكريليك الشفاف اعكس الملف واحفر من الظهر ليبقى الوجه أملس.', 'On clear acrylic, mirror the file and engrave the back so the front stays smooth.']] },

/* ==================== مناسبات وديكور ==================== */
{ id: 'lantern', cat: 'deco', name: ['فانوس رمضان', 'Ramadan lantern'], d: ['فانوس بنوافذ مزخرفة وقبة وهلال، وسقفه يُرفع لتغيير الإضاءة.', 'Pierced windows, a dome and a crescent. The roof lifts off to change the light.'],
  params: [num('n', 'عدد الجوانب', 'Sides', 6, 4, 8), num('w', 'العرض', 'Width', 105, 60, 400), num('h', 'ارتفاع الجسم', 'Body height', 120, 60, 500), sel('pat', 'الزخرفة', 'Pattern', 'khatam', PAT), num('g', 'مقاس الزخرفة', 'Pattern size', 17, 10, 60), joint(['x', 'كل ضلع', 'Each side']), text('text', 'اسم على الواجهة', 'Name on the front', ''), font('ruqaa')],
  build(p, e) {
    const t = e.t, n = p.n, A = p.w / 2, a = 2 * A * Math.tan(PI / n), Hw = p.h, rot = -PI / 2, tw = Math.min(24, a * .42), jx = LZ.joint(a, t, { m: 2, ...(e.j.x || { n: 1, g: (a - tw) / 2 }) }), tt = teeth(jx), out = ngon(n, A + t + 7, rot), foot = p.text ? Math.min(22, Hw * .18) : 7;
    const slots = Array.from({ length: n }, (_, i) => tt.map(([x, w]) => LZ.rot(rect(A - .05, x - a / 2 - .05, t + .1, w + .1), rot + 2 * PI * i / n))).flat(), win = reg(arch(6.5, foot, a - 13, Hw - foot - 7));
    const wall = pierce(union([rect(0, 0, a, Hw)], tt.flatMap(([x, w]) => [rect(x, -t, w, t + 1), rect(x, Hw - 1, w, t + 1)])), win, lattice(win, p.pat, p.g, Math.max(1.8, p.g * .12)));
    const pl = Array.from({ length: n }, (_, i) => { const f = rot + 2 * PI * i / n, w = [Math.cos(f), Math.sin(f), 0], u = [-Math.sin(f), Math.cos(f), 0]; return { o: [A * w[0] - a / 2 * u[0], A * w[1] - a / 2 * u[1], t], u, v: Z, ex: [w[0] * .8, w[1] * .8, 0] }; });
    const R = A * .86, Hd = A * 1.35, half = bez([R, 0], [R * 1.42, Hd * .42], [R * .2, Hd * .56], [R * .1, Hd], 26), dome = [[-R, 0], [R, 0], ...half, ...half.map(([x, y]) => [-x, y]).reverse()], col = t / 2 + 4, inn = diff(offset([dome], -5.5), [rect(-col, -5, 2 * col, Hd * 2)]).filter(i => Math.abs(LZ.area(i.o)) > 40), rc = Math.max(9, R * .3);
    const dt = 12, dx = R * .58, tabs = [rect(-dx - dt / 2, -t, dt, t + 1), rect(dx - dt / 2, -t, dt, t + 1)], moon = diff([circle(0, Hd + rc * .72, rc)], [circle(0, Hd + rc * 1.12, rc * .8)]);
    const finA = diff(union([dome], tabs, moon), inn, [rect(-t / 2 - .05, -t - 1, t + .1, Hd * .42 + t + 1)]), finB = diff(inter(union([dome], tabs), [rect(-2 * R, -t - 1, 4 * R, Hd * .8 + t + 1)]), inn, [rect(-t / 2 - .05, Hd * .42, t + .1, Hd)]);
    const cross = [[-dx, 0], [dx, 0]].flatMap(([x]) => [rect(x - dt / 2 - .05, -t / 2 - .05, dt + .1, t + .1), rect(-t / 2 - .05, x - dt / 2 - .05, t + .1, dt + .1)]), z = 2 * t + Hw, P = [];
    P.push({ name: ['القاعدة', 'Base'], r: diff([out], slots), place: up(0), ex: [0, 0, -.5] });
    if (p.text) P.push({ name: ['جانب بالاسم', 'Name wall'], r: wall, eng: label(p.text, p.font, { w: a * .74, h: foot * .62, cx: a / 2, cy: foot * .5 }, e), place: pl[0], ex: pl[0].ex }, { name: ['جانب', 'Wall'], r: wall, places: pl.slice(1) }); else P.push({ name: ['جانب', 'Wall'], r: wall, places: pl });
    P.push({ name: ['السقف', 'Roof'], r: diff([out], slots, cross), place: up(t + Hw), ex: [0, 0, .5] }, { name: ['القبة بالهلال', 'Dome with crescent'], r: finA, place: { o: [0, t / 2, z], u: X, v: Z }, ex: [0, 0, 1.35] }, { name: ['القبة', 'Dome'], r: finB, place: { o: [-t / 2, 0, z], u: Y, v: Z }, ex: [0, 0, .9] });
    if (a < 34) e.warn('الجوانب ضيقة على الزخرفة. زد العرض أو قلّل عدد الجوانب.', 'The walls are narrow for this pattern. Widen the lantern or use fewer sides.');
    return { parts: P, joint: { x: jx }, size: [bbox([out]).w, bbox([out]).h, z + Hd + rc * 1.7] };
  },
  tips: [['لا تلصق السقف بالجوانب لتتمكن من تغيير الإضاءة.', 'Leave the roof unglued so you can reach the light.'], ['استخدم إضاءة LED فقط، ولا تضع لهبًا داخل فانوس خشبي.', 'Use LED lights only. Never put a flame inside a wooden lantern.'], ['ورق شفاف أو أكريليك ملوّن خلف النوافذ يجعل الضوء أجمل.', 'Tracing paper or coloured acrylic behind the windows softens the light.']] },

{ id: 'coaster', cat: 'deco', name: ['قواعد أكواب مزخرفة', 'Patterned coasters'], d: ['طقم قواعد أكواب بنجمة إسلامية أو خلية نحل، بأي عدد.', 'A set of coasters with an Islamic star or honeycomb pattern.'],
  params: [sel('shape', 'الشكل', 'Shape', 'round', [['round', 'دائرة', 'Round'], ['sq', 'مربع', 'Square'], ['hex', 'مسدس', 'Hexagon']]), sel('pat', 'الزخرفة', 'Pattern', 'star', [['star', 'نجمة كبيرة', 'Big star'], ...PAT]), num('n', 'رؤوس النجمة', 'Star points', 12, 6, 20, 2), num('w', 'المقاس', 'Size', 95, 50, 300), num('s', 'عرض الخطوط', 'Rib width', 2.2, 1.2, 6, .2), num('q', 'العدد', 'Quantity', 4, 1, 40), bool('back', 'ظهر سادة لكل قطعة', 'Solid back for each', true)],
  build(p, e) {
    const t = e.t, w = p.w, o = p.shape === 'sq' ? reg(rrect(-w / 2, -w / 2, w, w, 8)) : p.shape === 'hex' ? smooth([ngon(6, w / 2, 0)], 6, .1) : reg(circle(0, 0, w / 2)), inn = offset(o, -5.5), R = w / 2 - 4.5, L = [];
    let ribs; if (p.pat === 'star') { const n = p.n, k = [Math.floor(n * .42), Math.max(2, Math.floor(n * .29))]; for (const q of new Set(k)) for (let i = 0; i < n; i++) { const a = 2 * PI * i / n, b = 2 * PI * (i + q) / n, S = p.shape === 'sq' ? 1.3 : p.shape === 'hex' ? 1.12 : 1; L.push([[R * S * Math.cos(a), R * S * Math.sin(a)], [R * S * Math.cos(b), R * S * Math.sin(b)]]); } const ir = R * (p.shape === 'sq' ? 1.3 : p.shape === 'hex' ? 1.12 : 1) * Math.cos(PI * k[0] / n) + p.s * .6; ribs = union(stroke(L, p.s), diff([circle(0, 0, ir)], [circle(0, 0, Math.max(.5, ir - p.s))])); } else ribs = lattice(inn, p.pat, w / 5, p.s);
    const r = pierce(o, inn, ribs), P = [], pos = i => [(i % 2) * (w + 14) - (p.q > 1 ? (w + 14) / 2 : 0), -Math.floor(i / 2) * (w + 14), 0], sh = Array.from({ length: p.q }, (_, i) => i);
    P.push({ name: ['الوجه المزخرف', 'Pattern layer'], r, places: sh.map(i => { const q = pos(i); return { o: [q[0], q[1], p.back ? t : 0], u: X, v: Y }; }), ex: [0, 0, 1], tone: p.back ? 1 : 0 }); if (p.back) P.push({ name: ['الظهر', 'Back'], r: o, places: sh.map(i => ({ o: pos(i), u: X, v: Y })), ex: [0, 0, 0] });
    return { parts: P, size: [w, w, (p.back ? 2 : 1) * t] };
  }, tips: [['وجه خشبي فوق ظهر من الأكريليك الملوّن يبرز الزخرفة.', 'A wood face over a coloured acrylic back makes the pattern stand out.']] },

/* ==================== ألعاب ==================== */
{ id: 'puzzle', cat: 'play', name: ['بازل بإطار', 'Jigsaw with frame'], d: ['بازل بأي عدد من القطع، بإطار وظهر، ويمكن طباعة صورة عليه قبل القص.', 'A jigsaw with any piece count, a frame and a back. Print a picture on it before cutting.'],
  params: [num('w', 'الطول', 'Length', 200, 40, 1000), num('h', 'العرض', 'Width', 150, 40, 1000), num('nx', 'قطع بالطول', 'Pieces along length', 5, 2, 30), num('ny', 'قطع بالعرض', 'Pieces along width', 4, 2, 30), num('seed', 'شكل التقطيع', 'Cut variation', 1, 1, 99), bool('frame', 'إطار وظهر', 'Frame and back', true), text('text', 'كتابة محفورة', 'Engraved text', 'أنا مبدع'), font('marhey')],
  build(p, e) {
    const t = e.t, W = p.w, H = p.h, cw = W / p.nx, ch = H / p.ny; let sd = p.seed * 7919 + 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, lines = [];
    const edge = (a, b, amp) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], s = rnd() > .5 ? 1 : -1, j = (rnd() - .5) * .1, q = .92 + rnd() * .16, m = (x, y) => { const X1 = (.5 + j + (x - .5)) * L * 1, Y1 = y * amp * s * q; return [a[0] + u[0] * X1 - u[1] * Y1, a[1] + u[1] * X1 + u[0] * Y1]; }, h = [[[.15, .03], [.44, -.1], [.405, .06]], [[.385, .13], [.3, .13], [.3, .21]], [[.3, .3], [.41, .33], [.5, .33]], [[.59, .33], [.7, .3], [.7, .21]], [[.7, .13], [.615, .13], [.595, .06]]], k = amp / L, sc = ([x, y]) => m(.5 + (x - .5) * Math.min(1, k * 1.0), y); let P = a, out = []; for (const [c, d, f] of h) { const A = sc(c), B = sc(d), C = sc(f); out.push(...bez(P, A, B, C, 9)); P = C; } out.push(...bez(P, sc([.56, -.1]), [b[0] - u[0] * L * .15 - u[1] * .03 * amp * s, b[1] - u[1] * L * .15 + u[0] * .03 * amp * s], b, 9)); return out; };
    const amp = Math.min(cw, ch);
    for (let i = 1; i < p.nx; i++) { let l = [[i * cw, 0]]; for (let j = 0; j < p.ny; j++) l.push(...edge([i * cw, j * ch], [i * cw, (j + 1) * ch], amp)); lines.push({ p: l }); }
    for (let j = 1; j < p.ny; j++) { let l = [[0, j * ch]]; for (let i = 0; i < p.nx; i++) l.push(...edge([i * cw, j * ch], [(i + 1) * cw, j * ch], amp)); lines.push({ p: l }); }
    if (amp < 14) e.warn('القطع أصغر من 14 مم، وقد تنكسر في الخشب.', 'Pieces under 14 mm may snap in wood.');
    const m = 14, P = [{ name: ['البازل', 'Jigsaw'], r: reg(rrect(0, 0, W, H, 4)), lines, eng: label(p.text, p.font, { w: W * .8, h: H * .5, cx: W / 2, cy: H / 2 }, e), place: { o: [0, 0, p.frame ? t : 0], u: X, v: Y }, ex: [0, 0, .8] }];
    if (p.frame) P.push({ name: ['الإطار', 'Frame'], r: diff([rrect(-m, -m, W + 2 * m, H + 2 * m, 9)], [rrect(-.5, -.5, W + 1, H + 1, 4.3)]), place: up(t), ex: [0, 0, 1.4], tone: 1 }, { name: ['الظهر', 'Back'], r: reg(rrect(-m, -m, W + 2 * m, H + 2 * m, 9)), place: up(0), ex: [0, 0, 0], tone: 1 });
    return { parts: P, size: [W + (p.frame ? 2 * m : 0), H + (p.frame ? 2 * m : 0), (p.frame ? 2 : 1) * t] };
  }, tips: [['إذا أردت طباعة صورة أو لصقها فقص البازل من لوح مستقل، وابدأ بالخطوط الداخلية.', 'If you print or glue a picture on it, cut the jigsaw from its own sheet, inner lines first.']] },

{ id: 'letters', cat: 'play', name: ['بازل حروف الاسم', 'Name letter puzzle'], d: ['كل حرف قطعة تُرفع وتعود إلى مكانها، هدية تعليمية للأطفال.', 'Every letter lifts out and fits back in its place. A learning gift for children.'],
  params: [text('text', 'الاسم', 'Name', 'سليم'), font('marhey'), num('h', 'ارتفاع الحروف', 'Letter height', 60, 25, 200), num('m', 'الحافة', 'Margin', 14, 6, 40), num('b', 'عرض وصلة النقاط', 'Dot joint width', 5, 3, 12, .5)],
  build(p, e) {
    const t = e.t, f = TX.pick(p.text, p.font), ch = [...p.text.replace(/[\u064B-\u065F\u0640]/g, '')].filter(c => c.trim()).slice(0, 14); if (!ch.length) return { parts: [], size: [0, 0, 0] };
    const raw = ch.map(c => TX.raw(c, f)).filter(r => r.length), hs = Math.max(...raw.map(r => bbox(r).h)), k = p.h / hs, rtl = /[\u0600-\u06FF]/.test(p.text), g = Math.max(5, p.h * .12); let x = 0; const L = [];
    for (const r of raw) { const b = bbox(r), w = b.w * k; if (rtl) x -= w; const q = LZ.raw(r.map(a => a.map(([u, v]) => [(u - b.x) * k + x, v * k]))); L.push(bridge(offset(offset(q, .6), -.2), p.b)); x += rtl ? -g : w + g; }
    const all = bbox(L.flatMap(LZ.flat)), board = rrect(all.x - p.m, all.y - p.m, all.w + 2 * p.m, all.h + 2 * p.m, 10), outs = L.flatMap(r => r.map(i => i.o)), holes = L.flatMap(r => r.flatMap(i => i.h.map(h => ({ p: h, c: true })))), o = -all.x - all.w / 2, oy = -all.y - all.h / 2;
    return { parts: [{ name: ['اللوح والحروف', 'Board and letters'], r: reg(board), view: diff([board], outs), lines: outs.map(q => ({ p: q, c: true })), score: holes, place: { o: [o, oy, t], u: X, v: Y }, ex: [0, 0, .6] }, { name: ['الظهر', 'Back'], r: reg(board), place: { o: [o, oy, 0], u: X, v: Y }, ex: [0, 0, 0] }],
      show: L.map((r, i) => ({ r: r.map(q => ({ o: q.o, h: [] })), score: r.flatMap(q => q.h.map(h => ({ p: h, c: true }))), place: { o: [o, oy, t + (i === 1 ? t * 1.6 : t * .5)], u: X, v: Y }, ex: [0, 0, 1.4], tone: 2 + i % 4 })), size: [all.w + 2 * p.m, all.h + 2 * p.m, 2 * t] };
  }, tips: [['الحروف تخرج من اللوح نفسه، وعرض القص هو ما يصنع الفراغ حولها.', 'The letters come out of the same board. The width of the cut gives the clearance.'], ['للأطفال: استخدم ألوانًا آمنة وصنفر الحواف جيدًا.', 'For children, use child-safe paint and sand every edge well.']] },

/* ==================== عملي ==================== */
{ id: 'phone', cat: 'work', name: ['حامل جوال', 'Phone stand'], d: ['يُركّب بلا غراء، للجوال أو الجهاز اللوحي، مع فتحة للشاحن.', 'Slots together without glue, for a phone or a tablet, with a cable hole.'],
  params: [sel('size', 'الجهاز', 'Device', 'phone', [['phone', 'جوال', 'Phone'], ['tab', 'جهاز لوحي', 'Tablet']]), num('w', 'العرض', 'Width', 70, 40, 260), num('a', 'زاوية الميل', 'Lean angle', 68, 50, 78), text('text', 'اسم على الظهر', 'Name on the back', 'كريم'), font('lalezar')],
  build(p, e) {
    const t = e.t, K = p.size === 'tab' ? 1.45 : 1, th = p.a * PI / 180, b = [Math.cos(th), Math.sin(th)], s = [-b[1], b[0]], sw = Math.max(12, t + 7), C = [30 + 8 * K, 22 + 3 * K], at = (q, d, l) => [q[0] + d[0] * l, q[1] + d[1] * l], T = at(C, b, 92 * K), ls = 15 + sw + 3 * (K - 1) * 10, S = at(C, s, ls), Lp = at(S, b, 12), y0 = sw / 2, rx = Math.max(T[0] + 34 * K, C[0] + 66 * K);
    const side = stroke([[[S[0] - 2, y0], [rx, y0]], [[rx, y0], T], [C, T], [S, C], [S, Lp], [[S[0] - 2, y0], S], [C, [C[0] + 4, y0]]], sw), bl = 58 * K, bt = 24 * K, bc = 50 * K, sl = ls - 9, st = Math.min(14, sl * .7), sc = ls / 2, gl = 34 * K, gt = 18 * K, gx = rx - 30 * K;
    const slot = (q, d, c, l) => { const m = at(q, d, c), a = Math.atan2(d[1], d[0]); return LZ.move(LZ.rot(rect(-l / 2 - .05, -t / 2 - .05, l + .1, t + .1), a), m[0], m[1]); };
    const r = diff(side, [slot(C, b, bc, bt), slot(C, s, sc, st), slot([gx, y0], [1, 0], 0, gt)]), W = p.w, cross = (d, l) => union([rect(0, 0, W, d)], [rect(-t, d / 2 - l / 2, W + 2 * t, l)]);
    const put = (q, d, c, len) => { const m = at(q, d, c - len / 2), v = [0, d[0], d[1]], w = [0, -d[1], d[0]]; return { o: [t, m[0] - w[1] * t / 2, m[1] - w[2] * t / 2], u: X, v }; };
    const flip = [-s[0], -s[1]], shelf = put(S, flip, ls - sc, sl);
    return { parts: [{ name: ['جانب', 'Side'], r, places: [{ o: [0, 0, 0], u: Y, v: Z, ex: [-.8, 0, 0] }, { o: [W + t, 0, 0], u: Y, v: Z, ex: [.8, 0, 0] }] }, { name: ['مسند الظهر', 'Back rest'], r: cross(bl, bt), eng: label(p.text, p.font, { w: W * .74, h: bl * .5, cx: W / 2, cy: bl / 2 }, e), place: put(C, b, bc, bl), ex: [0, 0, 0] },
      { name: ['الرف', 'Shelf'], r: diff(cross(sl, st), [rrect(W / 2 - 8, sl / 2 - 4.5, 16, 9, 4.5)]), place: shelf, ex: [0, 0, 0] }, { name: ['رباط خلفي', 'Rear brace'], r: cross(gl, gt), place: { o: [t, gx - gl / 2, y0 - t / 2], u: X, v: Y }, ex: [0, 0, 0] }], size: [W + 2 * t, rx + sw / 2 - (S[0] - 2 - sw / 2), bbox(LZ.flat(side)).Y] };
  }, tips: [['أدخل القطع العرضية الثلاث في أحد الجانبين، ثم أغلق الجانب الآخر.', 'Fit the three cross pieces into one side, then close with the other.'], ['إن كان التركيب مرتخيًا فزد عرض الشعاع 0.05 وجرّب مرة أخرى.', 'If the fit is loose, raise the beam width by 0.05 and try again.']] },

{ id: 'gauge', cat: 'work', name: ['بطاقة ضبط المقاس', 'Fit test card'], d: ['قصّها مرة واحدة لكل خامة لتعرف سُمكها الحقيقي وعرض شعاع ماكينتك.', 'Cut it once per material. It tells you the true thickness and your beam width.'],
  params: [num('s', 'الفرق بين كل فتحة والتالية', 'Step between slots', .1, .05, .3, .05), num('n', 'عدد الفتحات', 'Slots', 7, 5, 11, 2)], fonts: () => ['cairo'],
  build(p, e) {
    const t = e.t, n = p.n, pitch = Math.max(16, t + 11), W = n * pitch + 8, H = 46, cut = [], eng = [];
    for (let i = 0; i < n; i++) { const v = +(t + (i - (n - 1) / 2) * p.s).toFixed(2), x = 4 + pitch * (i + .5); cut.push(rect(x - v / 2, H - 16, v, 17)); eng.push(...e.tx(v.toFixed(2), 'cairo', { w: pitch * .8, h: 4.2, cx: x, cy: H - 23 })); }
    const K = [], kw = 100; for (let i = 1; i < 10; i++) K.push({ p: [[i * 10, 0], [i * 10, 18]] });
    return { parts: [{ name: ['مشط الفتحات', 'Slot comb'], r: diff([rrect(0, 0, W, H, 2)], cut), eng: [...eng, ...e.tx('1', 'cairo', { h: 7, cx: 12, cy: 10 })], nokerf: true, place: { o: [-W / 2, 16, 0], u: X, v: Y }, ex: [0, 0, 0] }, { name: ['قطعة التجربة', 'Test piece'], r: reg(rrect(0, 0, 50, 22, 1)), eng: e.tx('2', 'cairo', { h: 7, cx: 25, cy: 11 }), nokerf: true, place: { o: [-W / 2, -14, 0], u: X, v: Y }, ex: [0, 0, 0] }, { name: ['شريط 10 قطع', '10-piece strip'], r: reg(rect(0, 0, kw, 18)), lines: K, nokerf: true, place: { o: [-W / 2, -40, 0], u: X, v: Y }, ex: [0, 0, 0] }], size: [W, 86, t] };
  }, tips: [['جرّب قطعة التجربة (2) في فتحات المشط (1). الفتحة التي تدخلها بضغطة خفيفة هي السُمك الذي تكتبه.', 'Try the test piece (2) in the comb (1). The slot that takes a light push is the thickness to enter.'], ['ضع القطع العشر متلاصقة وقِس طولها. (100 ناقص الطول) على 10 يساوي عرض الشعاع.', 'Push the ten strip pieces together and measure. (100 minus the length) divided by 10 is your beam width.']] },
];
const bboxH = P => P.length ? Math.max(...P.map(q => bbox(LZ.flat(q.r)).h)) : 0;
self.MODELS = M;
self.CATS = [['box', 'علب وصواني', 'Boxes and trays'], ['name', 'أسماء ولوحات', 'Names and signs'], ['deco', 'رمضان وديكور', 'Ramadan and decor'], ['play', 'ألعاب أطفال', 'Puzzles'], ['work', 'أدوات عملية', 'Practical']];

const p2 = t => t * .95;
/* بناء تصميم: القيم + إعدادات الماكينة ← قطع جاهزة */
self.buildModel = (m, p, s) => {
  const warns = [], e = { t: s.t, bed: [s.bw, s.bh], warn: (a, b) => warns.push([a, b]), tx: (str, f, o) => TX.region(str, f, o), j: p.j?.on ? p.j : {} }, out = m.build(p, e), items = [], J = out.joint || out.parts.joint, ja = m.params.find(q => q.type === 'joint');
  if (J && ja) { out.joint = J; if (p.j?.on) for (const a of ja.ax) { const q = J[a.k]; if (q?.adj) warns.push(q.n ? [`${a.l[0]}: العدد والمسافة أكبر من الضلع، فاستُخدم ${q.n} بمسافة ${q.g} مم.`, `${a.l[1]}: that count and spacing do not fit the edge, so it uses ${q.n} with ${q.g} mm between.`] : [`${a.l[0]}: الضلع أقصر من أن يحمل تعشيقًا بهذا السُمك.`, `${a.l[1]}: this edge is too short for joints at this thickness.`]); else if (q && !ja.fixed && Math.min(q.g, q.w) < p2(s.t)) warns.push([`${a.l[0]}: بعض الأسنان أرفع من سُمك الخامة وقد تنكسر.`, `${a.l[1]}: some teeth are thinner than the material and may snap.`]); } }
  for (const q of out.parts) { q.places ??= q.place ? [q.place] : []; q.g = LZ.finish(q, s.kerf); const n = q.q || q.places.length || 1; for (let i = 0; i < n; i++) items.push({ ...q.g, name: q.name }); }
  return { ...out, warns, items, sheets: LZ.nest(items, s.bw, s.bh, s.gap ?? 3) };
};
self.defaults = m => Object.fromEntries(m.params.map(q => [q.k, q.d]));
self.fontsFor = (m, p) => [...new Set([...(m.fonts?.() || []), ...(m.params.some(q => q.type === 'font') && m.params.some(q => q.type === 'text' && String(p[q.k] || '').trim()) ? m.params.filter(q => q.type === 'text').map(q => TX.pick(p[q.k], p.font)) : [])])];
}
