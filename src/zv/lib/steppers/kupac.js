import { util as U } from './engine.js';

var NOTES_HEAP = [2, 5, 3, 9, 7, 8, 4, 12, 10];
var LBL = 'abcdefghijklmnopqrstuvwxyz';
var TREE = { r: 18, dx: 44, dy: 52 };

/* névelő szám elé: „az 5”, „a 6”, „az 1.”, „a 10.” */
function az(v) {
  var n = Number(v);
  if (!isFinite(n) || n < 0 || Math.floor(n) !== n) return 'a';
  while (n >= 1000) { if (n < 2000) return 'az'; n = Math.floor(n / 1000); }
  if (n >= 100) return Math.floor(n / 100) === 5 ? 'az' : 'a';
  if (n >= 10) return Math.floor(n / 10) === 5 ? 'az' : 'a';
  return (n === 1 || n === 5) ? 'az' : 'a';
}

function Az(v) { return az(v) === 'az' ? 'Az' : 'A'; }

/* ⌊log₂ n⌋ (n ≥ 1) */
function flog(n) { var h = 0; while ((2 << h) <= n) h++; return h; }

/* elemek állandó azonosítóval; labelDups: az egyenlő kulcsok a, b, c… betűjelet kapnak */
function mkEls(vals, labelDups) {
  var tot = {}, cnt = {};
  vals.forEach(function (v) { tot[v] = (tot[v] || 0) + 1; });
  return vals.map(function (v, i) {
    var e = { v: v, id: 'e' + i };
    if (labelDups && tot[v] > 1) { cnt[v] = cnt[v] || 0; e.lab = LBL[cnt[v]++]; }
    return e;
  });
}

function SLOT() { return { v: null, id: 'slot', slot: true }; }

/* színes címke egy elemhez (betűjellel) */
function ec(e, s) {
  return '<span class="chip' + (s ? ' s-' + s : '') + '">' + U.esc(e.v) + (e.lab ? '<sub>' + e.lab + '</sub>' : '') + '</span>';
}

/* elem a változók paneljéhez */
function et(e) { return (e && !e.slot) ? String(e.v) + (e.lab ? ' (' + e.lab + ')' : '') : '–'; }

/* tömb kiírása az üzenetben */
function arrStr(A, n) {
  if (n === undefined) n = A.length;
  return '[' + A.slice(0, n).map(function (e) { return U.esc(e.v) + (e.lab ? '<sub>' + e.lab + '</sub>' : ''); }).join(', ') + ']';
}

function swapA(A, i, j) { var t = A[i - 1]; A[i - 1] = A[j - 1]; A[j - 1] = t; }

/* obj(p1, s1, p2, s2, …) → {p1: s1, …}; a hamis kulcsokat kihagyja */
function obj() {
  var o = {};
  for (var i = 0; i + 1 < arguments.length; i += 2) { var k = arguments[i]; if (k) o[k] = arguments[i + 1]; }
  return o;
}

/* mk(p1, címke1, …) → mutatók (fa: jelölő, tömb: nyíl) */
function mk() {
  var a = [];
  for (var i = 0; i + 1 < arguments.length; i += 2) if (arguments[i]) a.push({ p: arguments[i], label: arguments[i + 1] });
  return a;
}

function pick(maps, p) {
  for (var i = 0; i < maps.length; i++) { var m = maps[i]; if (m && m[p] !== undefined && m[p] !== null) return m[p]; }
  return null;
}

/* ---- a jelenet: fa (fent) + tömb (alatta), azonos színekkel ----
   o.A: elemek (1-től indexelt pozíciók), o.tn: hány pozíció látszik a fában,
   o.ts / o.as: pozíció → állapot a fában / a tömbben, o.es: pozíció → a szülőből
   odavezető él állapota, o.marks: [{p, label}], o.float: lebegő elem, o.ranges */
function heapScene(o) {
  var A = o.A, from = o.from === undefined ? 1 : o.from, N = A.length, tn = (o.tn === undefined || o.tn === null) ? N : o.tn;
  var ts = o.ts || {}, as = o.as || {}, es = o.es || {};
  var nodes = {};
  for (var p = 1; p <= tn; p++) {
    var e = A[p - 1], nd = { label: e.slot ? '' : e.v, tag: String(p - 1 + from) };
    nd.l = (2 * p <= tn) ? A[2 * p - 1].id : null;
    nd.r = (2 * p + 1 <= tn) ? A[2 * p].id : null;
    var s = e.slot ? 'empty' : ts[p];
    if (s) nd.s = s;
    var x = e.slot ? 'dim' : es[p];
    if (x && p > 1) nd.es = x;
    if (e.lab) nd.sub = e.lab;
    nodes[e.id] = nd;
  }
  // az egy helyre mutató jelölők egy címkébe kerülnek (pl. „k, i”); m.ao: csak a tömbben
  // (a fában a jelölő a bejövő élre esne, és a színkiemelés úgyis mutatja)
  var marks = [], ptrs = [], byPos = {}, order = [];
  (o.marks || []).forEach(function (m) {
    if (!(m.p >= 1 && m.p <= N)) return;
    if (!byPos[m.p]) { byPos[m.p] = { a: [], t: [] }; order.push(m.p); }
    if (byPos[m.p].a.indexOf(m.label) < 0) byPos[m.p].a.push(m.label);
    if (!m.ao && byPos[m.p].t.indexOf(m.label) < 0) byPos[m.p].t.push(m.label);
  });
  order.forEach(function (q) {
    var la = byPos[q].a.join(', '), lt = byPos[q].t.join(', ');
    if (q <= tn && lt) marks.push({ node: A[q - 1].id, label: lt, k: lt });
    ptrs.push({ i: q, label: la });
  });
  var fl = [];
  if (o.float) {
    var f = o.float, fo = { id: f.e.id, label: f.e.v, s: f.s || 'new' };
    if (f.at && f.at <= tn) { fo.at = A[f.at - 1].id; fo.dx = f.dx; fo.dy = f.dy; } else { fo.x = f.x || -60; fo.y = f.y || 0; }
    fl.push(fo);
    if (f.mark) marks.push({ node: f.e.id, label: f.mark, k: f.mark });
  }
  var tree = { type: 'tree', id: 'T', title: o.tt || '', root: tn ? A[0].id : null, nodes: nodes,
    marks: marks, float: fl, r: TREE.r, dx: TREE.dx, dy: TREE.dy, empty: '(üres kupac)' };
  var items = A.map(function (e, i) {
    if (e.slot) return { v: null, k: 'slot' };
    var it = { v: e.v, k: e.id }, s2 = as[i + 1];
    if (s2) it.s = s2;
    if (e.lab) it.sub = e.lab;
    return it;
  });
  var arr = { type: 'array', id: 'A', title: o.at || '', indexFrom: from, items: items, ptrs: ptrs, ranges: o.ranges || [], br: true, empty: '(üres tömb)' };
  return [tree, arr].concat(o.extra || []);
}

