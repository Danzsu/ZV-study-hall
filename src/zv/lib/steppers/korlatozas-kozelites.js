import { util as U } from './engine.js';

var chip = U.chip;
var EPS = 1e-9;

function fnum(x, d) {               // tizedesvessző, legfeljebb d tizedesjegy
  if (d === undefined) d = 2;
  var m = Math.pow(10, d), r = Math.round(x * m) / m;
  if (r === 0) r = 0;               // -0 → 0
  return String(r).replace('.', ',');
}

function joinHu(list) {             // „a, b és c”
  if (!list.length) return '';
  if (list.length === 1) return list[0];
  return list.slice(0, -1).join(', ') + ' és ' + list[list.length - 1];
}

function article(word) {            // magyar névelő: a / az (számokra és betűnevekre is: „az f”, „a b”)
  var s = String(word).trim();
  if (/^[aáeéiíoóöőuúüűflmnrsxy]/i.test(s)) return 'az';
  if (/^(1|5)(\D|$)/.test(s)) return 'az';                       // 1., 5.
  if (/^(1\d|5\d)(\D|$)/.test(s)) return s[0] === '1' ? 'a' : 'az'; // 10–19: a; 50–59: az
  return 'a';
}
var BB_CODE = [
  'eljárás BB(i, é, s)  ▷ az első i tárgyról már döntöttünk',
  '  ha s > W akkor vissza  ▷ túl nehéz: nem megengedett',
  '  K ← Korlát(i, é, s)  ▷ felső korlát a részfára',
  '  ha K ≤ legjobb akkor vissza  ▷ vágás',
  '  ha i = n akkor  ▷ levél: teljes megoldás',
  '    legjobb ← é; a döntések mentése',
  '    vissza',
  '  BB(i + 1, é + v[i+1], s + w[i+1])  ▷ bevesszük',
  '  BB(i + 1, é, s)  ▷ nem vesszük be',
  'függvény Korlát(i, é, s)  ▷ tört hátizsák, mohón',
  '  K ← é; c ← W − s',
  '  ciklus j ← i + 1 to n :',
  '    ha w[j] ≤ c akkor K ← K + v[j]; c ← c − w[j]',
  '    különben vissza K + v[j] · c / w[j]  ▷ törtrész',
  '  vissza K',
  '▷ a tárgyak rendezése v/w szerint csökkenően',
  'legjobb ← 0; BB(0, 0, 0)'
];

function bbBound(items, i, val, wt, W) {
  var K = val, c = W - wt, parts = [], fill = {}, end = 'all';
  for (var j = i; j < items.length; j++) {
    var it = items[j];
    if (it.w <= c) { K += it.v; c -= it.w; parts.push({ j: j, full: true, cAfter: c }); fill[j] = '1'; }
    else {
      if (c > 0) { K += it.v * c / it.w; parts.push({ j: j, full: false, c: c }); fill[j] = c + '/' + it.w; end = 'frac'; }
      else end = 'zero';
      return { K: K, parts: parts, fill: fill, end: end, c0: W - wt, stop: j };
    }
  }
  return { K: K, parts: parts, fill: fill, end: end, c0: W - wt };
}

function bbEvents(items, W) {
  var n = items.length, ev = [], best = 0, bestId = null;
  function rec(id, i, val, wt, took) {
    ev.push({ t: 'create', id: id, i: i, val: val, wt: wt, took: took });
    if (wt > W) { ev.push({ t: 'heavy', id: id, i: i, val: val, wt: wt }); return; }
    var b = bbBound(items, i, val, wt, W);
    ev.push({ t: 'bound', id: id, i: i, val: val, wt: wt, b: b });
    if (b.K <= best + EPS) { ev.push({ t: 'cut', id: id, i: i, val: val, wt: wt, K: b.K, best: best }); return; }
    if (i === n) { ev.push({ t: 'leaf', id: id, i: i, val: val, wt: wt, old: best, oldId: bestId }); best = val; bestId = id; return; }
    ev.push({ t: 'cont', id: id, i: i, val: val, wt: wt, K: b.K, best: best });
    rec(id + 'a', i + 1, val + items[i].v, wt + items[i].w, true);
    rec(id + 'b', i + 1, val, wt, false);
  }
  rec('n', 0, 0, 0, null);
  return { ev: ev, best: best, bestId: bestId };
}

function bbParseItems(str) {
  var s = String(str);
  if (/\d[.]\d/.test(s)) throw new Error('A súlyok és értékek pozitív egészek legyenek.');
  var nums = (s.match(/-?\d+/g) || []).map(Number);
  if (!nums.length) throw new Error('Adj meg legalább egy tárgyat (súly, érték) párként.');
  if (nums.length % 2) throw new Error('Páros sok szám kell: minden tárgyhoz (súly, érték).');
  var out = [];
  for (var i = 0; i < nums.length; i += 2) out.push([nums[i], nums[i + 1]]);
  return out;
}
var VC_CODE = [
  'függvény LefogóKözelítés(G)',
  '  M ← ∅; C ← ∅',
  '  minden uv ∈ E élre (rögzített sorrendben) :',
  '    ha u ∉ C és v ∉ C akkor  ▷ uv még nincs lefogva',
  '      M ← M ∪ {uv}  ▷ M párosítás marad',
  '      C ← C ∪ {u, v}',
  '    különben uv-t kihagyjuk  ▷ már lefogott',
  '  vissza C  ▷ |C| = 2|M| ≤ 2τ(G)'
];

function vcParse(str) {
  var g = U.parseEdges(str);
  if (!g.edges.length) throw new Error('Adj meg legalább egy élt (például a-b, b-c).');
  return String(str);
}
var VC_STAR = (function () {
  var pos = U.circle(['1', '2', '3', '4', '5'], 170, 140, 120);
  pos.c = { x: 170, y: 140 };
  return pos;
})();
var VC_SCEN = [
  { name: 'Csillag (arány 2)', params: { E: 'c-1, c-2, c-3, c-4, c-5', pos: VC_STAR } },
  { name: 'Út, sorban (arány 2)', params: { E: 'a-b, b-c, c-d, d-e, e-f',
    pos: { a: { x: 0, y: 60 }, b: { x: 80, y: 0 }, c: { x: 160, y: 60 }, d: { x: 240, y: 0 }, e: { x: 320, y: 60 }, f: { x: 400, y: 0 } } } },
  { name: 'Út, középső él először (optimális)', params: { E: 'b-c, a-b, c-d',
    pos: { a: { x: 0, y: 60 }, b: { x: 100, y: 0 }, c: { x: 200, y: 60 }, d: { x: 300, y: 0 } } } },
  { name: 'Teljes páros gráf K₃,₃ (arány 2)', params: { E: 'a1-b1, a1-b2, a1-b3, a2-b1, a2-b2, a2-b3, a3-b1, a3-b2, a3-b3',
    pos: { a1: { x: 0, y: 0 }, a2: { x: 0, y: 110 }, a3: { x: 0, y: 220 }, b1: { x: 240, y: 0 }, b2: { x: 240, y: 110 }, b3: { x: 240, y: 220 } } } },
  { name: 'Páros gráf (3 + 3 csúcs)', params: { E: 'a1-b1, a1-b2, a2-b1, a3-b2, a3-b3',
    pos: { a1: { x: 0, y: 0 }, a2: { x: 0, y: 110 }, a3: { x: 0, y: 220 }, b1: { x: 240, y: 0 }, b2: { x: 240, y: 110 }, b3: { x: 240, y: 220 } } } },
  { name: 'Általános kis gráf (7 csúcs)', params: { E: 'a-b, a-c, b-c, b-d, c-d, c-e, d-f, e-f, e-g, f-g',
    pos: { a: { x: 0, y: 110 }, b: { x: 110, y: 20 }, c: { x: 110, y: 200 }, d: { x: 250, y: 20 }, e: { x: 250, y: 200 }, f: { x: 370, y: 110 }, g: { x: 380, y: 250 } } } }
];
var BIN_CODE = [
  'eljárás Ládapakolás(a[1..n])  ▷ 0 < a[i] ≤ 1',
  '  FFD: a rendezése csökkenő sorrendbe',
  '  k ← 0  ▷ a megnyitott ládák száma',
  '  ciklus i ← 1 to n :',
  '    NF: jelöltek ← (k)  ▷ csak az utolsó láda',
  '    FF, FFD: jelöltek ← (1, 2, …, k)  ▷ sorban',
  '    minden j ∈ jelöltek :',
  '      ha tartalom[j] + a[i] ≤ 1 akkor',
  '        a[i] a j. ládába; folytatás a következő i-vel',
  '    k ← k + 1; a[i] a k. (új) ládába',
  '  vissza k'
];

function binParse(str) {
  var s = String(str).trim();
  if (!s) throw new Error('Adj meg legalább egy tárgyat.');
  var toks;
  if (/;/.test(s)) toks = s.split(/[;\s]+/);
  else if (/\./.test(s)) toks = s.split(/[,\s]+/);
  else toks = s.split(/\s+/);
  var out = [];
  toks.forEach(function (t) {
    t = t.replace(/^,+|,+$/g, '');
    if (!t) return;
    var v = Number(t.replace(',', '.'));
    if (!isFinite(v) || /,.*,/.test(t)) throw new Error('Nem értelmezhető méret: „' + t + '” (használj pontosvesszőt: 0,5; 0,3; 0,2).');
    out.push(v);
  });
  if (!out.length) throw new Error('Adj meg legalább egy tárgyat.');
  return out;
}

