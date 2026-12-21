import { util as U } from './engine.js';

var chip = U.chip;
var SUP = ['ᵃ', 'ᵇ', 'ᶜ', 'ᵈ', 'ᵉ', 'ᶠ', 'ᵍ', 'ʰ', 'ⁱ', 'ʲ', 'ᵏ', 'ˡ', 'ᵐ', 'ⁿ', 'ᵒ', 'ᵖ'];

/* elemek állandó kulccsal; az ismétlődő értékek felső indexet kapnak (ᵃ, ᵇ, …) az eredeti sorrend szerint */
function mkElems(vals, pre) {
  var cnt = {}, seen = {};
  vals.forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; });
  return vals.map(function (v, i) {
    var rk = 0, lab = String(v);
    if (cnt[v] > 1) { rk = seen[v] || 0; seen[v] = rk + 1; lab += SUP[rk % SUP.length]; }
    return { v: v, k: (pre || 'e') + i, lab: lab, rk: rk, dup: cnt[v] > 1 };
  });
}

function hasDup(list) { return list.some(function (e) { return e.dup; }); }

function isStable(list) {
  var last = {};
  for (var x = 0; x < list.length; x++) {
    var e = list[x]; if (!e.dup) continue;
    if (last[e.v] !== undefined && last[e.v] > e.rk) return false;
    last[e.v] = e.rk;
  }
  return true;
}

function labs(list) { return '[' + list.map(function (e) { return e.lab; }).join(', ') + ']'; }

function dec(x, d) { return x.toFixed(d).replace('.', ','); }

function harm(n) { var h = 0; for (var i = 1; i <= n; i++) h += 1 / i; return h; }

function avgQS(n) { return n < 2 ? 0 : 2 * (n + 1) * harm(n) - 4 * n; }

function ceilLog2(n) { var c = 0, p = 1; while (p < n) { p *= 2; c++; } return c; }

function floorLog2(n) { var c = 0; while (n >= 2) { n = Math.floor(n / 2); c++; } return c; }

function lowerBound(n) { var s = 0; for (var i = 2; i <= n; i++) s += Math.log(i) / Math.LN2; return Math.ceil(s - 1e-9); }

function swapArr(a, x, y) { var t = a[x - 1]; a[x - 1] = a[y - 1]; a[y - 1] = t; }

function st2(k1, v1, k2, v2, k3, v3, k4, v4) {
  var o = {};
  if (k1 !== undefined && k1 !== null) o[k1] = v1;
  if (k2 !== undefined && k2 !== null) o[k2] = v2;
  if (k3 !== undefined && k3 !== null) o[k3] = v3;
  if (k4 !== undefined && k4 !== null) o[k4] = v4;
  return o;
}

function dash(x) { return (x === undefined || x === null) ? '–' : x; }

/* a futás belül 1-től számol, a kiírás 0-tól */
function ix(x) { return (x === undefined || x === null) ? '–' : x - 1; }

function checkInts(a, name, min, max) {
  if (!Array.isArray(a) || a.some(function (x) { return typeof x !== 'number' || !isFinite(x) || Math.floor(x) !== x; }))
    throw new Error(name + ': csak egész számokat adj meg, vesszővel vagy szóközzel elválasztva.');
  if (a.length < min) throw new Error(name + ': legalább ' + min + ' elem kell.');
  if (a.length > max) throw new Error(name + ': legfeljebb ' + max + ' elem legyen, hogy az ábra olvasható maradjon.');
  if (a.some(function (x) { return x < -99 || x > 999; })) throw new Error(name + ': az elemek −99 és 999 közé essenek.');
}

function pitchFor(labels) {
  var w = 36;
  labels.forEach(function (s) { w = Math.max(w, U.textW(s, 15) + 16); });
  return Math.max(46, Math.ceil(w + 10));
}

/* ---- „sorok” panel: tömbök egymás alatt, az elemek sorok között is átúsznak ----
   Egyetlen gráfpanel téglalap alakú csúcsokkal, így a kulcs (csúcs-id) szerinti mozgás
   a sorok (pl. B → D, A → S → A) között is animálódik. */