/* ---- futtató: egy kocka = alapállapot (cfg.base) + a kocka saját kiemelései ---- */
function runner(R, A, cfg) {
  var H = { A: A, cmp: 0, swp: 0, k: null, j: null };
  H.f = function (o) {
    var b = cfg.base ? cfg.base(H) : {};
    var N = H.A.length, ts = {}, as = {}, es = {};
    for (var p = 1; p <= N; p++) {
      var t = pick([o.ts, o.st, b.ts, b.st], p); if (t) ts[p] = t;
      var a = pick([o.as, o.st, b.as, b.st], p); if (a) as[p] = a;
      var e = pick([o.es, b.es], p); if (e) es[p] = e;
    }
    R.frame({
      scene: heapScene({ A: H.A, from: cfg.from, tn: o.tn !== undefined ? o.tn : b.tn, ts: ts, as: as, es: es,
        marks: (o.marks || []).concat(b.marks || []), float: o.float || b.float, ranges: o.ranges || b.ranges || [],
        tt: cfg.tt, at: cfg.at }),
      line: o.line === undefined ? null : o.line,
      msg: o.msg,
      vars: cfg.vars ? cfg.vars(H) : null,
      stats: cfg.stats ? cfg.stats(H) : { 'összehasonlítás': H.cmp, 'csere': H.swp }
    });
  };
  return H;
}

/* ---- felfelé szivárogtatás (minimum-kupac) ----
   L: {loop, cmp, swap} kódsorok; mv: a mozgó elem színe */
function siftUp(H, k, L, mv) {
  var A = H.A;
  H.k = k;
  while (true) {
    var x = A[k - 1];
    if (k <= 1) {
      H.f({ line: L.loop, st: obj(1, 'ok'), marks: mk(1, 'k'),
        msg: 'k = 1: ' + az(x.v) + ' ' + ec(x, 'ok') + ' a gyökérben van, nincs szülője, ezért a ciklus véget ér.' });
      return 1;
    }
    var p = k >> 1, y = A[p - 1];
    H.cmp++;
    if (y.v <= x.v) {
      H.f({ line: [L.loop, L.cmp], st: obj(k, 'ok', p, 'cmp'), es: obj(k, 'cmp'), marks: mk(k, 'k').concat([{ p: p, label: '⌊k/2⌋', ao: true }]),
        msg: 'k = ' + k + ' > 1. <b>Összehasonlítás a szülővel:</b> A[⌊' + k + '/2⌋] = A[' + p + '] = ' + ec(y, 'cmp') + ' ≤ A[' + k + '] = ' + ec(x, 'ok') +
          (y.v === x.v ? ' (egyenlők, és egyenlő kulcsnál nem cserélünk)' : '') +
          '. A szülő nem nagyobb, így a kupactulajdonság mindenhol teljesül → vissza.' });
      return k;
    }
    H.f({ line: [L.loop, L.cmp], st: obj(k, mv, p, 'cmp'), es: obj(k, 'cmp'), marks: mk(k, 'k').concat([{ p: p, label: '⌊k/2⌋', ao: true }]),
      msg: 'k = ' + k + ' > 1. <b>Összehasonlítás a szülővel:</b> A[⌊' + k + '/2⌋] = A[' + p + '] = ' + ec(y, 'cmp') + ' > A[' + k + '] = ' + ec(x, mv) +
        ', tehát itt sérül a kupactulajdonság: csere kell.' });
    swapA(A, k, p); H.swp++;
    H.k = p;
    H.f({ line: L.swap, st: obj(k, 'swap', p, 'swap'), es: obj(k, 'swap'), marks: mk(p, 'k'),
      msg: 'csere(A[' + k + '], A[' + p + ']): ' + az(x.v) + ' ' + ec(x, 'swap') + ' feljebb lép ' + az(p) + ' ' + p + '. helyre, ' +
        az(y.v) + ' ' + ec(y, 'swap') + ' lekerül ' + az(k) + ' ' + k + '. helyre. k ← ⌊' + k + '/2⌋ = ' + p + '.' });
    k = p;
  }
}

/* ---- lefelé szivárogtatás (o.max: maximum-kupacban) ----
   L: {loop, j, c1, inc, c2, sw, ret}; szintenként legfeljebb 2 összehasonlítás
   A maximum-kupac (rendezés) 0-tól, a minimum-kupac a BME-anyag szerint 1-től ír ki indexet. */