function binOpt(units) {                     // kimerítő keresés korlátozással (ezredekben); null, ha túl sokáig tartana
  var items = units.slice().sort(function (x, y) { return y - x; });
  var rest = [], acc = 0;
  for (var i = items.length - 1; i >= 0; i--) { acc += items[i]; rest[i] = acc; }
  var lower = Math.ceil(acc / 1000 - EPS);
  // kezdő felső korlát: FFD
  var ffd = [];
  items.forEach(function (x) { for (var j = 0; j < ffd.length; j++) if (ffd[j] + x <= 1000) { ffd[j] += x; return; } ffd.push(x); });
  var best = ffd.length, bins = [], steps = 0, aborted = false;
  function rec(i) {
    if (best === lower || aborted) return;
    if (++steps > 400000) { aborted = true; return; }
    if (i === items.length) { if (bins.length < best) best = bins.length; return; }
    var free = 0; for (var j = 0; j < bins.length; j++) free += 1000 - bins[j];
    if (bins.length + Math.max(0, Math.ceil((rest[i] - free) / 1000 - EPS)) >= best) return;
    var seen = {};
    for (var j2 = 0; j2 < bins.length; j2++) {
      if (seen[bins[j2]]) continue; seen[bins[j2]] = 1;
      if (bins[j2] + items[i] <= 1000) { bins[j2] += items[i]; rec(i + 1); bins[j2] -= items[i]; }
    }
    bins.push(items[i]); rec(i + 1); bins.pop();
  }
  rec(0);
  return aborted ? null : best;
}
var BIN_L1 = [0.5, 0.7, 0.5, 0.2, 0.4, 0.2, 0.5, 0.1, 0.6];
var BIN_NFBAD = (function () { var a = []; for (var i = 0; i < 9; i++) a.push(0.5, 0.05); return a; })();
var BIN_L3 = [0.6, 0.3, 0.4, 0.7, 0.2, 0.4, 0.4];
var BIN_L4 = [0.4, 0.4, 0.3, 0.3, 0.3, 0.3];
var TSP_CODE = [
  'eljárás MetrikusTSP(V)  ▷ teljes gráf, w = euklideszi távolság',
  '  ▷ 1. fázis: minimális feszítőfa (Kruskal)',
  '  T ← ∅; az élek rendezése súly szerint növekvően',
  '  minden uv élre (sorban), amíg |T| < n − 1 :',
  '    ha u és v különböző komponensben van akkor T ← T ∪ {uv}',
  '    különben uv kört zárna be, kihagyjuk',
  '  ▷ 2. fázis: a fa mélységi körbejárása',
  '  séta ← MB(gyökér): minden fa-élen oda és vissza  ▷ 2w(T)',
  '  ▷ 3. fázis: rövidítés (preorder sorrend)',
  '  minden v ∈ séta (sorban) :',
  '    ha v még nem volt akkor körút ← körút + v',
  '    különben v-t kihagyjuk  ▷ rövidítés: nem drágít',
  '  körút ← körút + gyökér  ▷ bezárjuk a kört',
  '  vissza körút  ▷ költsége ≤ 2w(T) ≤ 2 · OPT'
];

function tspParse(str) {
  var s = String(str).trim();
  if (!s) throw new Error('Adj meg pontokat: x, y; x, y; …');
  var pts = [];
  s.split(';').forEach(function (tok) {
    tok = tok.trim(); if (!tok) return;
    var parts = tok.split(/\s+/).map(function (x) { return x.replace(/^,+|,+$/g, ''); }).filter(function (x) { return x.length; });
    if (parts.length !== 2) parts = tok.split(',').map(function (x) { return x.trim(); });
    if (parts.length !== 2) throw new Error('Nem értelmezhető pont: „' + tok + '” (minta: 1, 2; 3.5, 4).');
    var xy = parts.map(function (x) { return Number(x.replace(',', '.')); });
    if (!xy.every(isFinite)) throw new Error('Nem értelmezhető pont: „' + tok + '”.');
    pts.push(xy);
  });
  return pts;
}
var TSP_CIRCLE = [[9, 5], [7.6, 1.9], [4, 1.1], [1.2, 3.6], [1.5, 7], [4.7, 9]];