function rowsPanel(o) {
  var P = o.P || 46, nodes = [], edges = [], rowY = {};
  var X = function (pos) { return (pos - 1) * P; };
  o.rows.forEach(function (rw) {
    rowY[rw.id] = rw.y;
    if (!rw.n) nodes.push({ id: 'G' + rw.id + '0', label: '∅', shape: 'rect', r: 18, x: X(1), y: rw.y, s: 'empty', sub: rw.label, subPos: 'l' });
    for (var t = 1; t <= rw.n; t++) {
      nodes.push({ id: 'G' + rw.id + t, label: '', shape: 'rect', r: 18, x: X(t), y: rw.y, s: (o.slots && o.slots[rw.id + t]) || 'empty', sub: t === 1 ? rw.label : undefined, subPos: 'l' });
      nodes.push({ id: 'I' + rw.id + t, label: t - 1, x: X(t), y: rw.y + 33, r: 0.01, s: 'dim' });
    }
  });
  o.cells.forEach(function (c) {
    var nd = { id: c.id, label: c.v, shape: 'rect', r: 18, x: X(c.pos), y: rowY[c.row] };
    if (c.s) nd.s = c.s;
    if (c.top) { nd.sub = c.top; nd.subPos = 't'; }
    nodes.push(nd);
  });
  (o.ptrs || []).forEach(function (p) {
    nodes.push({ id: 'P' + p.id, label: p.label, x: X(p.pos), y: rowY[p.row] - 50, r: 0.01 });
    nodes.push({ id: 'Q' + p.id, label: '↓', x: X(p.pos), y: rowY[p.row] - 32, r: 0.01 });
  });
  (o.ranges || []).forEach(function (g) {
    var y = rowY[g.row] + 52 + (g.lvl || 0) * 26;
    nodes.push({ id: 'RA' + g.id, label: '', x: X(g.from) - 17, y: y, r: 0.01, s: 'dim' });
    nodes.push({ id: 'RB' + g.id, label: '', x: X(g.to) + 17, y: y, r: 0.01, s: 'dim' });
    edges.push({ u: 'RA' + g.id, v: 'RB' + g.id, s: g.s, label: g.label, k: 'R' + g.id });
  });
  var pn = { type: 'graph', id: o.id, title: o.title, nodes: nodes, edges: edges, r: 18 };
  if (o.scale) pn.scale = o.scale;
  if (o.br) pn.br = true;
  return pn;
}

/* ---- Lomuto-féle Feloszt lépésenként ----
   emit(o, sor, üzenet): o = {reg(idx)→állapot, st:{idx:állapot}, regions:[…], ptrs:[…], p, i, j, q} */
function lomutoFinal(l, r, q) {
  return {
    reg: function (idx) { if (idx < l || idx > r) return null; if (idx < q) return 'visit'; if (idx === q) return 'done'; return 'new'; },
    regions: (function () { var g = []; if (q - 1 >= l) g.push({ from: l, to: q - 1, label: '≤ p', s: 'active' }); if (r >= q + 1) g.push({ from: q + 1, to: r, label: '> p', s: 'bad' }); return g; })()
  };
}