function siftDown(H, k, n, L, o) {
  var A = H.A, max = !!(o && o.max), mv = (o && o.mv) || 'active';
  var bt = max ? function (a, b) { return a > b; } : function (a, b) { return a < b; };
  var REL = max ? '&gt;' : '&lt;', NREL = max ? '≤' : '≥', W = max ? 'nagyobb' : 'kisebb', WK = max ? 'nagyobbik' : 'kisebbik';
  var ix = function (p) { return max ? p - 1 : p; }, CH = max ? '2k + 1' : '2k';
  var noChild = max ? ', nem kisebb n = ' + n + '-nél, ' : ' > n = ' + n + ', ', hasChild = max ? ' < n = ' : ' ≤ n = ';
  H.k = k; H.j = null;
  while (true) {
    var x = A[k - 1];
    if (2 * k > n) {
      H.j = null;
      H.f({ line: L.loop, st: obj(k, 'ok'), marks: mk(k, 'k'),
        msg: 'k = ' + ix(k) + ': ' + CH + ' = ' + ix(2 * k) + noChild + az(x.v) + ' ' + ec(x, 'ok') +
          (n <= 1 ? ' egyedül van a kupacban' : ' levélbe ért (nincs gyereke)') + ', a lefelé szivárogtatás véget ér.' });
      return k;
    }
    var j = 2 * k;
    var head = 'k = ' + ix(k) + ': ' + CH + ' = ' + ix(j) + hasChild + n + ', van gyereke; j ← ' + ix(j) + '. ';
    if (j < n) {
      H.cmp++;
      var l = A[j - 1], r = A[j], right = bt(r.v, l.v);
      H.j = right ? j + 1 : j;
      H.f({ line: right ? [L.loop, L.j, L.c1, L.inc] : [L.loop, L.j, L.c1], st: obj(k, mv, j, 'cmp', j + 1, 'cmp'),
        es: obj(j, 'cmp', j + 1, 'cmp'), marks: mk(k, 'k').concat([{ p: H.j, label: 'j', ao: true }]),
        msg: head + '<b>1. összehasonlítás</b> (a két gyerek egymással): A[' + ix(j + 1) + '] = ' + ec(r, 'cmp') + ' ' + (right ? REL : NREL) + ' A[' + ix(j) + '] = ' + ec(l, 'cmp') + ', ezért ' +
          (right ? 'a jobb gyerek a ' + WK + ': j ← ' + ix(j + 1) + '.' :
            (r.v === l.v ? 'egyenlők, maradunk a bal gyereknél: j = ' + ix(j) + '.' : 'a bal gyerek a ' + WK + ': j = ' + ix(j) + '.')) });
      if (right) j++;
    } else {
      H.j = j;
      H.f({ line: [L.loop, L.j, L.c1], st: obj(k, mv, j, 'cmp'), es: obj(j, 'cmp'), marks: mk(k, 'k').concat([{ p: j, label: 'j', ao: true }]),
        msg: head + (max ? 'j + 1 = n' : 'j = n') + ', vagyis ' + az(ix(k)) + ' ' + ix(k) + '. csúcsnak <b>csak bal gyereke</b> van: nincs testvér, akivel össze kellene hasonlítani (ezen a szinten csak 1 összehasonlítás lesz).' });
    }
    var y = A[j - 1];
    H.cmp++;
    if (!bt(y.v, x.v)) {
      H.f({ line: [L.c2, L.ret], st: obj(k, 'ok', j, 'cmp'), es: obj(j, 'cmp'), marks: mk(k, 'k').concat([{ p: j, label: 'j', ao: true }]),
        msg: '<b>2. összehasonlítás</b>: A[j] = A[' + ix(j) + '] = ' + ec(y, 'cmp') + ' ' + NREL + ' A[k] = A[' + ix(k) + '] = ' + ec(x, 'ok') +
          (y.v === x.v ? ' (egyenlők)' : '') + ': a ' + WK + ' gyerek sem ' + W + ', a kupactulajdonság helyreállt → vissza. ' +
          Az(x.v) + ' ' + ec(x, 'ok') + ' ' + az(ix(k)) + ' ' + ix(k) + '. helyen marad.' });
      return k;
    }
    H.f({ line: L.c2, st: obj(k, mv, j, 'cmp'), es: obj(j, 'cmp'), marks: mk(k, 'k').concat([{ p: j, label: 'j', ao: true }]),
      msg: '<b>2. összehasonlítás</b>: A[j] = A[' + ix(j) + '] = ' + ec(y, 'cmp') + ' ' + REL + ' A[k] = A[' + ix(k) + '] = ' + ec(x, mv) +
        ': a ' + WK + ' gyerek ' + W + ', tehát a kupactulajdonság sérül → csere.' });
    swapA(A, k, j); H.swp++;
    H.k = j; H.j = null;
    H.f({ line: L.sw, st: obj(k, 'swap', j, 'swap'), es: obj(j, 'swap'), marks: mk(j, 'k'),
      msg: 'csere(A[' + ix(k) + '], A[' + ix(j) + ']): ' + az(y.v) + ' ' + ec(y, 'swap') + ' feljebb lép, ' + az(x.v) + ' ' + ec(x, 'swap') +
        ' lejjebb kerül ' + az(ix(j)) + ' ' + ix(j) + '. helyre. k ← ' + ix(j) + '.' });
    k = j;
  }
}

function simInsert(vals) {
  var a = vals.slice(), c = 0, s = 0;
  for (var t = 1; t <= a.length; t++) {
    var k = t;
    while (k > 1) {
      var p = k >> 1; c++;
      if (a[p - 1] <= a[k - 1]) break;
      var x = a[p - 1]; a[p - 1] = a[k - 1]; a[k - 1] = x; s++; k = p;
    }
  }
  return { cmp: c, swp: s, a: a };
}

/* ---- bemenetek ---- */
function parseArr(s) { s = String(s === undefined || s === null ? '' : s).trim(); return s ? U.parseNums(s) : []; }

function fmtArr(a) { return (a || []).join(', '); }

function needNums(a, what) {
  if (!Array.isArray(a) || a.some(function (x) { return typeof x !== 'number' || !isFinite(x); }))
    throw new Error((what || 'A tömb') + ' csak számokat tartalmazhat (vesszővel vagy szóközzel elválasztva).');
  a.forEach(function (x) {
    if (Math.floor(x) !== x) throw new Error('A kulcsok egész számok legyenek.');
    if (Math.abs(x) > 999) throw new Error('A kulcsok −999 és 999 közé essenek (az olvashatóság miatt).');
  });
}