export const hatizsakKorlatozassal = {
  title: 'Hátizsák elágazással és korlátozással',
  layout: 'wide',
  intro: '<p>A tárgyak v/w szerint csökkenő sorrendben vannak (a táblázat oszlopai). A keresőfa csúcsa <b>+j</b>: a j-edik tárgyat bevesszük (bal ág), ' +
    '<b>−j</b>: nem vesszük be (jobb ág). A csúcs alatt: é = eddigi érték, s = eddigi súly, K = felső korlát (tört hátizsák). ' +
    'Mélységi bejárás; a <b>legjobb</b> eddigi teljes megoldás az alsó korlát, ennél nem jobb korlátú részfát levágunk.</p>',
  code: BB_CODE,
  scenarios: [
    { name: '4 tárgy, W = 5', params: { items: [[2, 3], [3, 4], [4, 5], [5, 6]], W: 5 } },
    { name: 'Mohó ellenpélda (W = 10)', params: { items: [[6, 9], [5, 7], [5, 7]], W: 10 } },
    { name: '5 tárgy, sok vágás (W = 16)', params: { items: [[5, 6], [2, 3], [8, 9], [2, 4], [4, 5]], W: 16 } },
    { name: '6 tárgy: 15 csúcs a 127-ből (W = 15)', params: { items: [[3, 13], [2, 8], [4, 10], [9, 14], [2, 3], [6, 8]], W: 15 } }
  ],
  inputs: [
    { key: 'items', label: 'Tárgyak (súly, érték) párok', type: 'text', wide: true, placeholder: '(2, 3), (3, 4), (4, 5)',
      parse: bbParseItems,
      format: function (v) { return (v || []).map(function (x) { return '(' + x[0] + ', ' + x[1] + ')'; }).join(', '); } },
    { key: 'W', label: 'Kapacitás W', type: 'number' }
  ],
  inputHelp: 'Legfeljebb 7 tárgy; a súly és az érték pozitív egész. Minta: (2, 3), (3, 4), (4, 5), (5, 6) és W = 5. ' +
    'Sok tárgynál (vagy egyforma v/w arányoknál) a fa nagy lehet, ekkor az ábra kisebb.',
  validate: function (p) {
    if (p.items.length > 7) throw new Error('Legfeljebb 7 tárgy legyen (a keresőfa különben olvashatatlan).');
    p.items.forEach(function (x, i) {
      if (!(x[0] >= 1 && x[1] >= 1)) throw new Error('A(z) ' + (i + 1) + '. tárgy súlya és értéke legyen pozitív egész.');
      if (x[0] > 999 || x[1] > 999) throw new Error('A súlyok és értékek legfeljebb 999-ek legyenek.');
    });
    if (!(p.W >= 1) || Math.floor(p.W) !== p.W || p.W > 999) throw new Error('W pozitív egész legyen (legfeljebb 999).');
  },
  legend: [
    { s: 'active', label: 'aktuális csúcs' }, { s: 'visit', label: 'ősei (rekurziós verem)' },
    { s: 'bad', label: 'vágás: K ≤ legjobb' }, { s: 'dim', label: 'túl nehéz: s > W' },
    { s: 'found', label: 'legjobb teljes megoldás' }, { s: 'path', label: 'optimális döntéssorozat' },
    { s: 'cmp', label: 'korlátban egészben' }, { s: 'swap', label: 'korlátban törtrészként' }
  ],
  notes: '<p><b>Lépésszám:</b> egy csúcsban a korlát O(n) idő (a rendezés egyszer O(n log n)). A vizsgált csúcsok száma legrosszabb esetben ' +
    '2<sup>n+1</sup> − 1 (például ha minden tárgy v/w aránya egyforma, a korlát gyenge), a gyakorlatban jó korláttal sokkal kevesebb.</p>' +
    '<p><b>Miért éri meg először a „bevesszük” ágat bejárni?</b> A v/w sorrend miatt így hamar jó teljes megoldást (alsó korlátot) találunk, ' +
    'és utána a jobb ágak nagy része levágható. A korlát mindig ≥ a részfa legjobb értéke, ezért vágással optimumot nem veszítünk el.</p>',
  run: function (p, R) {
    var W = p.W;
    var items = p.items.map(function (x, i) { return { w: x[0], v: x[1], o: i + 1 }; });
    var n = items.length;
    var sorted = items.slice().sort(function (a, b) { return (b.v / b.w - a.v / a.w) || (a.o - b.o); });
    var full = Math.pow(2, n + 1) - 1;
    var res = bbEvents(sorted, W), ev = res.ev;
    var total = ev.filter(function (e) { return e.t === 'create'; }).length;
    var DX = 52;
    // a két panel természetes szélessége (a motor táblázat-méretezése szerint), hogy egyformán kicsinyüljenek
    var tabW = Math.max(30, Math.ceil(U.textW('eredeti #', 14) + 16)) + sorted.reduce(function (acc, it) {
      var m = Math.max(U.textW(String(it.w), 15), U.textW(String(it.v), 15), U.textW(fnum(it.v / it.w, 2), 15), U.textW('korlát', 15) * 0 + U.textW('be', 15), U.textW(it.w + '/' + it.w, 15));
      return acc + Math.max(40, Math.ceil(m + 16));
    }, 0);
    var treeW = total * DX + 70;
    var sideBySide = total <= 16;

    var N = {};          // a keresőfa csúcsai
    var cur = null;      // aktuális csúcs id
    var finalPath = null;
    var stats = { nodes: 0, cut: 0, heavy: 0, leaf: 0 };
    var best = 0, bestId = null;

    function decOf(id) { return id.slice(1).split('').map(function (c) { return c === 'a' ? 1 : 0; }); }
    function bestItems(id) {
      if (!id) return [];
      var d = decOf(id), out = [];
      d.forEach(function (x, j) { if (x) out.push(j + 1); });
      return out;
    }
    function table(title, list, dec, fill, nextCol) {
      var rows = [
        list.map(function (it) { return it.o; }),
        list.map(function (it) { return it.w; }),
        list.map(function (it) { return it.v; }),
        list.map(function (it) { return fnum(it.v / it.w, 2); }),
        list.map(function (it, j) { return dec ? (j < dec.length ? (dec[j] ? 'be' : 'ki') : '?') : ''; }),
        list.map(function (it, j) { return (fill && fill[j]) || ''; })
      ];
      var states = {};
      if (dec) dec.forEach(function (x, j) { states['4,' + j] = x ? 'ok' : 'dim'; });
      if (fill) Object.keys(fill).forEach(function (j) { states['5,' + j] = fill[j] === '1' ? 'cmp' : 'swap'; });
      var colStates = {};
      if (nextCol !== null && nextCol !== undefined && nextCol < list.length) colStates[nextCol] = 'active';
      var pn = { type: 'table', id: 'I', title: title, colHead: list.map(function (it, j) { return String(j + 1); }),
        rowHead: ['eredeti #', 'súly w', 'érték v', 'v/w', 'döntés', 'korlátban'], rows: rows, states: states, colStates: colStates,
        cellH: 28, minW: 40, fontSize: 15 };
      if (sideBySide) pn.w = tabW;
      return pn;
    }
    function tree() {
      var nodes = {};
      var onPath = {};
      if (cur) { for (var k = 1; k <= cur.length; k++) onPath[cur.slice(0, k)] = 1; }
      Object.keys(N).forEach(function (id) {
        var nd = N[id], s = null, es = null;
        if (nd.kind === 'heavy') { s = 'dim'; es = 'bad'; }
        else if (nd.kind === 'cut') { s = 'bad'; es = 'bad'; }
        else if (nd.kind === 'best') s = 'found';
        if (!nd.kind || nd.kind === 'old') {
          if (id === cur) s = 'active'; else if (onPath[id]) s = 'visit';
        }
        if (!es && onPath[id] && id !== 'n') es = 'active';
        if (finalPath) {
          if (finalPath[id]) { s = nd.kind === 'best' ? 'found' : 'path'; if (id !== 'n') es = 'path'; }
          else if (es === 'active') es = null;
          if (s === 'active' || s === 'visit') s = null;
        }
        nodes[id] = { label: nd.label, l: nd.l || null, r: nd.r || null, s: s, sub: nd.sub, tag: nd.tag, es: es };
      });
      var pn = { type: 'tree', id: 'T', title: 'Keresőfa (bal ág: bevesszük, jobb ág: nem)', root: N.n ? 'n' : null, nodes: nodes, dx: DX, dy: 66, r: 18,
        empty: 'a keresőfa még üres' };
      if (sideBySide) pn.w = treeW; else pn.br = true;
      return pn;
    }
    var TAB_TITLE = 'Tárgyak v/w szerint rendezve (W = ' + W + ')';
    function sc(dec, fill, nextCol) { return [table(TAB_TITLE, sorted, dec, fill, nextCol), tree()]; }
    function vars(extra) {
      var v = { W: W, n: n };
      Object.keys(extra || {}).forEach(function (k) { v[k] = extra[k]; });
      v.legjobb = best;
      v['legjobb tárgyak'] = bestItems(bestId).length ? bestItems(bestId) : '∅';
      return v;
    }
    function st() {
      return { 'vizsgált csúcsok': stats.nodes + ' / ' + full, 'vágás (korlát)': stats.cut, 'túl nehéz': stats.heavy, 'teljes megoldás (levél)': stats.leaf };
    }
    function itemAcc(j) { var it = sorted[j]; return article(j + 1) + ' ' + (j + 1) + '. tárgyat (w = ' + it.w + ', v = ' + it.v + ')'; }

    /* --- rendezés --- */
    var already = sorted.every(function (it, j) { return it.o === j + 1; });
    if (!already) {
      R.frame({ scene: [table('Tárgyak (eredeti sorrend, W = ' + W + ')', items, null, null, null), tree()], line: 16,
        msg: 'A bemenet: ' + n + ' tárgy, W = ' + W + '. Először a tárgyakat érték/súly (v/w) arány szerint csökkenő sorrendbe rendezzük, ' +
          'hogy a korlát mohó kitöltése egyszerű legyen, és hamar jó megoldást találjunk.',
        vars: vars(), stats: st() });
    }
    R.frame({ scene: [table(TAB_TITLE, sorted, null, null, null), tree()], line: 16,
      msg: (already ? 'A tárgyak már v/w szerint csökkenő sorrendben vannak' : 'Rendezve v/w szerint csökkenően (az „eredeti #” sor mutatja a bemeneti sorszámot)') +
        '. A továbbiakban a tárgyakat ebben a sorrendben számozzuk: ' + sorted.map(function (it, j) { return (j + 1) + ': (' + it.w + ', ' + it.v + ')'; }).join(', ') + '.',
      vars: vars(), stats: st() });

    /* --- a keresés visszajátszása --- */
    ev.forEach(function (e) {
      var id = e.id, dec = decOf(id);
      if (e.t === 'create') {
        stats.nodes++;
        var parent = id === 'n' ? null : id.slice(0, -1);
        N[id] = { label: id === 'n' ? '∅' : (e.took ? '+' : '−') + e.i, sub: 'é=' + e.val + ' s=' + e.wt, tag: null, kind: null };
        if (parent) { if (e.took) N[parent].l = id; else N[parent].r = id; }
        cur = id;
        var msg, line;
        if (!parent) {
          line = 17;
          msg = 'Indulás: legjobb ← 0 (az üres hátizsák), a gyökérben még egyik tárgyról sem döntöttünk: é = 0, s = 0.';
        } else if (e.took) {
          line = 8;
          var it = sorted[e.i - 1];
          msg = 'Elágazás ' + (parent === 'n' ? 'a gyökérből' : 'a ' + N[parent].label + ' csúcsból') + ', bal ág: ' + itemAcc(e.i - 1) +
            ' <b>bevesszük</b>: é = ' + (e.val - it.v) + ' + ' + it.v + ' = ' + e.val + ', s = ' + (e.wt - it.w) + ' + ' + it.w + ' = ' + e.wt + '.';
        } else {
          line = 9;
          msg = 'A bal részfa kész, visszalépünk ' + (parent === 'n' ? 'a gyökérhez' : 'a ' + N[parent].label + ' csúcshoz') + '. Jobb ág: ' +
            itemAcc(e.i - 1) + ' <b>nem vesszük be</b>: é = ' + e.val + ', s = ' + e.wt + ' változatlan.';
        }
        R.frame({ scene: sc(dec, null, null), line: line, msg: msg, vars: vars({ i: e.i, 'é': e.val, s: e.wt }), stats: st() });
      } else if (e.t === 'heavy') {
        stats.heavy++;
        N[id].kind = 'heavy'; N[id].tag = 'túl nehéz';
        R.frame({ scene: sc(dec, null, null), line: 2,
          msg: '<span class="bad">s = ' + e.wt + ' &gt; W = ' + W + ': túl nehéz.</span> Ez a részleges megoldás nem megengedett, ' +
            'és bővítéssel sem lesz az, ezért visszalépünk (megengedhetőségi vágás).',
          vars: vars({ i: e.i, 'é': e.val, s: e.wt }), stats: st() });
      } else if (e.t === 'bound') {
        var b = e.b, terms = [String(e.val)], desc = [], lines = [3, 11];
        b.parts.forEach(function (pt) {
          var it2 = sorted[pt.j];
          if (pt.full) { terms.push(String(it2.v)); desc.push(article(pt.j + 1) + ' ' + (pt.j + 1) + '. tárgy egészben belefér (+' + it2.v + ', c → ' + pt.cAfter + ')'); }
          else { terms.push(it2.v + '·' + pt.c + '/' + it2.w); desc.push(article(pt.j + 1) + ' ' + (pt.j + 1) + '. tárgyból (w = ' + it2.w + ') csak ' + pt.c + '/' + it2.w + ' rész fér be (+' + fnum(it2.v * pt.c / it2.w) + ')'); }
        });
        if (b.parts.some(function (pt) { return pt.full; })) lines.push(13);
        if (b.end === 'frac') lines.push(14); else if (b.end === 'zero') lines.push(14); else lines.push(15);
        var bmsg;
        if (e.i === n) bmsg = 'Korlát: nincs több tárgy, K = é = ' + chip(fnum(b.K), 'cmp') + '.';
        else if (!b.parts.length) bmsg = 'Korlát: c = W − s = ' + b.c0 + ', de ' + (b.c0 === 0 ? 'a kapacitás elfogyott' : article(b.stop + 1) + ' ' + (b.stop + 1) + '. tárgyból sem fér be semmi') + ', így K = é = ' + chip(fnum(b.K), 'cmp') + '.';
        else {
          desc[0] = desc[0].charAt(0).toUpperCase() + desc[0].slice(1);
          bmsg = 'Korlát (tört hátizsák, mohón): c = W − s = ' + b.c0 + '. ' + desc.join('; ') +
            (b.end === 'zero' ? '; a kapacitás elfogyott' : '') + (b.end === 'all' ? '; több tárgy nincs' : '') +
            '. K = ' + terms.join(' + ') + ' = ' + chip(fnum(b.K), 'cmp') + '.';
        }
        N[id].sub = 'é=' + e.val + ' s=' + e.wt + ' K=' + fnum(b.K);
        var fill = {}; Object.keys(b.fill).forEach(function (k) { fill[k] = b.fill[k]; });
        R.frame({ scene: sc(dec, fill, null), line: lines, msg: bmsg, vars: vars({ i: e.i, 'é': e.val, s: e.wt, K: fnum(b.K), c: b.c0 }), stats: st() });
      } else if (e.t === 'cut') {
        stats.cut++;
        N[id].kind = 'cut'; N[id].tag = 'vágás';
        var saved = Math.pow(2, n - e.i + 1) - 2;
        R.frame({ scene: sc(dec, null, null), line: 4,
          msg: '<span class="bad">K = ' + fnum(e.K) + ' ≤ legjobb = ' + e.best + ': vágás.</span> Ebben a részfában legfeljebb ' + fnum(e.K) +
            ' érhető el, ami nem jobb a már ismert megoldásnál' + (saved > 0 ? ', ezért a részfa további ' + saved + ' csúcsát nem járjuk be.' : ' (ez levél: a teljes megoldás nem javít).'),
          vars: vars({ i: e.i, 'é': e.val, s: e.wt, K: fnum(e.K) }), stats: st() });
      } else if (e.t === 'cont') {
        R.frame({ scene: sc(dec, null, e.i), line: 4,
          msg: 'K = ' + fnum(e.K) + ' &gt; legjobb = ' + e.best + ', ezért ebben a részfában lehet jobb megoldás: nem vágunk, ' +
            'elágazunk ' + article(e.i + 1) + ' ' + (e.i + 1) + '. tárgy szerint (először a „bevesszük” ág).',
          vars: vars({ i: e.i, 'é': e.val, s: e.wt, K: fnum(e.K) }), stats: st() });
      } else if (e.t === 'leaf') {
        stats.leaf++;
        if (bestId && N[bestId]) { N[bestId].kind = 'old'; N[bestId].tag = 'régi legjobb'; }
        N[id].kind = 'best'; N[id].tag = 'új legjobb';
        best = e.val; bestId = id;
        R.frame({ scene: sc(dec, null, null), line: [5, 6],
          msg: '<span class="ok">Levél: minden tárgyról döntöttünk, ez teljes megoldás.</span> é = ' + e.val + ' &gt; legjobb = ' + e.old +
            ', ezért legjobb ← ' + e.val + ' (tárgyak: ' + bestItems(id).join(', ') + '). Ez az új alsó korlát az optimumra: ' +
            'innentől minden ' + e.val + '-nél nem nagyobb korlátú részfát levágunk.',
          vars: vars({ i: e.i, 'é': e.val, s: e.wt }), stats: st() });
      }
    });

    /* --- vége --- */
    cur = null;
    finalPath = {};
    if (bestId) for (var k = 1; k <= bestId.length; k++) finalPath[bestId.slice(0, k)] = 1;
    var bi = bestItems(bestId), wsum = 0;
    bi.forEach(function (j) { wsum += sorted[j - 1].w; });
    var greedy = 0, gc = W;
    sorted.forEach(function (it) { if (it.w <= gc) { greedy += it.v; gc -= it.w; } });
    var origList = bi.map(function (j) { return sorted[j - 1].o; }).sort(function (a, b) { return a - b; });
    var fmsg = '<span class="ok">A keresés véget ért. Optimum: ' + best + '</span>' +
      (bi.length ? ' (súly ' + wsum + ' ≤ ' + W + '): a rendezett sorrend szerinti ' + joinHu(bi.map(function (j) { return j + '.'; })) + ' tárgy' +
        (already ? '' : ' (eredeti sorszámmal: ' + joinHu(origList.map(function (j) { return j + '.'; })) + ')') : ' (egyetlen tárgy sem fér be)') +
      '. Vizsgált csúcsok: ' + stats.nodes + ' a teljes keresőfa 2<sup>' + (n + 1) + '</sup> − 1 = ' + full + ' csúcsából; ' +
      stats.cut + ' vágás korláttal, ' + stats.heavy + ' túl nehéz ág. ' +
      (greedy < best ? 'Összehasonlításul: a mohó (v/w szerinti, törtrész nélküli) megoldás csak ' + greedy + ' lenne.' :
        'A mohó (v/w szerinti, törtrész nélküli) megoldás itt szintén ' + greedy + ' lenne.');
    R.frame({ scene: sc(bestId ? decOf(bestId) : [], null, null), line: null, msg: fmsg, vars: vars({ 'vizsgált csúcsok': stats.nodes }), stats: st() });
  }
};