function lomuto(a, l, r, cnt, emit) {
  var p = a[r - 1], i = l - 1, j;
  var reg = function (jj) {
    return function (idx) {
      if (idx < l || idx > r) return null;
      if (idx === r) return 'pivot';
      if (idx <= i) return 'visit';
      if (idx < jj) return 'new';
      return null;
    };
  };
  var regs = function (jj) {
    var g = [];
    if (i >= l) g.push({ from: l, to: i, label: '≤ p', s: 'active' });
    if (jj - 1 >= i + 1) g.push({ from: i + 1, to: jj - 1, label: '> p', s: 'bad' });
    return g;
  };
  var ptr = function (jj) { var q = [{ i: i + 1, label: 'b' }]; if (jj !== null) q.push({ i: jj, label: 'j' }); return q; };
  emit({ reg: reg(l), regions: regs(l), ptrs: ptr(null), p: p.lab, b: i }, 6,
    'p ← A[' + (r - 1) + '] = ' + chip(p.lab, 'pivot') + ' (az utolsó elem a pivot), b ← ℓ = ' + i + '. Az A[ℓ..b − 1] („≤ p”) rész még üres; a ciklus j-vel végigmegy A[' + (l - 1) + '..' + (r - 2) + ']-en.');
  for (j = l; j <= r - 1; j++) {
    var e = a[j - 1], le = e.v <= p.v;
    cnt.cmp++;
    if (le && i + 1 === j) {
      i++;
      emit({ reg: reg(j + 1), st: st2(j, 'cmp'), regions: regs(j + 1), ptrs: ptr(j), p: p.lab, b: i, j: j - 1 }, [7, 8, 9],
        'j = ' + (j - 1) + ': A[' + (j - 1) + '] = ' + chip(e.lab, 'cmp') + ' ≤ p = ' + chip(p.lab, 'pivot') + ', és most b = j, így a csere(A[b], A[j]) önmagával cserél: semmi sem mozdul, csak a „≤ p” rész nő eggyel, b ← ' + i + '.');
      continue;
    }
    emit({ reg: reg(j), st: st2(j, 'cmp'), regions: regs(j), ptrs: ptr(j), p: p.lab, b: i, j: j - 1 }, [7, 8],
      'j = ' + (j - 1) + ': A[' + (j - 1) + '] = ' + chip(e.lab, 'cmp') + (le ? ' ≤ ' : ' > ') + 'p = ' + chip(p.lab, 'pivot') + '. ' +
      (le ? 'A „≤ p” részhez tartozik, ezért a 9. sorban a rész végére cseréljük.' : 'Marad a helyén: a „> p” rész eggyel hosszabb lesz.'));
    if (le) {
      i++;
      var big = a[i - 1];
      swapArr(a, i, j); cnt.sw++;
      emit({ reg: reg(j + 1), st: st2(i, 'swap', j, 'swap'), regions: regs(j + 1), ptrs: ptr(j), p: p.lab, b: i, j: j - 1 }, 9,
        'csere(A[' + (i - 1) + '], A[' + (j - 1) + ']), majd b ← b + 1 = ' + i + ': ' + chip(e.lab, 'swap') + ' a „≤ p” rész végére kerül, ' + chip(big.lab, 'swap') + ' (eddig a „> p” rész első eleme) pedig a „> p” rész végére.');
    }
  }
  var q = i + 1, F = lomutoFinal(l, r, q);
  if (q !== r) {
    var other = a[q - 1];
    swapArr(a, q, r); cnt.sw++;
    emit({ reg: F.reg, st: st2(q, 'swap', r, 'swap'), regions: F.regions, ptrs: [{ i: q, label: 'b' }], p: p.lab, b: i, q: q - 1 }, 10,
      'A ciklus véget ért. csere(A[b], A[r]) = csere(A[' + (q - 1) + '], A[' + (r - 1) + ']): a pivot (' + chip(p.lab, 'swap') + ') a két rész közé, a végleges helyére kerül, ' + chip(other.lab, 'swap') + ' pedig a résztömb végére. Visszatérési érték: q = b = ' + (q - 1) + '.');
  } else {
    emit({ reg: F.reg, regions: F.regions, ptrs: [{ i: q, label: 'b' }], p: p.lab, b: i, q: q - 1 }, 10,
      'A ciklus véget ért. b = ' + (q - 1) + ' = r: minden elem ≤ p volt, a pivot már a helyén van (önmagával cserél). Visszatérési érték: q = ' + (q - 1) + '.');
  }
  return q;
}
var ALG3 = [
  'eljárás ÖFRend(A[ℓ..r])',
  '  ha ℓ < r akkor',
  '    m ← ⌊(ℓ + r)/2⌋',
  '    ÖFRend(A[ℓ..m]);  ÖFRend(A[m + 1..r])',
  '    Összefésül(A[ℓ..m], A[m + 1..r])   ▷ segédtömbbe, majd vissza'
];
var OFR_CODE = ALG3.concat([
  'eljárás Összefésül(A[ℓ..m], A[m + 1..r])',
  '  i ← ℓ; j ← m + 1; t ← ℓ    ▷ S: segédtömb',
  '  amíg i ≤ m és j ≤ r :',
  '    ha A[i] ≤ A[j] akkor      ▷ egyenlőnél balról',
  '      S[t] ← A[i]; i ← i + 1',
  '    különben S[t] ← A[j]; j ← j + 1',
  '    t ← t + 1',
  '  maradék (A[i..m] vagy A[j..r]) → S[t..r]',
  '  A[ℓ..r] ← S[ℓ..r]           ▷ vissza'
]);
var ALG4 = [
  'eljárás GyorsRend(A, ℓ, r)',
  '  ha ℓ < r akkor',
  '    q ← Feloszt(A, ℓ, r)',
  '    GyorsRend(A, ℓ, q − 1);  GyorsRend(A, q + 1, r)',
  'függvény Feloszt(A, ℓ, r)',
  '  p ← A[r]; b ← ℓ   ▷ A[ℓ..b − 1]: a p-nél nem nagyobb elemek',
  '  ciklus j ← ℓ to r − 1 :',
  '    ha A[j] ≤ p akkor',
  '      csere(A[b], A[j]); b ← b + 1',
  '  csere(A[b], A[r]); vissza b'
];