function checkHeap(a, max) {
  for (var i = 2; i <= a.length; i++) {
    var p = i >> 1;
    if (max ? a[p - 1] < a[i - 1] : a[p - 1] > a[i - 1])
      throw new Error('Ez nem ' + (max ? 'maximum-' : '') + 'kupac: A[' + p + '] = ' + a[p - 1] + (max ? ' < ' : ' > ') + 'A[' + i + '] = ' + a[i - 1] +
        ' (a szülő ' + (max ? 'kisebb' : 'nagyobb') + ' a gyerekénél). Kupacot adj meg, pl. 2, 5, 3, 9, 7, 8, 4, 12, 10.');
  }
}
var HEAP_INPUT = { key: 'A', label: 'Kupac tömbben, A[1..n] (vesszővel)', type: 'array', parse: parseArr, format: fmtArr };
/* ---- kódsorok ---- */
var CODE_SIFTDOWN = [
  'eljárás LefeléSzivárog(A, k, n)',
  '  amíg 2k ≤ n :    ▷ van gyereke',
  '    j ← 2k         ▷ bal gyerek',
  '    ha j < n és A[j+1] < A[j] akkor',
  '      j ← j + 1    ▷ jobb a kisebb',
  '    ha A[j] < A[k] akkor',
  '      csere(A[k], A[j]); k ← j',
  '    különben vissza'
];
var CODE_INSERT = [
  'eljárás Beszúr(A, n, x)',
  '  n ← n + 1; A[n] ← x  ▷ új levél',
  '  FelfeléSzivárog(A, n)',
  'eljárás FelfeléSzivárog(A, k)',
  '  amíg k > 1 :    ▷ nem a gyökér',
  '    ha A[⌊k/2⌋] ≤ A[k] akkor vissza',
  '    csere(A[k], A[⌊k/2⌋])',
  '    k ← ⌊k/2⌋'
];
var CODE_MINTOR = [
  'függvény MINTÖR(A, n)',
  '  min ← A[1]',
  '  A[1] ← A[n]; n ← n − 1',
  '  LefeléSzivárog(A, 1, n)',
  '  vissza min'
].concat(CODE_SIFTDOWN);
var L_MINTOR = { loop: 7, j: 8, c1: 9, inc: 10, c2: 11, sw: 12, ret: 13 };
var CODE_BUILD = [
  'eljárás KupacotÉpít(A, n)',
  '  ciklus i ← ⌊n/2⌋ lefelé 1-ig :',
  '    LefeléSzivárog(A, i, n)'
].concat(CODE_SIFTDOWN);
var L_BUILD = { loop: 5, j: 6, c1: 7, inc: 8, c2: 9, sw: 10, ret: 11 };
var CODE_HEAPSORT = [
  'eljárás KupacosRendezés(A, n)',
  '  ciklus i ← ⌊n/2⌋ − 1 lefelé 0-ig :',
  '    LefeléSzivárog(A, i, n)',
  '  ciklus m ← n − 1 lefelé 1-ig :',
  '    csere(A[0], A[m])  ▷ max. a helyére',
  '    LefeléSzivárog(A, 0, m)',
  'eljárás LefeléSzivárog(A, k, n)',
  '  amíg 2k + 1 < n :',
  '    j ← 2k + 1',
  '    ha j + 1 < n és A[j+1] > A[j] akkor',
  '      j ← j + 1  ▷ nagyobbik gyerek',
  '    ha A[j] > A[k] akkor',
  '      csere(A[k], A[j]); k ← j',
  '    különben vissza'
];
var L_HS = { loop: 8, j: 9, c1: 10, inc: 11, c2: 12, sw: 13, ret: 14 };

export const beszuras = {
  title: 'Beszúrás – felfelé szivárogtatás',
  intro: '<p>Az új elem az első szabad levélhelyre (A[n+1]) kerül, így az alakfeltétel megmarad. Ezután <b>felfelé szivárogtatjuk</b>: amíg kisebb a szülőjénél, kicseréljük vele. Szintenként 1 összehasonlítás, összesen legfeljebb ⌊log₂ n⌋.</p>',
  code: CODE_INSERT,
  scenarios: [
    { name: 'Nincs csere (x = 11)', params: { A: NOTES_HEAP, x: 11 } },
    { name: 'Egy csere (x = 6)', params: { A: NOTES_HEAP, x: 6 } },
    { name: 'Két csere (x = 4)', params: { A: NOTES_HEAP, x: 4 } },
    { name: 'Gyökérig szivárog: új minimum (x = 1)', params: { A: NOTES_HEAP, x: 1 } },
    { name: 'Egyenlő kulcs a szülővel (x = 5)', params: { A: NOTES_HEAP, x: 5 } },
    { name: 'Új szintet nyit (n = 7, x = 5)', params: { A: [1, 4, 2, 7, 5, 3, 6], x: 5 } },
    { name: 'Üres kupacba (x = 8)', params: { A: [], x: 8 } }
  ],
  inputs: [HEAP_INPUT, { key: 'x', label: 'Beszúrandó kulcs x', type: 'number' }],
  inputHelp: 'A tömb legyen minimum-kupac (minden szülő ≤ a gyerekei), legfeljebb 14 elem; üresen hagyva üres kupacba szúrunk be.',
  validate: function (p) {
    needNums(p.A, 'A kupac');
    if (p.A.length > 14) throw new Error('Legfeljebb 14 elemű kupacot adj meg.');
    checkHeap(p.A);
    needNums([p.x], 'A kulcs');
  },
  legend: [{ s: 'new', label: 'a beszúrt (felfelé szivárgó) elem' }, { s: 'cmp', label: 'a szülő, amellyel összehasonlítjuk' }, { s: 'swap', label: 'csere' }, { s: 'ok', label: 'végleges helye' }, { s: 'empty', label: 'első szabad levélhely (szaggatott)' }],
  notes: '<p>Lépésszám: az új elem ⌊log₂ n⌋ mélyen kezd (n az új elemszám), és minden lépésben egy szinttel feljebb jut, ezért legfeljebb ⌊log₂ n⌋ összehasonlítás és ugyanennyi csere: O(log n).</p>' +
    '<p>Egyenlő kulcsnál megállunk (a feltétel ≤), így nem végzünk fölösleges cseréket.</p>',
  run: function (p, R) {
    var A = mkEls(p.A), n0 = A.length, xe = { v: p.x, id: 'x' };
    var H = runner(R, A, {
      vars: function (H) {
        var k = H.k;
        return { x: p.x, n: H.n, k: k === null ? '–' : k, '⌊k/2⌋': (k && k > 1) ? (k >> 1) : '–',
          'A[k]': k ? et(H.A[k - 1]) : '–', 'A[⌊k/2⌋]': (k && k > 1) ? et(H.A[(k >> 1) - 1]) : '–' };
      }
    });
    H.n = n0;
    A.push(SLOT());
    var pos = n0 + 1;
    H.f({ line: 1, float: { e: xe, at: pos, dx: -TREE.dx, dy: 0, s: 'new' },
      msg: n0 === 0 ?
        'Üres kupacba (n = 0) szúrjuk be az x = ' + ec(xe, 'new') + ' kulcsot. Az első szabad hely maga a gyökér, A[1] (szaggatott).' :
        'Beszúrjuk az x = ' + ec(xe, 'new') + ' kulcsot az n = ' + n0 + ' elemű kupacba. Az alakfeltétel miatt csak az első szabad levélhelyre kerülhet, vagyis az A[' + pos + '] cellába (szaggatott kör és cella).' });
    A[pos - 1] = xe; H.n = pos; H.k = pos;
    H.f({ line: 2, st: obj(pos, 'new'), marks: mk(pos, 'k'),
      msg: 'n ← ' + pos + ', A[' + pos + '] ← ' + ec(xe, 'new') + '. Az alakfeltétel teljesül. ' +
        (pos > 1 ? 'A kupactulajdonság csak az új elem és a szülője (⌊' + pos + '/2⌋ = ' + (pos >> 1) + ') között sérülhet, ezért felfelé szivárogtatjuk: FelfeléSzivárog(A, ' + pos + ').' :
          'Az egyetlen elemnek nincs szülője, a kupactulajdonság nem sérülhet.') });
    var lines = { loop: 5, cmp: 6, swap: [7, 8] };
    var fin = siftUp(H, pos, lines, 'new');
    H.k = fin;
    H.f({ line: null, st: obj(fin, 'ok'), marks: mk(fin, 'x'),
      msg: '<span class="ok">Kész a beszúrás.</span> Az x = ' + ec(xe, 'ok') + ' ' + az(fin) + ' ' + fin + '. helyre került; a kupac: ' + arrStr(A) + ' (n = ' + pos + '). ' +
        H.cmp + ' összehasonlítás, ' + H.swp + ' csere. A felső korlát ⌊log₂ n⌋ = ⌊log₂ ' + pos + '⌋ = ' + flog(pos) + ' összehasonlítás (ennyi a fa magassága).' });
  }
};