export const lefogoHalmaz = {
  title: 'Lefogó csúcshalmaz',
  layout: 'wide',
  intro: '<p>Az éleket a megadott sorrendben vizsgáljuk. Ha egy él egyik végpontja sincs még C-ben, az él bekerül a párosításba (M, vastag zöld), ' +
    'és mindkét végpontja C-be (zöld csúcsok). A végén kimerítő kereséssel kiszámoljuk τ(G)-t is, hogy lássuk a tényleges arányt.</p>',
  code: VC_CODE,
  scenarios: VC_SCEN,
  inputs: [{ key: 'E', label: 'Élek (például a-b, b-c, c-d)', type: 'text', wide: true, parse: vcParse }],
  inputHelp: 'Irányítatlan élek vesszővel elválasztva, legfeljebb 9 csúcs és 24 él. Az élek sorrendje számít: ebben a sorrendben vizsgáljuk őket. ' +
    'Saját bemenetnél a csúcsok körben helyezkednek el.',
  validate: function (p) {
    var g = U.parseEdges(p.E);
    if (g.nodes.length > 9) throw new Error('Legfeljebb 9 csúcs legyen.');
    if (g.edges.length > 24) throw new Error('Legfeljebb 24 él legyen.');
    var seen = {};
    g.edges.forEach(function (e) {
      if (e.u === e.v) throw new Error('Hurokél nem lehet: ' + e.u + '-' + e.v + '.');
      var k = [e.u, e.v].sort().join('|');
      if (seen[k]) throw new Error('Ismétlődő él: ' + e.u + '-' + e.v + '.');
      seen[k] = 1;
    });
  },
  legend: [
    { s: 'active', label: 'vizsgált él' }, { s: 'cmp', label: 'vizsgált, még fedetlen végpont' }, { s: 'ok', label: 'C-beli csúcs' },
    { s: 'match', label: 'M-beli (független) él' }, { s: 'dim', label: 'kihagyott (már lefogott) él' }, { s: 'pivot', label: 'optimális lefogó halmaz' }
  ],
  notes: '<p>Az algoritmus egyetlen menetben O(n + e) lépés. A kapott M tartalmazásra nézve maximális párosítás: minden kihagyott élnek van C-beli végpontja, ' +
    'ezért egyetlen él sem vehető hozzá M-hez. Az optimum (τ) kiszámítása itt csak szemléltetés: 2<sup>n</sup> részhalmaz kipróbálása, ami exponenciális.</p>',
  run: function (p, R) {
    var g = U.parseEdges(p.E);
    var V = g.nodes, E = g.edges.map(function (e, i) {
      var nm = (/[^\d]/.test(e.u) && /[^\d]/.test(e.v)) ? e.u + e.v : e.u + '–' + e.v;   // ab, a1b1; számoknál c–1
      return { u: e.u, v: e.v, k: 'e' + i, nm: nm };
    });
    var pos = p.pos || U.circle(V, 180, 150, 140);
    var inC = {}, M = [], estate = {}, examined = 0;
    function graph(id, title, nodeS, edgeS) {
      return { type: 'graph', id: id, title: title, w: 1,
        nodes: V.map(function (v) { return { id: v, label: v, x: pos[v].x, y: pos[v].y, s: nodeS[v] || null }; }),
        edges: E.map(function (e) { return { u: e.u, v: e.v, k: e.k, s: edgeS[e.k] || null }; }) };
    }
    function lists() {
      return [
        { type: 'list', id: 'LM', title: 'M (független élek)', br: true, items: M.map(function (e) { return { v: e.nm, k: e.k, s: 'ok' }; }), empty: '∅' },
        { type: 'list', id: 'LC', title: 'C (lefogó halmaz)', items: V.filter(function (v) { return inC[v]; }).map(function (v) { return { v: v, k: v, s: 'ok' }; }), empty: '∅' }
      ];
    }
    function nodeStates(extra) {
      var s = {};
      V.forEach(function (v) { if (inC[v]) s[v] = 'ok'; });
      Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
      return s;
    }
    function edgeStates(extra) {
      var s = {};
      Object.keys(estate).forEach(function (k) { s[k] = estate[k]; });
      Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
      return s;
    }
    function scene(ns, es, extra) {
      var sc = [graph('G', 'G: az algoritmus futása', ns, es)];
      if (extra) sc.push(extra);
      return sc.concat(lists());
    }
    function setStr(list) { return list.length ? '{' + list.join(', ') + '}' : '∅'; }
    function cList() { return V.filter(function (v) { return inC[v]; }); }
    function vars(e) {
      return { 'él': e ? e.nm : '–', M: setStr(M.map(function (x) { return x.nm; })), C: setStr(cList()) };
    }
    function st() { return { 'vizsgált élek': examined + ' / ' + E.length, '|M|': M.length, '|C|': cList().length }; }

    R.frame({ scene: scene(nodeStates(), edgeStates()), line: 2,
      msg: 'G: ' + V.length + ' csúcs, ' + E.length + ' él. Kezdetben M = ∅ és C = ∅. Az éleket ebben a sorrendben vizsgáljuk: ' +
        E.map(function (e) { return e.nm; }).join(', ') + '.',
      vars: vars(null), stats: st() });
    E.forEach(function (e) {
      examined++;
      var cu = !!inC[e.u], cv = !!inC[e.v], ns = {};
      if (!cu) ns[e.u] = 'cmp';
      if (!cv) ns[e.v] = 'cmp';
      var es = {}; es[e.k] = 'active';
      var desc = e.u + (cu ? ' ∈ C' : ' ∉ C') + ', ' + e.v + (cv ? ' ∈ C' : ' ∉ C');
      R.frame({ scene: scene(nodeStates(ns), edgeStates(es)), line: [3, 4],
        msg: 'Vizsgáljuk ' + article(e.u) + ' ' + chip(e.nm, 'active') + ' élt: ' + desc + '.', vars: vars(e), stats: st() });
      if (!cu && !cv) {
        M.push(e); inC[e.u] = inC[e.v] = true; estate[e.k] = 'match';
        R.frame({ scene: scene(nodeStates(), edgeStates()), line: [5, 6],
          msg: '<span class="ok">Egyik végpont sincs lefedve</span> → ' + e.nm + ' bekerül M-be (nincs közös végpontja a korábbi M-élekkel), ' +
            'és C ← C ∪ {' + e.u + ', ' + e.v + '}. Most |M| = ' + M.length + ', |C| = ' + cList().length + '.',
          vars: vars(e), stats: st() });
      } else {
        estate[e.k] = 'dim';
        var who = cu && cv ? e.u + ' és ' + e.v + ' is' : (cu ? e.u : e.v);
        R.frame({ scene: scene(nodeStates(), edgeStates()), line: 7,
          msg: e.nm + ' már le van fogva (' + who + ' C-ben van), ezért kihagyjuk. M-hez sem vehetnénk hozzá, mert közös végpontja van egy M-éllel.',
          vars: vars(e), stats: st() });
      }
    });
    // C lefogó
    var allEs = {}; E.forEach(function (e) { allEs[e.k] = estate[e.k] === 'match' ? 'match' : null; });
    R.frame({ scene: scene(nodeStates(), allEs), line: 8,
      msg: '<span class="ok">Kész: C = ' + setStr(cList()) + '.</span> C lefogó: minden élnek van C-beli végpontja (a kihagyott éleknek is, ezért hagytuk ki őket). ' +
        '|C| = 2|M| = 2 · ' + M.length + ' = ' + cList().length + '. M tartalmazásra nézve maximális párosítás.',
      vars: vars(null), stats: st() });
    // kimerítő keresés: τ(G)
    var n = V.length, bestMask = -1, bestCnt = Infinity;
    for (var mask = 0; mask < (1 << n); mask++) {
      var cnt = 0; for (var i = 0; i < n; i++) if (mask >> i & 1) cnt++;
      if (cnt >= bestCnt) continue;
      var ok = E.every(function (e) { return (mask >> V.indexOf(e.u) & 1) || (mask >> V.indexOf(e.v) & 1); });
      if (ok) { bestCnt = cnt; bestMask = mask; }
    }
    var opt = V.filter(function (v, i) { return bestMask >> i & 1; });
    var optS = {}; opt.forEach(function (v) { optS[v] = 'pivot'; });
    var g2 = graph('G2', 'Optimális lefogó halmaz: τ(G) = ' + bestCnt, optS, allEs);
    R.frame({ scene: scene(nodeStates(), allEs, g2), line: 8,
      msg: 'Kimerítő kereséssel (2<sup>' + n + '</sup> = ' + (1 << n) + ' részhalmaz) τ(G) = ' + chip(bestCnt, 'pivot') + ', például ' + setStr(opt) + ' (lila). ' +
        'A jobb oldalon az M-élek is látszanak: mindegyiknek van végpontja az optimális halmazban, és ezek különbözők, ezért τ(G) ≥ |M| = ' + M.length + '.',
      vars: vars(null), stats: st() });
    var ratio = cList().length / bestCnt;
    R.frame({ scene: scene(nodeStates(), allEs, g2), line: 8,
      msg: '<b>Arány:</b> |C| / τ(G) = ' + cList().length + ' / ' + bestCnt + ' = ' + fnum(ratio) + (ratio > 2 - EPS ? ' — ez a legrosszabb eset: pontosan 2.' :
        ratio < 1 + EPS ? ' — itt az algoritmus optimális megoldást adott.' : ' ≤ 2.') +
        ' A tétel szerint mindig |C| = 2|M| ≤ 2τ(G).',
      vars: vars(null), stats: { 'vizsgált élek': examined + ' / ' + E.length, '|M|': M.length, '|C|': cList().length, 'τ(G)': bestCnt, 'arány': fnum(ratio) } });
  }
};