export const osszefesuleses = {
  title: 'Összefésüléses rendezés',
  intro: '<p>Fent a rekurziós fa: minden csúcs egy ÖFRend-hívás (kék: aktuális, világoskék: félbehagyott, halványzöld: befejezett, már rendezve). Lent az A tömb és az S segédtömb: összefésüléskor az elemek átúsznak S-be, majd egyben vissza A-ba.</p>',
  code: OFR_CODE,
  scenarios: [
    { name: 'Nyolc elem: 5, 2, 4, 7, 1, 3, 2, 6', params: { A: [5, 2, 4, 7, 1, 3, 2, 6] } },
    { name: 'Fordított sorrend', params: { A: [8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: 'Már rendezett', params: { A: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'Páratlan hossz (7 elem)', params: { A: [6, 3, 9, 1, 7, 2, 5] } },
    { name: 'Ismétlődő elemek (stabilitás)', params: { A: [3, 1, 3, 2, 1, 3] } }
  ],
  inputs: [{ key: 'A', label: 'Tömb (legfeljebb 16 egész szám)', type: 'array' }],
  validate: function (p) { checkInts(p.A, 'A tömb', 1, 16); },
  legend: [{ s: 'cmp', label: 'összehasonlított elemek' }, { s: 'swap', label: 'most mozgatott elem' }, { s: 'done', label: 'rendezett szakasz / befejezett hívás' }, { s: 'active', label: 'aktuális hívás; S következő helye' }, { s: 'visit', label: 'félbehagyott hívás (a veremben)' }, { s: 'dim', label: 'még nem hívott' }],
  notes: '<p><b>Összehasonlítások:</b> egy k és ℓ elemű fél összefésülése legfeljebb k + ℓ − 1; egy szinten összesen legfeljebb n, a szintek száma ⌈log₂ n⌉, így legfeljebb n⌈log₂ n⌉. 2-hatvány n-re a legrosszabb eset pontosan n log₂ n − n + 1 (n = 8: 17), a legjobb (pl. rendezett vagy fordított bemenet) (n/2)·log₂ n (n = 8: 12).</p>' +
    '<p><b>Mozgatások:</b> minden összefésülésnél minden elem egyszer kerül S-be és egyszer vissza: szintenként 2n, összesen kb. 2n⌈log₂ n⌉. Az S segédtömb Θ(n) méretű, ezért nem helyben rendez.</p>',
  run: function (p, R) {
    var init = mkElems(p.A), n = init.length;
    var Arow = [null].concat(init), Srow = [null];
    for (var z = 1; z <= n; z++) Srow.push(null);
    var P = pitchFor(init.map(function (e) { return e.lab; }));
    var calls = {}, status = {}, out = {}, runDone = {}, lvOut = {};
    var build = function (l, r, d) {
      var id = 'c' + l + '_' + r, c = { id: id, l: l, r: r, d: d, ch: [] };
      calls[id] = c;
      if (l < r) { c.m = Math.floor((l + r) / 2); c.ch = [build(l, c.m, d + 1), build(c.m + 1, r, d + 1)]; }
      return id;
    };
    var rootId = build(1, n, 0);
    var cmp = 0, mov = 0;
    var tree = function () {
      var nodes = {};
      Object.keys(calls).forEach(function (id) {
        var c = calls[id], s = status[id] || 'dim';
        var keys = out[id] || init.slice(c.l - 1, c.r).map(function (e) { return e.lab; });
        nodes[id] = { keys: keys, ch: c.ch, s: s, es: s === 'active' ? 'active' : (s === 'dim' ? 'dim' : undefined) };
      });
      return { type: 'tree', kind: 'multi', id: 'T', title: 'Rekurziós fa (a csúcsban a hívás résztömbje; befejezés után rendezve)', root: rootId, nodes: nodes, dy: 54, hgap: 10, scale: 0.8 };
    };
    var scene = function (o) {
      var cells = [], st = o.st || {};
      for (var x = 1; x <= n; x++) {
        var e = Arow[x];
        if (e) cells.push({ id: e.k, v: e.lab, row: 'A', pos: x, s: st[e.k] || (o.fin ? 'ok' : (runDone[x] ? 'done' : null)) });
        var f = Srow[x];
        if (f) cells.push({ id: f.k, v: f.lab, row: 'S', pos: x, s: st[f.k] || null });
      }
      var ptrs = [], ranges = [], slots = {};
      if (o.cur) ranges.push({ id: 'cur', row: 'A', from: o.cur[0], to: o.cur[1], label: 'A[' + ix(o.cur[0]) + '..' + ix(o.cur[1]) + ']', s: 'active' });
      if (o.halves) {
        ranges.push({ id: 'bal', row: 'A', from: o.halves[0], to: o.halves[1], label: 'bal fél', s: 'ok', lvl: 1 });
        ranges.push({ id: 'jobb', row: 'A', from: o.halves[1] + 1, to: o.halves[2], label: 'jobb fél', s: 'ok', lvl: 1 });
      }
      if (o.ij) { ptrs.push({ id: 'i', label: 'i', row: 'A', pos: o.ij[0] }); ptrs.push({ id: 'j', label: 'j', row: 'A', pos: o.ij[1] }); }
      if (o.t && o.t <= o.cur[1]) slots['S' + o.t] = 'active';
      return [tree(), rowsPanel({
        id: 'AS', title: 'Az A tömb és az S segédtömb', P: P, br: true,
        rows: [{ id: 'A', label: 'A', y: 0, n: n }, { id: 'S', label: 'S', y: 140, n: n }],
        cells: cells, ptrs: ptrs, ranges: ranges, slots: slots
      })];
    };
    var F = function (o, line, msg) {
      R.frame({
        scene: scene(o), line: line, msg: msg,
        vars: { 'ℓ': ix(o.l), m: ix(o.m), r: ix(o.r), i: ix(o.i), j: ix(o.j), t: ix(o.t), 'mélység': dash(o.d) },
        stats: { 'összehasonlítás': cmp, 'mozgatás': mov }
      });
    };
    var seg = function (l, r) { var s = []; for (var x = l; x <= r; x++) s.push(Arow[x]); return labs(s); };
    var rec = function (l, r, d, which) {
      var id = 'c' + l + '_' + r, c = calls[id];
      status[id] = 'active';
      var pre = which === 'bal' ? 'Bal oldali rekurzív hívás (4. sor): ' : which === 'jobb' ? 'Jobb oldali rekurzív hívás (4. sor): ' : '';
      if (l === r) {
        runDone[l] = true;
        F({ cur: [l, r], l: l, r: r, d: d }, 2, pre + 'ÖFRend(A[' + ix(l) + '..' + ix(r) + ']): ℓ = r, egyelemű résztömb. A „ha ℓ < r” feltétel hamis, nincs teendő: egy elem mindig rendezett.');
        status[id] = 'done'; out[id] = [Arow[l].lab];
        return;
      }
      var m = c.m;
      F({ cur: [l, r], l: l, r: r, m: m, d: d }, [2, 3], pre + 'ÖFRend(A[' + ix(l) + '..' + ix(r) + ']): ℓ = ' + ix(l) + ' < r = ' + ix(r) + ', tehát van mit rendezni. Felezünk: m = ⌊(' + ix(l) + ' + ' + ix(r) + ')/2⌋ = ' + ix(m) + '. Előbb A[' + ix(l) + '..' + ix(m) + ']-et, aztán A[' + m + '..' + ix(r) + ']-et rendezzük rekurzívan.');
      status[id] = 'visit';
      rec(l, m, d + 1, 'bal');
      rec(m + 1, r, d + 1, 'jobb');
      status[id] = 'active';
      var i = l, j = m + 1, t = l;
      var V = function (st) { return { cur: [l, r], halves: [l, m, r], ij: [i, j], t: t, l: l, r: r, m: m, i: i, j: j, d: d, st: st }; };
      F(V(), [5, 6, 7], 'Mindkét fél rendezett: A[' + ix(l) + '..' + ix(m) + '] = ' + seg(l, m) + ' és A[' + m + '..' + ix(r) + '] = ' + seg(m + 1, r) + '. Összefésüljük őket (5. sor) az S segédtömbbe: i ← ' + ix(l) + ', j ← ' + m + ', t ← ' + ix(l) + '.');
      while (i <= m && j <= r) {
        var a = Arow[i], b = Arow[j];
        cmp++;
        var takeL = a.v <= b.v;
        F(V(st2(a.k, 'cmp', b.k, 'cmp')), [8, 9], 'i ≤ m és j ≤ r: összehasonlítjuk A[' + ix(i) + '] = ' + chip(a.lab, 'cmp') + ' és A[' + ix(j) + '] = ' + chip(b.lab, 'cmp') + ' elemet. ' +
          (a.v < b.v ? a.lab + ' < ' + b.lab + ', a bal félből írunk.' : a.v === b.v ? 'Egyenlők: a bal félből írunk (≤), így marad meg az eredeti sorrend: ezért stabil.' : a.lab + ' > ' + b.lab + ', a jobb félből írunk.'));
        var e = takeL ? a : b, from = takeL ? i : j, oldT = t;
        Arow[from] = null; Srow[t] = e; mov++; t++;
        if (takeL) i++; else j++;
        F(V(st2(e.k, 'swap')), takeL ? [10, 12] : [11, 12], 'S[' + ix(oldT) + '] ← A[' + ix(from) + '] = ' + chip(e.lab, 'swap') + ', majd ' + (takeL ? 'i ← i + 1 = ' + ix(i) : 'j ← j + 1 = ' + ix(j)) + ', t ← t + 1 = ' + ix(t) + '.');
      }
      var leftOut = i > m, remFrom = leftOut ? j : i, remTo = leftOut ? r : m;
      if (remTo >= remFrom) {
        F(V(), 8, (leftOut ? 'A bal fél elfogyott (i = ' + ix(i) + ' > m = ' + ix(m) + ')' : 'A jobb fél elfogyott (j = ' + ix(j) + ' > r = ' + ix(r) + ')') + ': kilépünk a ciklusból. A ' + (leftOut ? 'jobb' : 'bal') + ' fél maradéka (' + (remTo - remFrom + 1) + ' elem) összehasonlítás nélkül, sorban S végére kerül (13. sor).');
        for (var x = remFrom; x <= remTo; x++) {
          var e2 = Arow[x], t0 = t;
          Arow[x] = null; Srow[t] = e2; mov++; t++;
          if (leftOut) j++; else i++;
          F(V(st2(e2.k, 'swap')), 13, 'Maradék: S[' + ix(t0) + '] ← A[' + ix(x) + '] = ' + chip(e2.lab, 'swap') + ' (összehasonlítás nélkül).');
        }
      }
      var sorted = [];
      for (x = l; x <= r; x++) { Arow[x] = Srow[x]; Srow[x] = null; runDone[x] = true; sorted.push(Arow[x]); }
      mov += r - l + 1;
      status[id] = 'done'; out[id] = sorted.map(function (q) { return q.lab; });
      (lvOut[d] = lvOut[d] || []).push(labs(sorted));
      var stOk = {}; sorted.forEach(function (q) { stOk[q.k] = 'ok'; });
      F({ cur: [l, r], l: l, r: r, m: m, d: d, st: stOk }, 14, 'Visszamásoljuk: A[' + ix(l) + '..' + ix(r) + '] ← S[' + ix(l) + '..' + ix(r) + '] (' + (r - l + 1) + ' mozgatás). Ez a hívás kész: A[' + ix(l) + '..' + ix(r) + '] = ' + labs(sorted) + ' rendezett.');
    };
    F({}, 1, 'Bemenet: ' + labs(init) + ' (n = ' + n + '). Hívjuk: ÖFRend(A[0..' + ix(n) + ']).' + (hasDup(init) ? ' Az egyenlő értékeket felső index (ᵃ, ᵇ, …) különbözteti meg, az eredeti sorrendjük szerint.' : ''));
    rec(1, n, 0, null);
    var final = Arow.slice(1);
    var lv = Object.keys(lvOut).map(Number).sort(function (x, y) { return y - x; });
    var levels = lv.length ? ' Az összefésülések eredménye mélységenként (alulról): ' + lv.map(function (d) { return lvOut[d].join(' '); }).join(' → ') + '.' : '';
    var up = n * ceilLog2(n), lb = lowerBound(n);
    var rmk = n === 1 ? ' Egyetlen elem: nincs mit rendezni.' :
      ' Összehasonlítás: <b>' + cmp + '</b> ≤ n⌈log₂ n⌉ = ' + up + '; bármely összehasonlító rendezésnek legrosszabb esetben legalább ⌈log₂ n!⌉ = ' + lb + ' kell. Mozgatás: ' + mov + ' (minden összefésülésnél minden elem egyszer S-be, egyszer vissza).';
    if (hasDup(init)) rmk += isStable(final) ? ' Az egyenlő elemek (ᵃ, ᵇ, …) eredeti sorrendje megmaradt: a rendezés <b>stabil</b>.' : ' (Az egyenlő elemek sorrendje megváltozott?!)';
    F({ fin: true }, null, '<span class="ok">Kész, a tömb rendezett:</span> ' + labs(final) + '.' + rmk + levels);
  }
};

export const gyors = {
  title: 'Gyorsrendezés (Lomuto-féle felosztással)',
  intro: '<p>A teljes gyorsrendezés. Alul a rekurziós verem: a függőben lévő GyorsRend(ℓ, r) hívások, jobbra a legújabb. Halványzöld: végleges helyén lévő elem; a „≤ p” / „> p” színezés az éppen futó Feloszt állapota.</p>',
  code: ALG4,
  scenarios: [
    { name: 'Általános példa: 5, 2, 4, 7, 1, 3, 2, 6', params: { A: [5, 2, 4, 7, 1, 3, 2, 6] } },
    { name: 'Már rendezett (legrosszabb eset)', params: { A: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'Fordított sorrend', params: { A: [8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: 'Minden elem egyenlő', params: { A: [4, 4, 4, 4, 4, 4, 4] } },
    { name: 'Sok ismétlődés', params: { A: [3, 1, 3, 2, 3, 1, 2, 3, 1] } },
    { name: 'Legjobb eset (mindig a medián)', params: { A: [1, 3, 2, 6, 5, 7, 4] } }
  ],
  inputs: [{ key: 'A', label: 'Tömb (legfeljebb 14 egész szám)', type: 'array' }],
  validate: function (p) { checkInts(p.A, 'A tömb', 1, 14); },
  legend: [{ s: 'pivot', label: 'pivot' }, { s: 'cmp', label: 'vizsgált A[j]' }, { s: 'visit', label: '„≤ p” rész' }, { s: 'new', label: '„> p” rész' }, { s: 'swap', label: 'csere' }, { s: 'done', label: 'végleges helyén' }, { s: 'active', label: 'aktuális hívás (verem teteje)' }],
  notes: '<p><b>Összehasonlítások:</b> minden Feloszt(A, ℓ, r) hívás r − ℓ összehasonlítást végez. Legrosszabb eset (ennél a változatnál: rendezett, fordított vagy csupa egyenlő bemenet): (n−1) + (n−2) + … + 1 = n(n−1)/2, a rekurzió mélysége n − 1. Legjobb eset (mindig a medián a pivot): kb. n log₂ n. Véletlen sorrendű bemenetre a várható érték 2(n+1)H<sub>n</sub> − 4n ≈ 2n ln n.</p>' +
    '<p><b>Verem:</b> a legmélyebb ponton a mérete mélység + 1. A „csere” számláló csak a valódi (b ≠ j) cseréket számolja.</p>' +
    '<p><b>Nem stabil:</b> ismétlődő elemeknél figyeld a felső indexeket (ᵃ, ᵇ, …): a végén a sorrendjük felcserélődhet.</p>',
  run: function (p, R) {
    var a = mkElems(p.A), n = a.length, fin = {}, stack = [], cnt = { cmp: 0, sw: 0 }, maxD = 0, callId = 0, cur = null;
    var scene = function (o) {
      var items = a.map(function (e, x) {
        var idx = x + 1, s = fin[idx] ? 'done' : null;
        if (o.reg) { var rs = o.reg(idx); if (rs) s = rs; }
        if (o.st && o.st[idx]) s = o.st[idx];
        if (o.allOk) s = 'ok';
        return { v: e.lab, k: e.k, s: s };
      });
      var ranges = [];
      if (cur && cur.l <= cur.r) ranges.push({ from: cur.l, to: cur.r, label: 'A[' + ix(cur.l) + '..' + ix(cur.r) + ']', row: 0, k: 'cur' });
      (o.regions || []).forEach(function (g, x) { ranges.push({ from: g.from, to: g.to, label: g.label, s: g.s, row: 1, k: 'g' + x }); });
      var items2 = stack.map(function (c, x) { return { v: '(' + ix(c.l) + ',' + ix(c.r) + ')', k: c.id, s: x === stack.length - 1 ? 'active' : 'visit' }; });
      return [
        { type: 'array', id: 'A', title: 'A', indexFrom: 0, items: items, ptrs: o.ptrs || [], ranges: ranges },
        { type: 'list', id: 'V', title: 'Rekurziós verem: GyorsRend(ℓ, r) hívások', br: true, style: 'stack', dir: 'h', items: items2, empty: '(üres)', fontSize: 15 }
      ];
    };
    var frame = function (o, line, msg) {
      R.frame({
        scene: scene(o), line: line, msg: msg,
        vars: { 'ℓ': cur ? ix(cur.l) : '–', r: cur ? ix(cur.r) : '–', p: dash(o.p), b: dash(o.b), j: dash(o.j), q: dash(o.q), 'mélység': cur ? cur.d : '–' },
        stats: { 'összehasonlítás': cnt.cmp, 'csere': cnt.sw, 'max. mélység': maxD }
      });
    };
    var quick = function (l, r, d, side) {
      var c = { l: l, r: r, d: d, id: 'c' + (callId++) };
      stack.push(c); cur = c; if (d > maxD) maxD = d;
      var who = d === 0 ? 'Kezdőhívás' : side === 'bal' ? 'Bal oldali rekurzív hívás (4. sor)' : 'Jobb oldali rekurzív hívás (4. sor)';
      if (l >= r) {
        if (l === r) fin[l] = true;
        frame({ st: l === r ? st2(l, 'done') : null }, [1, 2], who + ': GyorsRend(A, ' + ix(l) + ', ' + ix(r) + '), mélység ' + d + '. ℓ ≥ r: ' + (l === r ? 'egyetlen elem, már a végleges helyén van.' : 'üres résztömb.') + ' Nincs teendő, visszatérünk.');
        stack.pop(); cur = stack[stack.length - 1] || null;
        return;
      }
      frame({}, [1, 2], who + ': GyorsRend(A, ' + ix(l) + ', ' + ix(r) + '), mélység ' + d + '. ℓ = ' + ix(l) + ' < r = ' + ix(r) + ', tehát felosztjuk (3. sor): q ← Feloszt(A, ' + ix(l) + ', ' + ix(r) + ').');
      var q = lomuto(a, l, r, cnt, frame);
      fin[q] = true;
      var g = [];
      if (q - 1 >= l) g.push({ from: l, to: q - 1, label: 'bal rész' });
      if (r >= q + 1) g.push({ from: q + 1, to: r, label: 'jobb rész' });
      frame({ regions: g, q: ix(q), p: a[q - 1].lab }, 4, 'q = ' + ix(q) + ': a pivot (' + chip(a[q - 1].lab, 'done') + ') a végleges helyén van. Rekurzívan rendezzük előbb a bal részt (A[' + ix(l) + '..' + (q - 2) + '], ' + (q - l) + ' elem), aztán a jobb részt (A[' + q + '..' + ix(r) + '], ' + (r - q) + ' elem).' +
        ((q === l || q === r) ? ' <b>Az egyik rész üres:</b> rossz felosztás.' : ''));
      quick(l, q - 1, d + 1, 'bal');
      cur = c;
      quick(q + 1, r, d + 1, 'jobb');
      stack.pop(); cur = stack[stack.length - 1] || null;
    };
    frame({}, null, 'Bemenet: ' + labs(a) + ' (n = ' + n + '). Hívjuk: GyorsRend(A, 0, ' + ix(n) + ').' + (hasDup(a) ? ' Az egyenlő értékeket felső index (ᵃ, ᵇ, …) különbözteti meg, az eredeti sorrendjük szerint.' : ''));
    quick(1, n, 0, null);
    var worst = n * (n - 1) / 2;
    var rmk = '';
    if (n > 1 && cnt.cmp === worst) rmk += ' Ez a <b>legrosszabb eset</b>: minden felosztásnál az egyik rész üres volt, a rekurzió mélysége n − 1 = ' + (n - 1) + '.';
    else if (n > 2 && maxD === floorLog2(n)) rmk += ' A mélység a lehető legkisebb (⌊log₂ n⌋ = ' + floorLog2(n) + '): minden felosztás kiegyensúlyozott volt.';
    if (hasDup(a)) rmk += isStable(a) ? ' Az egyenlő elemek sorrendje most megmaradt, de ez nem garantált: a gyorsrendezés nem stabil.' : ' Figyeld meg a felső indexeket: az egyenlő elemek sorrendje felcserélődött, a gyorsrendezés <b>nem stabil</b>.';
    frame({ allOk: true }, null, '<span class="ok">Rendezve:</span> ' + labs(a) + '. ' + cnt.cmp + ' összehasonlítás, ' + cnt.sw + ' csere, a rekurzió legnagyobb mélysége ' + maxD + '. Összevetés: a legrosszabb eset n(n−1)/2 = ' + worst + '; véletlen sorrendű bemenetre a várható érték 2(n+1)H<sub>n</sub> − 4n ≈ ' + dec(avgQS(n), 1) + '.' + rmk);
  }
};