export const minimumtorles = {
  title: 'MINTÖR – minimum törlése, lefelé szivárogtatás',
  intro: '<p>A minimum a gyökérben van. Kivesszük, a helyére az <b>utolsó elemet</b> tesszük (így az alakfeltétel megmarad), majd ezt <b>lefelé szivárogtatjuk</b>: összehasonlítjuk a két gyerekével, és ha valamelyik kisebb, kicseréljük a kisebbik gyerekkel. Szintenként 2 összehasonlítás.</p>',
  code: CODE_MINTOR,
  scenarios: [
    { name: 'Levélszintig süllyed', params: { A: NOTES_HEAP } },
    { name: 'Levélig, a leghosszabb úton', params: { A: [1, 2, 5, 3, 4, 6, 7, 8, 9, 10, 11, 20] } },
    { name: 'Belső csúcsnál megáll', params: { A: [1, 2, 3, 4, 5, 6, 7, 8, 9, 6] } },
    { name: 'Rögtön megáll (egyenlő kulcsok)', params: { A: [1, 4, 4, 6, 5, 7, 4] } },
    { name: 'Csak bal gyereke van', params: { A: [1, 2, 6, 5, 3, 7, 8, 9, 10, 4, 20] } },
    { name: 'Egyelemű kupac', params: { A: [7] } }
  ],
  inputs: [HEAP_INPUT],
  inputHelp: 'Minimum-kupac (minden szülő ≤ a gyerekei), 1–15 elem.',
  validate: function (p) {
    needNums(p.A, 'A kupac');
    if (p.A.length < 1) throw new Error('Üres kupacból nem lehet minimumot törölni.');
    if (p.A.length > 15) throw new Error('Legfeljebb 15 elemű kupacot adj meg.');
    checkHeap(p.A);
  },
  legend: [{ s: 'min', label: 'a kivett minimum' }, { s: 'active', label: 'lefelé szivárgó elem' }, { s: 'cmp', label: 'összehasonlított elemek' }, { s: 'swap', label: 'csere' }, { s: 'ok', label: 'végleges helye' }, { s: 'empty', label: 'felszabadult hely (szaggatott)' }],
  notes: '<p>Lépésszám: a lefelé szivárgó elem minden szinten legfeljebb 2 összehasonlítást igényel (a két gyerek egymással, majd a kisebbik a szivárgó elemmel), így összesen legfeljebb 2⌊log₂ n⌋ összehasonlítás: O(log n). Ha egy csúcsnak csak bal gyereke van, ott 1 összehasonlítás elég.</p>' +
    '<p>Az utolsó elem gyökérbe tétele ugyan „rossz” elemet visz fel (az utolsó elem tipikusan nagy), de csak így marad meg az alakfeltétel ingyen.</p>',
  run: function (p, R) {
    var A = mkEls(p.A), n = A.length, minE = A[0];
    var H = runner(R, A, {
      base: function (H) { return H.fl ? { float: H.fl } : {}; },
      vars: function (H) {
        return { min: H.min ? et(H.min) : '–', n: H.n, k: H.k === null ? '–' : H.k, j: H.j === null ? '–' : H.j,
          'A[k]': H.k ? et(H.A[H.k - 1]) : '–', 'A[j]': H.j ? et(H.A[H.j - 1]) : '–' };
      }
    });
    H.n = n; H.min = null;
    H.f({ line: 1, st: obj(1, 'min'),
      msg: 'MINTÖR az n = ' + n + ' elemű kupacon. A kupactulajdonság miatt a minimum a gyökérben, az A[1]-ben van: ' + ec(minE, 'min') + '.' });
    H.min = minE;
    H.f({ line: 2, st: obj(1, 'min'), marks: mk(1, 'min'),
      msg: 'min ← A[1] = ' + ec(minE, 'min') + '. Ezt adjuk majd vissza; a feladat az, hogy a maradék n − 1 = ' + (n - 1) + ' elem ismét kupac legyen.' });
    var last = A[n - 1];
    A[0] = last; A[n - 1] = SLOT();
    if (n === 1) A[0] = SLOT();
    H.n = n - 1;
    H.fl = { e: minE, at: 1, dx: -(TREE.dx + 56), dy: -6, s: 'min', mark: 'min' };
    if (n === 1) {
      H.f({ line: 3, msg: 'A[1] ← A[1]; n ← 0. Az egyetlen elem maga a minimum: kivettük, a kupac kiürült (a gyökér helye szabad).' });
      H.f({ line: [4, 7], msg: 'LefeléSzivárog(A, 1, 0): 2k = 2 > n = 0, nincs mit szivárogtatni.' });
      H.f({ line: 5, msg: '<span class="ok">vissza min = ' + ec(minE, 'min') + '.</span> A kupac üres lett. 0 összehasonlítás, 0 csere.' });
      return;
    }
    H.k = 1;
    H.f({ line: 3, st: obj(1, 'active'), marks: mk(1, 'k'),
      msg: 'A[1] ← A[' + n + '] = ' + ec(last, 'active') + ', n ← ' + (n - 1) + '. Az utolsó elem a gyökérbe kerül, így az alakfeltétel megmarad (' + az(n) + ' ' + n + '. hely felszabadul). ' +
        'A kupactulajdonság viszont a gyökérnél sérülhet.' });
    H.f({ line: 4, st: obj(1, 'active'), marks: mk(1, 'k'),
      msg: 'LefeléSzivárog(A, 1, ' + (n - 1) + '): ' + az(last.v) + ' ' + ec(last, 'active') + ' elemet a gyökértől lefelé szivárogtatjuk (k = 1).' });
    var fin = siftDown(H, 1, n - 1, L_MINTOR, { mv: 'active' });
    var h = flog(n - 1);
    H.k = fin; H.j = null;
    H.f({ line: 5, st: obj(fin, 'ok'),
      msg: '<span class="ok">vissza min = ' + ec(minE, 'min') + '.</span> Az új kupac: ' + arrStr(A, n - 1) + ' (n = ' + (n - 1) + '). ' +
        H.cmp + ' összehasonlítás, ' + H.swp + ' csere. A ' + (n - 1) + ' elemű kupac magassága ⌊log₂ ' + (n - 1) + '⌋ = ' + h +
        ', így legfeljebb 2 · ' + h + ' = ' + (2 * h) + ' összehasonlítás kellhet.' });
  }
};