export const ladapakolas = {
  title: 'Ládapakolás (NF, FF, FFD)',
  layout: 'wide',
  intro: '<p>A bal szélen a soron következő tárgy, mellette a ládák (kapacitás 1, a tárgyak magassága arányos a méretükkel). ' +
    'Sárga keret: ebbe a ládába próbáljuk, piros: nem fér bele, zöld: ide került. NF-nél a már elhagyott ládák szürkék (többé nem nézzük őket).</p>',
  code: BIN_CODE,
  scenarios: [
    { name: 'NF – vegyes lista', params: { a: BIN_L1, alg: 'NF' } },
    { name: 'FF – ugyanaz', params: { a: BIN_L1, alg: 'FF' } },
    { name: 'FFD – ugyanaz (optimális)', params: { a: BIN_L1, alg: 'FFD' } },
    { name: 'NF rossz esete (0,5; 0,05; …)', params: { a: BIN_NFBAD, alg: 'NF' } },
    { name: 'Ugyanez FF-fel', params: { a: BIN_NFBAD, alg: 'FF' } },
    { name: 'FFD optimális, FF nem (FF)', params: { a: BIN_L3, alg: 'FF' } },
    { name: 'FFD optimális, FF nem (FFD)', params: { a: BIN_L3, alg: 'FFD' } },
    { name: 'FFD sem mindig optimális', params: { a: BIN_L4, alg: 'FFD' } }
  ],
  inputs: [
    { key: 'a', label: 'Tárgyméretek (0 < a ≤ 1)', type: 'text', wide: true, placeholder: '0,5; 0,7; 0,5; 0,2',
      parse: binParse, format: function (v) { return (v || []).map(function (x) { return String(x).replace('.', ','); }).join('; '); } },
    { key: 'alg', label: 'Módszer', type: 'select', options: [{ value: 'NF', label: 'Next Fit (NF)' }, { value: 'FF', label: 'First Fit (FF)' }, { value: 'FFD', label: 'First Fit Decreasing (FFD)' }] }
  ],
  inputHelp: 'Legfeljebb 20 tárgy, legfeljebb 3 tizedesjegy. Elválasztó: pontosvessző (tizedesvesszővel: 0,5; 0,3) vagy vessző/szóköz (tizedesponttal: 0.5, 0.3).',
  validate: function (p) {
    if (p.a.length > 20) throw new Error('Legfeljebb 20 tárgy legyen.');
    p.a.forEach(function (x) {
      if (!(x > 0 && x <= 1)) throw new Error('Minden méret 0 és 1 közé essen (0 < a ≤ 1): ' + String(x).replace('.', ',') + '.');
      if (Math.abs(x * 1000 - Math.round(x * 1000)) > 1e-6) throw new Error('Legfeljebb 3 tizedesjegy legyen: ' + String(x).replace('.', ',') + '.');
    });
    if (['NF', 'FF', 'FFD'].indexOf(p.alg) < 0) throw new Error('A módszer NF, FF vagy FFD lehet.');
  },
  legend: [
    { s: 'new', label: 'soron következő tárgy' }, { s: 'cmp', label: 'vizsgált láda' }, { s: 'bad', label: 'nem fér bele' },
    { s: 'ok', label: 'ide került' }, { s: 'dim', label: 'NF: lezárt láda' }
  ],
  notes: '<p><b>Lépésszám:</b> NF O(n) (tárgyanként egy próba). FF egyszerűen O(n · k) ≤ O(n<sup>2</sup>) (okos adatszerkezettel O(n log n)), FFD ugyanez + rendezés.</p>' +
    '<p>Az „OPT” értéket a végén kimerítő kereséssel számoljuk ki – ez csak a szemléltetéshez kell, exponenciális idejű.</p>',
  run: function (p, R) {
    var alg = p.alg;
    var list = p.a.map(function (x, i) { return { u: Math.round(x * 1000), k: 'i' + i, o: i + 1 }; });
    var n = list.length;
    var sumU = list.reduce(function (s, it) { return s + it.u; }, 0);
    var lower = Math.ceil(sumU / 1000 - EPS);
    var opt = binOpt(list.map(function (it) { return it.u; }));
    var bins = [];         // [{items:[it], sum}]
    var tests = 0;
    function lab(u) { return fnum(u / 1000, 3); }
    function scene(o) {
      o = o || {};
      var bs = bins.map(function (b, j) {
        var s = null;
        if (alg === 'NF' && j < bins.length - 1) s = 'dim';
        if (o.test === j) s = o.testS;
        return { items: b.items.map(function (it) { return { size: it.u / 1000, label: lab(it.u), k: it.k, s: it.k === o.hot ? 'new' : 'active' }; }), s: s, label: (j + 1) + '. láda' };
      });
      var pending = o.pend ? [{ size: o.pend.u / 1000, label: lab(o.pend.u), k: o.pend.k, s: 'new' }] : [];
      var arr = list.map(function (it, i) {
        var s = null;
        if (i < o.done) s = 'done';
        if (i === o.cur) s = 'new';
        return { v: lab(it.u), k: it.k, s: s, sub: alg === 'FFD' && o.sorted ? '#' + it.o : undefined };
      });
      return [
        { type: 'bins', id: 'L', title: alg + ': ládák (kapacitás 1)', bins: bs, pending: pending, pendingLabel: 'következő' },
        { type: 'array', id: 'A', title: alg === 'FFD' ? (o.sorted ? 'Tárgyak csökkenő sorrendben (alul: eredeti sorszám)' : 'Tárgyak (eredeti sorrend)') : 'Tárgyak (feldolgozási sorrend)',
          br: true, items: arr, ptrs: (o.cur !== undefined && o.cur !== null) ? [{ i: o.cur + 1, label: 'i' }] : [], cellW: 50, cellH: 34, fontSize: 15 }
      ];
    }
    function vars(i, j) {
      var v = { 'módszer': alg, i: i === null ? '–' : i + 1, j: j === null || j === undefined ? '–' : j + 1, k: bins.length };
      v['ládák tartalma'] = bins.length ? bins.map(function (b) { return lab(b.sum); }) : '–';
      return v;
    }
    function st() { return { 'ládák száma': bins.length, '⌈∑aᵢ⌉': lower, 'ládapróbák': tests }; }

    R.frame({ scene: scene({ done: 0 }), line: 1,
      msg: n + ' tárgy, ∑ a<sub>i</sub> = ' + lab(sumU) + ', ezért az alsó becslés: OPT ≥ ⌈' + lab(sumU) + '⌉ = ' + chip(lower, 'pivot') + '. Módszer: ' +
        (alg === 'NF' ? 'Next Fit – mindig csak az utolsó ládát nézzük.' : alg === 'FF' ? 'First Fit – az első ládába, amelybe belefér.' : 'First Fit Decreasing – csökkenő sorrend, aztán First Fit.'),
      vars: vars(null, null), stats: st() });
    var sortedFlag = false;
    if (alg === 'FFD') {
      list.sort(function (x, y) { return (y.u - x.u) || (x.o - y.o); });
      sortedFlag = true;
      R.frame({ scene: scene({ done: 0, sorted: true }), line: 2,
        msg: 'FFD: a tárgyakat méret szerint csökkenő sorrendbe rendezzük: ' + list.map(function (it) { return lab(it.u); }).join('; ') +
          '. A nagy tárgyakat előre véve a kicsik a végén kitöltik a réseket.',
        vars: vars(null, null), stats: st() });
    }
    R.frame({ scene: scene({ done: 0, sorted: sortedFlag }), line: 3, msg: 'k ← 0: még nincs megnyitott láda.', vars: vars(null, null), stats: st() });
    list.forEach(function (it, i) {
      var cands = [];
      if (alg === 'NF') { if (bins.length) cands = [bins.length - 1]; }
      else for (var j0 = 0; j0 < bins.length; j0++) cands.push(j0);
      R.frame({ scene: scene({ done: i, cur: i, pend: it, sorted: sortedFlag }), line: [4, alg === 'NF' ? 5 : 6],
        msg: 'Következő tárgy: a[' + (i + 1) + '] = ' + chip(lab(it.u), 'new') + '. ' +
          (cands.length ? (alg === 'NF' ? 'NF: csak az utolsó, ' + bins.length + '. ládát nézzük.' : 'A ládákat sorban nézzük: 1.' + (bins.length > 1 ? '–' + bins.length + '.' : '') + ' láda.') : 'Még nincs láda.'),
        vars: vars(i, null), stats: st() });
      var placed = -1;
      for (var c = 0; c < cands.length; c++) {
        var j = cands[c], b = bins[j];
        tests++;
        if (b.sum + it.u <= 1000) {
          R.frame({ scene: scene({ done: i, cur: i, pend: it, test: j, testS: 'cmp', sorted: sortedFlag }), line: 8,
            msg: (j + 1) + '. láda: ' + lab(b.sum) + ' + ' + lab(it.u) + ' = ' + lab(b.sum + it.u) + ' ≤ 1, <span class="ok">belefér.</span>',
            vars: vars(i, j), stats: st() });
          b.items.push(it); b.sum += it.u; placed = j;
          R.frame({ scene: scene({ done: i + 1, cur: i, test: j, testS: 'ok', hot: it.k, sorted: sortedFlag }), line: 9,
            msg: 'a[' + (i + 1) + '] = ' + lab(it.u) + ' ' + article(j + 1) + ' ' + (j + 1) + '. ládába kerül (új tartalom: ' + lab(b.sum) + ').',
            vars: vars(i, j), stats: st() });
          break;
        } else {
          R.frame({ scene: scene({ done: i, cur: i, pend: it, test: j, testS: 'bad', sorted: sortedFlag }), line: 8,
            msg: (j + 1) + '. láda: ' + lab(b.sum) + ' + ' + lab(it.u) + ' = ' + lab(b.sum + it.u) + ' &gt; 1, <span class="bad">nem fér bele.</span>' +
              (alg === 'NF' ? ' NF ilyenkor lezárja ezt a ládát (többé nem nézi).' : c + 1 < cands.length ? ' Jöhet a következő láda.' : ''),
            vars: vars(i, j), stats: st() });
        }
      }
      if (placed < 0) {
        bins.push({ items: [it], sum: it.u });
        R.frame({ scene: scene({ done: i + 1, cur: i, test: bins.length - 1, testS: 'ok', hot: it.k, sorted: sortedFlag }), line: 10,
          msg: (cands.length ? (alg === 'NF' ? 'Az utolsó ládába nem fért' : 'Egyik ládába sem fért') + ', ezért' : 'Nincs még láda, ezért') +
            ' új ládát nyitunk: k ← ' + bins.length + ', és a[' + (i + 1) + '] = ' + lab(it.u) + ' ide kerül.',
          vars: vars(i, bins.length - 1), stats: st() });
      }
    });
    var k = bins.length;
    var extra = '';
    if (alg === 'NF' && k > 1) {
      var pairs = [];
      for (var q = 0; q + 1 < k; q++) pairs.push(lab(bins[q].sum + bins[q + 1].sum));
      extra = ' NF-elemzés: a szomszédos ládapárok összege mind &gt; 1 (' + pairs.join('; ') + '), ezért ∑ a<sub>i</sub> &gt; ⌊k/2⌋ = ' + Math.floor(k / 2) + '.';
    } else if (alg !== 'NF') {
      var half = bins.filter(function (b) { return b.sum <= 500; }).length;
      extra = ' FF-elemzés: legfeljebb félig teli láda ' + half + ' darab (mindig ≤ 1).';
    }
    var optTxt;
    if (opt === null) optTxt = ', a pontos optimumot itt nem számoljuk ki (a kimerítő keresés túl hosszú lenne); ' + alg + ' / ⌈∑ a<sub>i</sub>⌉ = ' + k + ' / ' + lower + '.';
    else optTxt = ', a tényleges optimum (kimerítő kereséssel) OPT = ' + opt +
      (k === opt ? ', tehát ' + alg + ' itt <b>optimális</b>.' : ', tehát ' + alg + ' / OPT = ' + k + ' / ' + opt + ' = ' + fnum(k / opt) + '.');
    R.frame({ scene: scene({ done: n, sorted: sortedFlag }), line: 11,
      msg: '<span class="ok">Kész: ' + alg + ' = ' + k + ' láda.</span> Alsó becslés ⌈∑ a<sub>i</sub>⌉ = ' + lower + optTxt + extra,
      vars: vars(null, null), stats: { 'ládák száma': k, '⌈∑aᵢ⌉': lower, 'OPT': opt === null ? '?' : opt, 'ládapróbák': tests } });
  }
};