export const epites = {
  title: 'Kupacépítés alulról felfelé',
  intro: '<p>Az i = ⌊n/2⌋, …, 1 csúcsokat sorban lefelé szivárogtatjuk. A zöld csúcsok és élek már kész részkupacok: amikor az i-edik csúcsra kerül sor, mindkét részfája ilyen. Figyeld az összehasonlítások számát, és vesd össze a 2n-es korláttal.</p>',
  code: CODE_BUILD,
  scenarios: [
    { name: 'Véletlen sorrend (n = 10)', params: { A: [7, 12, 3, 10, 5, 8, 2, 9, 4, 6] } },
    { name: 'Már kupac: rendezett (n = 10)', params: { A: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] } },
    { name: 'Fordított: legrosszabb eset (n = 10)', params: { A: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: 'Fordított, teljes fa (n = 15)', params: { A: [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] } }
  ],
  inputs: [{ key: 'A', label: 'Tömb A[1..n] (vesszővel)', type: 'array' }],
  inputHelp: 'Tetszőleges sorrendű számok, legfeljebb 15 elem.',
  validate: function (p) {
    needNums(p.A);
    if (p.A.length < 1 || p.A.length > 15) throw new Error('1 és 15 közötti elemszámot adj meg.');
  },
  legend: [{ s: 'done', label: 'kész részkupac' }, { s: 'active', label: 'i / a lefelé szivárgó elem' }, { s: 'cmp', label: 'összehasonlított elemek' }, { s: 'swap', label: 'csere' }, { s: 'ok', label: 'megállt a szivárgó elem' }],
  notes: '<p>Lépésszám: legfeljebb kb. 2n összehasonlítás, és legfeljebb kb. n csere. Rendezett bemenetnél egyetlen csere sincs, és csak 2 összehasonlítás csúcsonként (ahol 1 gyerek van, ott 1).</p>' +
    '<p>A fordított bemenet a legrosszabb eset: minden csúcs a tőle elérhető legmélyebb szintig szivárog. n = 15-re ez pontosan 22 összehasonlítás és 11 csere.</p>',
  run: function (p, R) {
    var vals = p.A.slice(), A = mkEls(vals), n = A.length, half = n >> 1;
    var H = runner(R, A, {
      base: function (H) {
        var b = { st: {}, es: {}, marks: [], ranges: [] };
        for (var q = H.i + 1; q <= n; q++) { b.st[q] = 'done'; if (q > 1 && (q >> 1) > H.i) b.es[q] = 'done'; }
        if (H.i >= 1 && H.i <= half) b.marks.push({ p: H.i, label: 'i' });
        if (H.i < n) b.ranges.push({ from: H.i + 1, to: n, label: H.i === 0 ? 'kész kupac' : 'kész részkupacok', s: 'ok' });
        return b;
      },
      vars: function (H) {
        return { n: n, i: (H.i >= 1 && H.i <= half) ? H.i : '–', k: H.k === null ? '–' : H.k, j: H.j === null ? '–' : H.j,
          'A[k]': H.k ? et(H.A[H.k - 1]) : '–', 'A[j]': H.j ? et(H.A[H.j - 1]) : '–' };
      }
    });
    H.i = n;
    H.f({ line: 1, msg: 'A bemenet: ' + arrStr(A) + ' (n = ' + n + '). A tömböt eleve majdnem teljes bináris fának tekintjük, így az alakfeltétel teljesül; a kupactulajdonságot alulról felfelé állítjuk helyre.' });
    if (half === 0) {
      H.i = 0;
      H.f({ line: 2, msg: '⌊n/2⌋ = 0: az egyetlen elem önmagában kupac, nincs teendő. 0 összehasonlítás.' });
      return;
    }
    H.i = half;
    H.f({ line: 2, msg: Az(half + 1) + ' ' + (half + 1) + ', …, ' + n + ' indexű csúcsok levelek: az egyelemű részfáik már kupacok (zöld). A ciklus i = ⌊' + n + '/2⌋ = ' + half + ' értékről indul.' });
    var pre = '';
    for (var i = half; i >= 1; i--) {
      H.i = i; H.k = i; H.j = null;
      var two = 2 * i + 1 <= n;
      H.f({ line: [2, 3], st: obj(i, 'active'),
        msg: pre + '<b>i = ' + i + '</b>: ' + (two ? 'a két részfája (gyökerük A[' + (2 * i) + '] és A[' + (2 * i + 1) + ']) már kupac' : 'az egyetlen részfája (gyökere A[' + (2 * i) + ']) már kupac') +
          ', ezért elég az A[' + i + '] = ' + ec(A[i - 1], 'active') + ' elemet lefelé szivárogtatni: LefeléSzivárog(A, ' + i + ', ' + n + ').' });
      siftDown(H, i, n, L_BUILD, { mv: 'active' });
      pre = 'Az i = ' + i + ' gyökerű részfa most már kupac. ';
    }
    H.i = 0; H.k = null; H.j = null;
    var ins = simInsert(vals);
    H.f({ line: null,
      msg: '<span class="ok">Kész a kupac:</span> ' + arrStr(A) + '. Összesen <b>' + H.cmp + ' összehasonlítás</b> és ' + H.swp + ' csere; a tétel felső becslése kb. 2n = ' + (2 * n) + '. ' +
        'Ugyanerre a bemenetre n egymás utáni beszúrás ' + ins.cmp + ' összehasonlítást és ' + ins.swp + ' cserét végez.' });
  }
};