export const metrikusTsp = {
  title: 'Metrikus TSP feszítőfa-duplázással',
  layout: 'wide',
  intro: '<p>Síkbeli pontok, a súly az euklideszi távolság (így teljesül a háromszög-egyenlőtlenség). A teljes gráf éleit nem rajzoljuk ki. ' +
    '1. fázis: Kruskal (zöld fa-élek). 2. fázis: mélységi körbejárás A-ból (az élek mellett a séta lépésszámai). 3. fázis: rövidítés preorder sorrendben ' +
    '(türkiz körút). Végül összevetjük a kimerítő kereséssel kapott optimummal.</p>',
  code: TSP_CODE,
  scenarios: [
    { name: '6 pont', params: { pts: [[6, 5], [1, 2], [5, 0], [8, 2], [2, 6], [8, 4]] } },
    { name: '7 pont', params: { pts: [[2, 6], [0, 1], [7, 4], [0, 6], [5, 0], [0, 4], [4, 6]] } },
    { name: 'Pontok egy körön (optimális)', params: { pts: TSP_CIRCLE } },
    { name: '8 pont (sok elvetett él)', params: { pts: [[1, 3], [0, 1], [2, 0], [4, 2], [8, 5], [8, 0], [6, 0], [3, 6]] } }
  ],
  inputs: [{ key: 'pts', label: 'Pontok (x, y; x, y; …)', type: 'text', wide: true, placeholder: '1, 1; 4, 0; 6, 3; 3, 4',
    parse: tspParse,
    format: function (v) { return (v || []).map(function (q) { return q[0] + ', ' + q[1]; }).join('; '); } }],
  inputHelp: '3–8 különböző pont; a pontokat pontosvessző választja el, a koordinátákat vessző (tizedesjegyhez pontot használj: 2.5, 3). Az első pont (A) a gyökér.',
  validate: function (p) {
    if (p.pts.length < 3 || p.pts.length > 8) throw new Error('3 és 8 közötti számú pont legyen.');
    var seen = {};
    p.pts.forEach(function (q) {
      if (Math.abs(q[0]) > 1000 || Math.abs(q[1]) > 1000) throw new Error('A koordináták abszolút értéke legfeljebb 1000 legyen.');
      var k = q[0] + '|' + q[1];
      if (seen[k]) throw new Error('Ismétlődő pont: (' + q[0] + ', ' + q[1] + ').');
      seen[k] = 1;
    });
  },
  legend: [
    { s: 'active', label: 'vizsgált él / aktuális lépés' }, { s: 'tree', label: 'feszítőfa-él' }, { s: 'bad', label: 'kört zárna' },
    { s: 'visit', label: 'egyszer bejárt fa-él' }, { s: 'done', label: 'kétszer bejárt fa-él' }, { s: 'path', label: 'körút éle' }, { s: 'ok', label: 'optimális körút' }
  ],
  notes: '<p><b>Lépésszám:</b> Kruskal O(n<sup>2</sup> log n) a teljes gráfon, a bejárás és a rövidítés O(n). Az optimum kiszámítása kimerítő kereséssel ' +
    '((n − 1)!/2 körút) itt csak az összehasonlításhoz kell.</p>' +
    '<p>A becslések láncolata: w(T) ≤ OPT ≤ körút ≤ 2w(T) ≤ 2 · OPT. Ha a pontok egy körön vannak (konvex helyzet), a feszítőfa egy út, ' +
    'és ha a gyökér az út végpontja, a preorder pont a kör menti sorrend, ami optimális.</p>',
  run: function (p, R) {
    var P = p.pts, n = P.length;
    var names = 'ABCDEFGH'.split('').slice(0, n);
    var d = function (i, j) { var dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1]; return Math.sqrt(dx * dx + dy * dy); };
    // elhelyezés
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    P.forEach(function (q) { minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]); minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]); });
    var sx = 340 / ((maxX - minX) || 1), sy = 250 / ((maxY - minY) || 1), s = Math.min(sx, sy, 48);
    var pos = P.map(function (q) { return { x: Math.round((q[0] - minX) * s), y: Math.round((maxY - q[1]) * s) }; });
    var key = function (i, j) { return i < j ? names[i] + names[j] : names[j] + names[i]; };
    // élek
    var E = [];
    for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) E.push({ i: i, j: j, w: d(i, j) });
    E.sort(function (a, b) { return (a.w - b.w) || (a.i - b.i) || (a.j - b.j); });

    var treeE = {};        // kulcs -> true
    var edgeLab = {};      // kulcs -> szöveg (lépésszámok)
    var edgeSt = {};       // kulcs -> állapot a 2. fázisban
    var tour = [], tourE = [];
    var phase = 1;
    var wT = 0, walkCost = 0, tourCost = 0;
    var walk = [];
    var walkStates = [];

    function nodesFor(o) {
      return names.map(function (nm, idx) {
        var st = null;
        if (o.ns && o.ns[idx]) st = o.ns[idx];
        return { id: nm, label: nm, x: pos[idx].x, y: pos[idx].y, s: st, sub: o.sub ? o.sub[idx] : undefined, subPos: 'b' };
      });
    }
    function gMain(o) {
      o = o || {};
      var edges = [];
      Object.keys(treeE).forEach(function (k) {
        var e = treeE[k];
        var st = phase === 1 ? 'tree' : phase === 2 ? (edgeSt[k] || null) : 'dim';
        var ed = { u: names[e.i], v: names[e.j], k: 't' + k, s: st };
        if (phase === 1) ed.w = fnum(e.w);
        else if (phase === 2 && edgeLab[k]) ed.label = edgeLab[k];
        edges.push(ed);
      });
      tourE.forEach(function (te, ti) {
        edges.push({ u: names[te[0]], v: names[te[1]], k: 'c' + ti, s: 'path', w: fnum(d(te[0], te[1])) });
      });
      if (o.extra) edges.push(o.extra);
      return { type: 'graph', id: 'G', title: o.title || 'Pontok a síkon', nodes: nodesFor(o), edges: edges, marks: o.marks || [], w: 1 };
    }
    function lists() {
      return [
        { type: 'list', id: 'W', title: 'Séta (mélységi körbejárás)', br: true, cellW: 28, cellH: 28, fontSize: 15,
          items: walk.map(function (v, q) { return { v: names[v], k: 'w' + q, s: walkStates[q] || null }; }), empty: '–' },
        { type: 'list', id: 'K', title: 'Körút', cellW: 28, cellH: 28, fontSize: 15,
          items: tour.map(function (v, q) { return { v: names[v], k: 'k' + q, s: 'path' }; }), empty: '–' }
      ];
    }
    function scene(o, extraPanel) {
      var sc = [gMain(o)];
      if (extraPanel) sc.push(extraPanel);
      return sc.concat(lists());
    }
    function st(extra) {
      var o = { 'fázis': phase, 'w(T)': fnum(wT) };
      if (phase >= 2) o['séta'] = fnum(walkCost);
      if (phase >= 3) o['körút'] = fnum(tourCost);
      Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; });
      return o;
    }

    /* ---- 1. fázis: Kruskal ---- */
    var comp = names.map(function (_, q) { return q; });
    var compName = function (c) { return '{' + names.filter(function (_, q) { return comp[q] === c; }).join(', ') + '}'; };
    R.frame({ scene: scene({}), line: [2, 3],
      msg: n + ' pont, a teljes gráfnak ' + E.length + ' éle van, a súly az euklideszi távolság. 1. fázis: Kruskal-algoritmus – az éleket súly szerint növekvően vesszük sorra, ' +
        'és bevesszük azt, amelyik nem zár kört.',
      vars: { 'él': '–', 'T élei': 0 }, stats: st() });
    var examined = 0, cnt = 0;
    for (var ei = 0; ei < E.length && cnt < n - 1; ei++) {
      var e = E[ei], a = comp[e.i], b = comp[e.j];
      examined++;
      var nm = names[e.i] + names[e.j];
      if (a !== b) {
        var before = compName(a) + ' és ' + compName(b);
        treeE[key(e.i, e.j)] = e; wT += e.w; cnt++;
        comp = comp.map(function (c) { return c === b ? a : c; });
        var ns = {}; ns[e.i] = 'active'; ns[e.j] = 'active';
        R.frame({ scene: scene({ ns: ns }), line: [4, 5],
          msg: examined + '. legkisebb él: ' + chip(nm + ' = ' + fnum(e.w), 'tree') + '. Végpontjai különböző komponensben vannak (' + before + '), ' +
            '<span class="ok">bevesszük T-be</span>. w(T) = ' + fnum(wT) + (cnt === n - 1 ? '. Megvan mind az n − 1 = ' + (n - 1) + ' fa-él.' : '.'),
          vars: { 'él': nm, 'w(uv)': fnum(e.w), 'T élei': cnt }, stats: st({ 'vizsgált élek': examined }) });
      } else {
        var ns2 = {}; ns2[e.i] = 'cmp'; ns2[e.j] = 'cmp';
        R.frame({ scene: scene({ ns: ns2, extra: { u: names[e.i], v: names[e.j], k: 'x' + nm, s: 'bad', w: fnum(e.w) } }), line: [4, 6],
          msg: examined + '. legkisebb él: ' + chip(nm + ' = ' + fnum(e.w), 'bad') + '. ' + names[e.i] + ' és ' + names[e.j] + ' már ugyanabban a komponensben van (' +
            compName(a) + '), ezért <span class="bad">kört zárna, kihagyjuk</span>.',
          vars: { 'él': nm, 'w(uv)': fnum(e.w), 'T élei': cnt }, stats: st({ 'vizsgált élek': examined }) });
      }
    }
    R.frame({ scene: scene({ title: 'Minimális feszítőfa T, w(T) = ' + fnum(wT) }), line: 3,
      msg: '<span class="ok">A feszítőfa kész: w(T) = ' + fnum(wT) + '.</span> Mivel egy optimális körútból egy élt elhagyva feszítőfát (Hamilton-utat) kapunk, ' +
        '<b>w(T) ≤ OPT</b>. (' + examined + ' élt vizsgáltunk a ' + E.length + '-ből.)',
      vars: { 'T élei': n - 1, 'w(T)': fnum(wT) }, stats: st({ 'vizsgált élek': examined }) });

    /* ---- 2. fázis: mélységi körbejárás ---- */
    phase = 2;
    var adj = names.map(function () { return []; });
    Object.keys(treeE).forEach(function (k) { var t = treeE[k]; adj[t.i].push(t.j); adj[t.j].push(t.i); });
    adj.forEach(function (l) { l.sort(function (x, y) { return x - y; }); });
    var steps = [];  // [{from, to, down}]
    var walkSeq = [0];
    (function dfs(v, par) {
      adj[v].forEach(function (u) {
        if (u === par) return;
        steps.push({ from: v, to: u, down: true }); walkSeq.push(u);
        dfs(u, v);
        steps.push({ from: u, to: v, down: false }); walkSeq.push(v);
      });
    })(0, -1);
    walk = [0]; walkStates = ['active'];
    var pre = [], seenPre = {};
    walkSeq.forEach(function (v) { if (!seenPre[v]) { seenPre[v] = 1; pre.push(v); } });
    var preNo = {}; pre.forEach(function (v, q) { preNo[v] = q + 1; });
    R.frame({ scene: scene({ title: 'Mélységi körbejárás', marks: [{ node: 'A', label: 'séta' }] }), line: [7, 8],
      msg: '2. fázis: a fát mélységi bejárással járjuk körbe A-ból (a szomszédokat betűrendben). Minden fa-élen egyszer lefelé, egyszer visszafelé megyünk át, ' +
        'így a séta költsége 2w(T) = ' + fnum(2 * wT) + ' lesz.',
      vars: { 'hely': 'A', 'lépés': 0, 'séta költsége': 0 }, stats: st() });
    steps.forEach(function (stp, q) {
      var k = key(stp.from, stp.to), w = d(stp.from, stp.to);
      walkCost += w;
      edgeLab[k] = edgeLab[k] ? edgeLab[k] + ', ' + (q + 1) : String(q + 1);
      Object.keys(edgeSt).forEach(function (kk) { if (edgeSt[kk] === 'active') edgeSt[kk] = edgeLab[kk].indexOf(',') >= 0 ? 'done' : 'visit'; });
      edgeSt[k] = 'active';
      walk.push(stp.to);
      walkStates = walk.map(function (_, r) { return r === walk.length - 1 ? 'active' : null; });
      var ns = {}; ns[stp.to] = 'active';
      R.frame({ scene: scene({ title: 'Mélységi körbejárás', ns: ns, marks: [{ node: names[stp.to], label: 'séta' }] }), line: 8,
        msg: (q + 1) + '. lépés: ' + names[stp.from] + ' → ' + names[stp.to] + (stp.down ? ' (lefelé, új csúcs)' : ' (visszalépés a szülőbe)') +
          ', w = ' + fnum(w) + '. A séta eddigi költsége ' + fnum(walkCost) + '.',
        vars: { 'hely': names[stp.to], 'lépés': q + 1, 'séta költsége': fnum(walkCost) }, stats: st() });
    });
    Object.keys(edgeSt).forEach(function (kk) { edgeSt[kk] = 'done'; });
    walkStates = walk.map(function () { return null; });
    R.frame({ scene: scene({ title: 'Mélységi körbejárás', sub: names.map(function (_, q) { return '#' + preNo[q]; }) }), line: 8,
      msg: '<span class="ok">A zárt séta kész:</span> ' + walk.map(function (v) { return names[v]; }).join(' ') + '. Minden fa-élen kétszer ment át, költsége ' +
        fnum(walkCost) + ' = 2 · ' + fnum(wT) + ' = 2w(T). A csúcsok alatti szám az első érintés (preorder) sorszáma.',
      vars: { 'séta': walk.map(function (v) { return names[v]; }).join(''), 'séta költsége': fnum(walkCost) }, stats: st() });

    /* ---- 3. fázis: rövidítés ---- */
    phase = 3;
    var inTour = {}, lastPos = 0;
    var preSub = names.map(function (_, q) { return '#' + preNo[q]; });
    walkStates = walk.map(function () { return null; });
    walk.forEach(function (v, q) {
      walkStates[q] = 'active';
      var ns = {};
      if (!inTour[v]) {
        inTour[v] = true;
        var prevV = tour.length ? tour[tour.length - 1] : null;
        tour.push(v);
        var msg;
        if (prevV === null) msg = 'A séta első csúcsa ' + names[v] + ': a körút innen indul.';
        else {
          var w = d(prevV, v);
          tourE.push([prevV, v]); tourCost += w;
          var seg = 0; for (var r = lastPos; r < q; r++) seg += d(walk[r], walk[r + 1]);
          var skipped = walk.slice(lastPos, q + 1).map(function (x) { return names[x]; }).join('→');
          if (q - lastPos === 1) msg = names[v] + ' új csúcs: a körút ' + names[prevV] + names[v] + ' éle egyben fa-él (w = ' + fnum(w) + ').';
          else msg = names[v] + ' új csúcs. <b>Rövidítés:</b> a ' + skipped + ' sétarészlet (' + fnum(seg) + ') helyett közvetlenül ' + names[prevV] + ' → ' + names[v] +
            ' (w = ' + fnum(w) + ' ≤ ' + fnum(seg) + ', a háromszög-egyenlőtlenség miatt).';
        }
        walkStates[q] = 'ok';
        lastPos = q;
        ns[v] = 'active';
        R.frame({ scene: scene({ title: 'Rövidítés: körút preorder sorrendben', ns: ns, sub: preSub }), line: [10, 11],
          msg: msg + ' Körút eddig: ' + tour.map(function (x) { return names[x]; }).join(' ') + ' (' + fnum(tourCost) + ').',
          vars: { 'v': names[v], 'körút': tour.map(function (x) { return names[x]; }).join(''), 'körút költsége': fnum(tourCost) }, stats: st() });
      } else {
        ns[v] = 'cmp';
        walkStates[q] = 'dim';
        R.frame({ scene: scene({ title: 'Rövidítés: körút preorder sorrendben', ns: ns, sub: preSub }), line: [10, 12],
          msg: names[v] + ' már szerepel a körútban, <b>kihagyjuk</b> (ismétlődő csúcs).',
          vars: { 'v': names[v], 'körút': tour.map(function (x) { return names[x]; }).join(''), 'körút költsége': fnum(tourCost) }, stats: st() });
        walkStates[q] = 'dim';
      }
    });
    // bezárás
    var lastV = tour[tour.length - 1];
    var wc = d(lastV, 0);
    tourE.push([lastV, 0]); tourCost += wc;
    var segC = 0; for (var r2 = lastPos; r2 < walk.length - 1; r2++) segC += d(walk[r2], walk[r2 + 1]);
    tour.push(0);
    R.frame({ scene: scene({ title: 'A kapott körút: ' + fnum(tourCost), sub: preSub }), line: 13,
      msg: 'A kört bezárjuk: ' + names[lastV] + ' → A (w = ' + fnum(wc) + (walk.length - 1 - lastPos > 1 ? ' ≤ a séta hátralévő része, ' + fnum(segC) : '') + '). ' +
        '<span class="ok">Körút: ' + tour.map(function (x) { return names[x]; }).join(' ') + ', költsége ' + fnum(tourCost) + ' ≤ 2w(T) = ' + fnum(2 * wT) + '.</span>',
      vars: { 'körút': tour.map(function (x) { return names[x]; }).join(''), 'körút költsége': fnum(tourCost), '2w(T)': fnum(2 * wT) }, stats: st() });

    /* ---- összevetés az optimummal ---- */
    var best = Infinity, bestT = null;
    (function per(cur, used, len) {
      if (len >= best - EPS) return;
      if (cur.length === n) { var L = len + d(cur[n - 1], 0); if (L < best - EPS) { best = L; bestT = cur.slice(); } return; }
      for (var q = 1; q < n; q++) if (!used[q]) { used[q] = 1; cur.push(q); per(cur, used, len + d(cur[cur.length - 2], q)); cur.pop(); used[q] = 0; }
    })([0], {}, 0);
    var optEdges = [];
    for (var q2 = 0; q2 < n; q2++) optEdges.push({ u: names[bestT[q2]], v: names[bestT[(q2 + 1) % n]], k: 'o' + q2, s: 'ok' });
    var g2 = { type: 'graph', id: 'G2', w: 1, title: 'Optimális körút (kimerítő kereséssel): ' + fnum(best),
      nodes: names.map(function (nm, idx) { return { id: nm, label: nm, x: pos[idx].x, y: pos[idx].y }; }), edges: optEdges };
    var ratio = tourCost / best;
    var same = Math.abs(tourCost - best) < 1e-6;
    R.frame({ scene: scene({ title: 'A kapott körút: ' + fnum(tourCost), sub: preSub }, g2), line: 14,
      msg: 'Összevetés: OPT = ' + fnum(best) + ' (' + bestT.map(function (x) { return names[x]; }).join(' ') + ' A). ' +
        'w(T) = ' + fnum(wT) + ' ≤ OPT = ' + fnum(best) + ' ≤ körút = ' + fnum(tourCost) + ' ≤ 2w(T) = ' + fnum(2 * wT) + '. ' +
        (same ? '<span class="ok">Itt a módszer optimális körutat talált.</span>' : 'Arány: ' + fnum(tourCost) + ' / ' + fnum(best) + ' = ' + chip(fnum(ratio, 3), 'pivot') + ' ≤ 2.'),
      vars: { 'w(T)': fnum(wT), 'OPT': fnum(best), 'körút': fnum(tourCost), '2w(T)': fnum(2 * wT), 'arány': fnum(ratio, 3) },
      stats: st({ OPT: fnum(best), 'arány': fnum(ratio, 3) }) });
  }
};