export const rendezes = {
  title: 'Kupacos rendezés',
  intro: '<p><b>1. fázis:</b> maximum-kupac építése alulról felfelé. <b>2. fázis:</b> a gyökeret (maximum) kicseréljük az utolsó kupacelemmel, az így a végleges helyére kerül (tömbben zöld, a fában szürke); az új gyökeret lefelé szivárogtatjuk. Az egyenlő kulcsok betűjele (a, b…) mutatja, hogy nem stabil.</p>',
  code: CODE_HEAPSORT,
  scenarios: [
    { name: 'Nyolc elem: 5, 2, 4, 7, 1, 3, 2, 6', params: { A: [5, 2, 4, 7, 1, 3, 2, 6] } },
    { name: 'Rendezett bemenet', params: { A: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'Fordított bemenet', params: { A: [8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: 'Ismétlődő elemek (nem stabil)', params: { A: [4, 1, 4, 2, 4, 3, 1] } }
  ],
  inputs: [{ key: 'A', label: 'Rendezendő tömb (vesszővel)', type: 'array' }],
  inputHelp: '2–12 szám; az egyenlő kulcsok automatikusan a, b, c… betűjelet kapnak.',
  validate: function (p) {
    needNums(p.A);
    if (p.A.length < 2 || p.A.length > 12) throw new Error('2 és 12 közötti elemszámot adj meg.');
  },
  legend: [{ s: 'done', label: 'kész részkupac (1. fázis) / végleges helyén (2. fázis)' }, { s: 'dim', label: 'kikerült a kupacból (fa)' }, { s: 'active', label: 'lefelé szivárgó elem' }, { s: 'cmp', label: 'összehasonlított' }, { s: 'swap', label: 'csere' }, { s: 'ok', label: 'megállt' }],
  notes: '<p>Lépésszám: építés legfeljebb kb. 2n összehasonlítás, a 2. fázis n − 1 lefelé szivárogtatás, mindegyik legfeljebb 2⌊log₂ n⌋ összehasonlítás. Összesen legrosszabb esetben is O(n log n), kb. 2n log₂ n. Az alsó korlát ⌈log₂ n!⌉ = n log₂ n − Θ(n), így a kupacos rendezés aszimptotikusan optimális.</p>' +
    '<p>Egyenlő kulcsoknál a „nagyobb” vizsgálat szigorú (>), mégsem stabil: a gyökér és az utolsó elem cseréje messzire viszi az elemeket, és felborítja az egyenlők eredeti sorrendjét.</p>',
  run: function (p, R) {
    var vals = p.A.slice(), A = mkEls(vals, true), n = A.length, half = n >> 1;
    var orig = A.slice();
    var H = runner(R, A, {
      from: 0,
      base: function (H) {
        var b = { st: {}, es: {}, ts: {}, as: {}, marks: [], ranges: [] };
        if (H.phase === 1) {
          for (var q = H.i + 1; q <= n; q++) { b.st[q] = 'done'; if (q > 1 && (q >> 1) > H.i) b.es[q] = 'done'; }
          if (H.i >= 1 && H.i <= half) b.marks.push({ p: H.i, label: 'i' });
          if (H.i < n) b.ranges.push({ from: H.i + 1, to: n, label: H.i === 0 ? 'maximum-kupac' : 'kész részkupacok', s: 'ok' });
        } else {
          for (var r = H.m + 1; r <= n; r++) { b.as[r] = 'done'; b.ts[r] = H.m === 0 ? 'done' : 'dim'; b.es[r] = 'dim'; }
          if (H.m >= 1) b.ranges.push({ from: 1, to: H.m, label: 'kupac' });
          if (H.m < n) b.ranges.push({ from: Math.max(1, H.m + 1), to: n, label: 'rendezett', s: 'ok' });
        }
        return b;
      },
      vars: function (H) {
        return { 'fázis': H.phase === 1 ? '1. építés' : (H.m === 0 ? 'kész' : '2. kivételek'), i: (H.phase === 1 && H.i >= 1 && H.i <= half) ? H.i - 1 : '–',
          'kupacméret': H.phase === 1 ? n : H.m, k: H.k === null ? '–' : H.k - 1, j: H.j === null ? '–' : H.j - 1,
          'A[k]': H.k ? et(H.A[H.k - 1]) : '–', 'A[j]': H.j ? et(H.A[H.j - 1]) : '–' };
      },
      stats: function (H) { return { 'összehasonlítás': H.cmp, 'ebből építés': H.phase === 1 ? H.cmp : H.cmpB, 'csere': H.swp }; }
    });
    H.phase = 1; H.i = n; H.m = n; H.cmpB = 0;
    var dup = orig.some(function (e) { return e.lab; });
    H.f({ line: 1, msg: 'Rendezendő: ' + arrStr(A) + ' (n = ' + n + ').' + (dup ? ' Az egyenlő kulcsokat betűjel különbözteti meg (a bemeneti sorrendjük: a, b, c…).' : '') +
      ' 1. fázis: maximum-kupac építése alulról felfelé.' });
    H.i = half;
    H.f({ line: 2, msg: Az(half) + ' ' + half + ', …, ' + (n - 1) + ' indexű csúcsok levelek, ezek már (egyelemű) kupacok. A ciklus i = ⌊' + n + '/2⌋ − 1 = ' + (half - 1) + ' értékről indul.' });
    var pre = '';
    for (var i = half; i >= 1; i--) {
      H.i = i; H.k = i; H.j = null;
      H.f({ line: [2, 3], st: obj(i, 'active'),
        msg: pre + '<b>i = ' + (i - 1) + '</b>: ' + (2 * i + 1 <= n ? 'a két részfája' : 'az egyetlen részfája') + ' már maximum-kupac; lefelé szivárogtatjuk az A[' + (i - 1) + '] = ' + ec(A[i - 1], 'active') + ' elemet (a <b>nagyobbik</b> gyerekkel cserélünk, ha az nagyobb).' });
      siftDown(H, i, n, L_HS, { max: true, mv: 'active' });
      pre = 'Az i = ' + (i - 1) + ' gyökerű részfa most már maximum-kupac. ';
    }
    H.i = 0; H.k = null; H.j = null;
    H.cmpB = H.cmp;
    H.f({ line: null, msg: '<span class="ok">Kész a maximum-kupac:</span> ' + arrStr(A) + ', a gyökérben a maximum, ' + ec(A[0], 'done') + '. Az építés ' + H.cmp + ' összehasonlítás volt. 2. fázis: a maximum ismételt kivétele.' });
    H.phase = 2;
    for (var m = n; m >= 2; m--) {
      H.m = m; H.k = null; H.j = null;
      var top = A[0], last = A[m - 1];
      swapA(A, 1, m); H.swp++;
      H.f({ line: [4, 5], st: obj(1, 'swap', m, 'swap'), marks: mk(m, 'm'),
        msg: '<b>m = ' + (m - 1) + '</b>: csere(A[0], A[' + (m - 1) + ']). A maximum (' + ec(top, 'swap') + ') a kupac utolsó helyére, ' + az(m - 1) + ' ' + (m - 1) + '. helyre kerül: ez a végleges helye. ' +
          'A gyökérbe ' + (m > 2 ? 'az utolsó kupacelem (' + ec(last, 'swap') + ') került.' : ec(last, 'swap') + ' került.') });
      H.m = m - 1;
      if (m - 1 === 1) {
        H.k = 1;
        H.f({ line: [6, 8], st: obj(1, 'ok'), marks: mk(1, 'k'),
          msg: 'A kupac mérete m = 1: LefeléSzivárog(A, 0, 1) azonnal véget ér (2k + 1 = 1, nem kisebb n = 1-nél). ' + Az(A[0].v) + ' ' + ec(A[0], 'ok') + ' a legkisebb elem, ez is a helyén van.' });
        break;
      }
      H.k = 1;
      H.f({ line: 6, st: obj(1, 'active'), marks: mk(1, 'k'),
        msg: 'A kupac mérete most m = ' + (m - 1) + '; ' + az(top.v) + ' ' + ec(top, 'done') + ' a rendezett részhez tartozik (a tömbben zöld, a fában szürke). ' +
          'Az új gyökeret (' + ec(A[0], 'active') + ') lefelé szivárogtatjuk: LefeléSzivárog(A, 0, ' + (m - 1) + ').' });
      siftDown(H, 1, m - 1, L_HS, { max: true, mv: 'active' });
    }
    H.m = 0; H.k = null; H.j = null;
    var lg = 0; for (var q = 2; q <= n; q++) lg += Math.log(q) / Math.LN2;
    var lower = Math.ceil(lg - 1e-9), log2n = Math.log(n) / Math.LN2;
    var stab = '';
    if (dup) {
      var groups = {};
      A.forEach(function (e) { if (e.lab) (groups[e.v] = groups[e.v] || []).push(e.lab); });
      var changed = Object.keys(groups).filter(function (v) { return groups[v].join('') !== groups[v].slice().sort().join(''); });
      stab = ' <b>Stabilitás:</b> ' + Object.keys(groups).map(function (v) { return v + ': ' + groups[v].map(function (l) { return v + '<sub>' + l + '</sub>'; }).join(', '); }).join('; ') +
        (changed.length ? ' – <span class="bad">az egyenlő kulcsok eredeti (a, b, c…) sorrendje felborult, tehát nem stabil.</span>' : ' – itt véletlenül megmaradt az eredeti sorrend, de általában nem így van.');
    }
    H.f({ line: null, ts: (function () { var o = {}; for (var q2 = 1; q2 <= n; q2++) o[q2] = 'done'; return o; })(),
      msg: '<span class="ok">Rendezve:</span> ' + arrStr(A) + '. Összesen <b>' + H.cmp + ' összehasonlítás</b> (építés: ' + H.cmpB + ', kivételek: ' + (H.cmp - H.cmpB) + ') és ' + H.swp + ' csere. ' +
        'Összevetés: 2n log₂ n ≈ ' + Math.round(2 * n * log2n) + ' (felső becslés), ⌈log₂ n!⌉ = ' + lower + ' (alsó korlát).' + stab });
  }
};
