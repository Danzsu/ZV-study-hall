import { util as U } from './engine.js';

var chip = U.chip;
var esc = U.esc;
var INF = Infinity;
var MAXN = 10;

function ext(a, b) { var o = {}, k; if (a) for (k in a) o[k] = a[k]; if (b) for (k in b) o[k] = b[k]; return o; }

function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

function C(v, s) { return chip(v, s); }

function setS(arr) { return '{' + arr.map(esc).join(', ') + '}'; }

function seqS(arr, sep) { return arr.map(esc).join(sep || ', '); }
var ACC = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ö': 'o~', 'ő': 'o~', 'ú': 'u', 'ü': 'u~', 'ű': 'u~' };

function huKey(s) {
  s = String(s).toLowerCase()
    .replace(/dzs/g, 'd~~').replace(/cs/g, 'c~').replace(/dz/g, 'd~').replace(/gy/g, 'g~')
    .replace(/ly/g, 'l~').replace(/ny/g, 'n~').replace(/sz/g, 's~').replace(/ty/g, 't~').replace(/zs/g, 'z~');
  return s.replace(/[áéíóöőúüű]/g, function (c) { return ACC[c]; });
}

function cmpId(a, b) {
  a = String(a); b = String(b);
  var na = /^\d+$/.test(a), nb = /^\d+$/.test(b);
  if (na && nb) return Number(a) - Number(b);
  if (na !== nb) return na ? -1 : 1;
  var ka = huKey(a), kb = huKey(b);
  if (ka !== kb) return ka < kb ? -1 : 1;
  return a < b ? -1 : (a > b ? 1 : 0);
}

// "A-B, B>C:4, H"  ('-' irányítatlan, '>' irányított él, magában álló név: izolált csúcs)
function parseGraphText(str) {
  var nodes = [], seen = {}, edges = [];
  String(str === undefined || str === null ? '' : str).split(/[,;\n]+/).forEach(function (tok) {
    tok = tok.trim(); if (!tok) return;
    if (/^[^\s:>\-]+$/.test(tok)) { if (!has(seen, tok)) { seen[tok] = 1; nodes.push(tok); } return; }
    var r = U.parseEdges(tok);
    r.nodes.forEach(function (x) { if (!has(seen, x)) { seen[x] = 1; nodes.push(x); } });
    edges.push(r.edges[0]);
  });
  return { nodes: nodes, edges: edges };
}

function makeGraph(str, o) {
  o = o || {};
  var P = parseGraphText(str);
  if (!P.nodes.length) throw new Error('Adj meg legalább egy élt (pl. A-B) vagy egy csúcsot.');
  if (P.nodes.length > MAXN) throw new Error('Legfeljebb ' + MAXN + ' csúcs lehet (most ' + P.nodes.length + ' van), hogy az ábra olvasható maradjon.');
  if (P.edges.length > 30) throw new Error('Legfeljebb 30 él lehet.');
  P.nodes.forEach(function (x) { if (x.length > 12) throw new Error('A csúcsnév legfeljebb 12 karakter lehet: „' + x + '”.'); });
  var nd = 0, nu = 0, nw = 0;
  P.edges.forEach(function (e) { if (e.dir) nd++; else nu++; if (e.w !== null && e.w !== undefined) nw++; });
  if (nd && nu && !o.mixed) throw new Error('Az élek vagy mind irányítatlanok (A-B), vagy mind irányítottak (A>B) legyenek.');
  if (o.need === 'dir' && nu) throw new Error('Ehhez az algoritmushoz irányított élek kellenek (A>B alakban).');
  if (o.need === 'undir' && nd) throw new Error('Ehhez az algoritmushoz irányítatlan élek kellenek (A-B alakban).');
  if (nw && !o.weights) throw new Error('Itt az élek súlyozatlanok: hagyd el a „:súly” részt.');
  if (nw && nw !== P.edges.length) throw new Error('Vagy minden élnek adj súlyt, vagy egyiknek se.');
  var ids = P.nodes.slice().sort(cmpId);
  var G = { ids: ids, n: ids.length, directed: nd > 0, weighted: nw > 0, edges: [], adj: {}, inn: {}, idx: {}, ek: {} };
  ids.forEach(function (v, i) { G.adj[v] = []; G.inn[v] = []; G.idx[v] = i; });
  var pairs = {};
  P.edges.forEach(function (e) {
    var a = e.u, b = e.v;
    if (a === b) throw new Error('Hurokél nem lehet: „' + a + (e.dir ? '>' : '-') + b + '”.');
    if (!e.dir && cmpId(a, b) > 0) { var t = a; a = b; b = t; }
    var k = e.dir ? a + '→' + b : a + '–' + b;
    var pk = cmpId(a, b) < 0 ? a + '|' + b : b + '|' + a;
    var prev = pairs[pk];
    if (prev && (!e.dir || !prev.dir || prev.k === k)) throw new Error('Ismétlődő (többszörös) él: „' + k + '”.');
    var E = { u: a, v: b, w: (e.w === null || e.w === undefined) ? null : e.w, dir: !!e.dir, k: k, bend: 0 };
    if (prev) { prev.bend = 0.2; E.bend = 0.2; }
    pairs[pk] = E;
    G.ek[k] = E; G.edges.push(E);
  });
  G.edges.forEach(function (E) {
    G.adj[E.u].push({ v: E.v, k: E.k, w: E.w });
    G.inn[E.v].push({ v: E.u, k: E.k, w: E.w });
    if (!E.dir) { G.adj[E.v].push({ v: E.u, k: E.k, w: E.w }); G.inn[E.u].push({ v: E.v, k: E.k, w: E.w }); }
  });
  var byV = function (x, y) { return cmpId(x.v, y.v); };
  ids.forEach(function (v) { G.adj[v].sort(byV); G.inn[v].sort(byV); });
  G.sorted = G.edges.slice().sort(function (x, y) { return cmpId(x.u, y.u) || cmpId(x.v, y.v); });
  G.e = G.edges.length;
  G.key = function (a, b) {
    if (has(G.ek, a + '→' + b)) return a + '→' + b;
    var x = cmpId(a, b) < 0 ? a + '–' + b : b + '–' + a;
    return has(G.ek, x) ? x : null;
  };
  return G;
}
/* kézzel elhelyezett elrendezések: a saját bemenet is ezt kapja, ha ugyanazok a csúcsok */
var LAYOUTS = [];

function regSc(scs) { scs.forEach(function (sc) { if (sc.params.pos) LAYOUTS.push({ pos: sc.params.pos, rect: !!sc.params.rect }); }); return scs; }

function graphFor(p, o) {
  var G = makeGraph(p.E, o);
  var lay = null, i;
  var fits = function (pos) { return G.ids.every(function (v) { return has(pos, v); }); };
  if (p.pos && fits(p.pos)) lay = { pos: p.pos, rect: !!p.rect };
  for (i = 0; !lay && i < LAYOUTS.length; i++) {
    if (fits(LAYOUTS[i].pos) && Object.keys(LAYOUTS[i].pos).length <= G.n + 2) lay = LAYOUTS[i];
  }
  G.pos = {}; G.r = {}; G.sp = {};
  if (lay) {
    G.shape = lay.rect ? 'rect' : undefined;
    G.ids.forEach(function (v) { G.pos[v] = { x: lay.pos[v][0], y: lay.pos[v][1] }; G.r[v] = 19; });
  } else {
    var rm = 19;
    G.ids.forEach(function (v) { G.r[v] = Math.max(19, Math.ceil(U.textW(v, 15) / 2 + 8)); rm = Math.max(rm, G.r[v]); });
    var Rr = Math.max(115, Math.ceil(G.n * (2 * rm + 30) / (2 * Math.PI)));
    G.pos = U.circle(G.ids, Rr + rm, Rr + rm, Rr);
  }
  var y0 = INF, y1 = -INF;
  G.ids.forEach(function (v) { y0 = Math.min(y0, G.pos[v].y); y1 = Math.max(y1, G.pos[v].y); });
  G.ids.forEach(function (v) { G.sp[v] = G.pos[v].y > (y0 + y1) / 2 + 4 ? 'b' : 't'; });
  return G;
}

/* gráfpanel az aktuális állapotból */
function gPanel(G, o) {
  o = o || {};
  var ns = o.ns || {}, es = o.es || {}, el = o.el || {}, sub = o.sub || {}, pos = o.pos || G.pos, bold = o.bold || {};
  var edges = [];
  G.edges.forEach(function (E) {
    if (o.only && !o.only[E.k]) return;
    edges.push({ u: E.u, v: E.v, dir: E.dir, k: E.k, s: es[E.k] || null, label: el[E.k] || undefined,
      w: o.showW ? E.w : undefined, bend: (o.bends && has(o.bends, E.k)) ? o.bends[E.k] : E.bend });
  });
  return {
    type: 'graph', id: o.id || 'G', title: o.title || '', directed: G.directed, scale: o.scale,
    nodes: G.ids.map(function (v) {
      var sp = o.subPos ? (typeof o.subPos === 'string' ? o.subPos : o.subPos[v]) : G.sp[v];
      return { id: v, label: v, x: pos[v].x, y: pos[v].y, s: ns[v] || null, sub: has(sub, v) ? sub[v] : '', subPos: sp,
        shape: G.shape, r: G.r[v], bold: !!bold[v] };
    }),
    edges: edges, marks: o.marks || []
  };
}

/* táblázat: soronként egy csúcs */
function vTable(G, id, title, cols, cell, o) {
  o = o || {};
  return { type: 'table', id: id, title: title, colHead: cols, rowHead: G.ids.slice(), br: o.br,
    rows: G.ids.map(function (v) { return cols.map(function (c, j) { return cell(v, j); }); }),
    states: o.states || {}, rowStates: o.rowStates || {}, colStates: o.colStates || {}, cellH: 27, fontSize: 14, minW: o.minW || 32 };
}

function nbrList(G, u) { var a = G.adj[u].map(function (x) { return x.v; }); return a.length ? seqS(a) : '–'; }

function kiSz(G) { return G.directed ? 'ki-szomszéd' : 'szomszéd'; }
var GHELP = 'Élek vesszővel elválasztva: <b>A-B</b> irányítatlan, <b>A&gt;B</b> irányított él. Izolált csúcs: csak a neve (pl. <b>H</b>). ' +
  'Legfeljebb ' + MAXN + ' csúcs; a csúcsnévben ne legyen szóköz, „-”, „&gt;” és „:”. A szomszédokat a program ábécérendben veszi. ' +
  'Ha a csúcsok ugyanazok, mint egy előre megadott esetben, az ábra elrendezése is az lesz, egyébként a csúcsok körben állnak.';
var BFS_CODE = [
  'eljárás BFS(G, s)',
  '  minden v ∈ V :',
  '    d[v] ← ∞; p[v] ← nil',
  '  d[s] ← 0; Q ← {s}   ▷ Q egy sor',
  '  amíg Q ≠ ∅ :',
  '    u ← Kivesz(Q)   ▷ a sor elejéről',
  '    minden v szomszédja u-nak :',
  '      ha d[v] = ∞ akkor   ▷ v még nincs felfedezve',
  '        d[v] ← d[u] + 1; p[v] ← u; Betesz(Q, v)'
];

function bfsRun(p, R) {
  var G = graphFor(p, {});
  var s = String(p.s === undefined || p.s === null ? '' : p.s).trim(), tg = String(p.t === undefined || p.t === null ? '' : p.t).trim();
  if (!has(G.idx, s)) throw new Error('A kezdőcsúcs („' + s + '”) nem csúcsa a gráfnak.');
  if (tg && !has(G.idx, tg)) throw new Error('A célcsúcs („' + tg + '”) nem csúcsa a gráfnak.');
  var d = {}, par = {}, ns = {}, es = {}, Q = [], disc = [], kiv = 0, viz = 0;
  G.ids.forEach(function (v) { d[v] = INF; par[v] = null; });
  var ds = function (v) { return d[v] === INF ? '∞' : String(d[v]); };
  var sz = kiSz(G);
  function layersHTML() {
    var by = [], unr = [];
    disc.forEach(function (v) { (by[d[v]] = by[d[v]] || []).push(v); });
    G.ids.forEach(function (v) { if (d[v] === INF) unr.push(v); });
    var h = '';
    for (var i = 0; i < by.length; i++) h += '<div>L<sub>' + i + '</sub> = ' + setS(by[i] || []) + '</div>';
    if (unr.length) h += '<div class="mut">még d = ∞: ' + setS(unr) + '</div>';
    return h;
  }
  function frame(line, msg, o) {
    o = o || {};
    var sub = {}; G.ids.forEach(function (v) { sub[v] = 'd=' + ds(v); });
    var marks = []; if (o.u) marks.push({ node: o.u, label: 'u' }); if (o.v) marks.push({ node: o.v, label: 'v' });
    var st = {}, rs = {};
    (o.nw || []).forEach(function (v) { st[G.idx[v] + ',0'] = 'new'; st[G.idx[v] + ',1'] = 'new'; });
    if (o.u) rs[G.idx[o.u]] = 'active'; if (o.v) rs[G.idx[o.v]] = 'cmp';
    R.frame({
      scene: [
        gPanel(G, { ns: ext(ns, o.ns), es: o.esAll ? ext(o.esAll, o.es) : ext(es, o.es), sub: sub, marks: marks, title: (G.directed ? 'Irányított gráf' : 'Gráf') + ', s = ' + s }),
        vTable(G, 'T', 'd és p', ['d', 'p'], function (v, j) { return j ? (par[v] === null ? 'nil' : par[v]) : ds(v); }, { states: st, rowStates: rs }),
        { type: 'list', id: 'Q', title: 'Sor (Q)', style: 'queue', br: true, empty: 'üres (∅)',
          items: Q.map(function (v) { return { v: v, k: v, s: v === o.qn ? 'new' : 'visit' }; }) },
        { type: 'text', id: 'L', title: 'Rétegek (szintek)', html: layersHTML() }
      ],
      line: line, msg: msg,
      vars: { s: s, u: o.u || '–', v: o.v || '–', 'd[u]': o.u ? ds(o.u) : '–', 'd[v]': o.v ? ds(o.v) : '–', Q: Q.length ? Q.slice() : '∅' },
      stats: { 'kivett csúcsok': kiv, 'szomszéd-vizsgálatok': viz }
    });
  }
  frame([2, 3], 'Inicializálás: minden v csúcsra d[v] ← ∞ és p[v] ← nil (még egyetlen csúcsot sem fedeztünk fel). A ' + sz + 'okat mindig ábécérendben vesszük.');
  d[s] = 0; Q.push(s); disc.push(s); ns[s] = 'visit';
  frame(4, 'd[' + esc(s) + '] ← 0, és a kezdőcsúcs a sorba kerül: Q = {' + esc(s) + '}. Egymagában ez a 0. réteg (L<sub>0</sub>).', { nw: [s], qn: s });
  while (Q.length) {
    var u = Q.shift(); kiv++; ns[u] = 'active';
    var A = G.adj[u];
    frame([5, 6], 'Q nem üres, ezért kivesszük az elejéről: u ← ' + C(u, 'active') + ' (d[u] = ' + d[u] + '). ' +
      (A.length ? 'Most u ' + sz + 'ait vizsgáljuk (ábécérendben): ' + nbrList(G, u) + '.' : 'u-nak nincs ' + sz + 'ja, így nincs mit vizsgálni.'), { u: u });
    A.forEach(function (a) {
      var v = a.v, es1 = {}; es1[a.k] = 'active'; viz++;
      if (d[v] === INF) {
        frame([7, 8], C(u, 'active') + ' ' + sz + 'ja ' + C(v, 'cmp') + ': d[' + esc(v) + '] = ∞, tehát v még nincs felfedezve.', { u: u, v: v, es: es1 });
        d[v] = d[u] + 1; par[v] = u; Q.push(v); disc.push(v); ns[v] = 'visit'; es[a.k] = 'tree';
        frame(9, 'd[' + esc(v) + '] ← d[u] + 1 = ' + d[v] + ', p[' + esc(v) + '] ← ' + esc(u) + ', és v a sor végére kerül (Q = ' + setS(Q) + '). ' +
          'Az (u, v) él a BFS-fa éle (zöld); v a(z) ' + d[v] + '. rétegbe tartozik.', { u: u, v: v, nw: [v], qn: v });
      } else {
        var why = (v === par[u]) ? 'v az u szülője a BFS-fában' : (Q.indexOf(v) >= 0 ? 'v a sorban vár' : 'v-t már feldolgoztuk');
        frame([7, 8], C(u, 'active') + ' ' + sz + 'ja ' + C(v, 'cmp') + ': d[' + esc(v) + '] = ' + d[v] + ' ≠ ∞, v már fel van fedezve (' + why + '), ezért nem teszünk semmit.', { u: u, v: v, es: es1 });
      }
    });
    ns[u] = 'done';
    frame(7, C(u, 'done') + ' minden ' + sz + 'ját megvizsgáltuk, u feldolgozása kész.' + (Q.length ? ' A sor: ' + setS(Q) + '.' : ''));
  }
  frame(5, 'Q = ∅, a ciklus véget ér: a BFS befejeződött.');
  // BFS-fa és rétegek
  var esF = {}; G.edges.forEach(function (E) { esF[E.k] = es[E.k] === 'tree' ? 'tree' : 'dim'; });
  var reach = G.ids.filter(function (v) { return d[v] !== INF; }), unr = G.ids.filter(function (v) { return d[v] === INF; });
  var mx = 0; reach.forEach(function (v) { mx = Math.max(mx, d[v]); });
  var txt = '<b>Eredmény:</b> a zöld élek a BFS-fát alkotják (gyökere ' + esc(s) + ', és az s-ből elérhető mind a(z) ' + reach.length + ' csúcsot tartalmazza). ' +
    'd[v] = dist(s, v): ' + (mx + 1) + ' réteg, L<sub>0</sub> … L<sub>' + mx + '</sub>. ';
  if (!G.directed) {
    var within = G.edges.filter(function (E) { return d[E.u] !== INF && d[E.u] === d[E.v]; }).map(function (E) { return E.k; });
    txt += 'Irányítatlan gráfban minden él egy rétegen belül vagy két szomszédos réteg között fut (|d[u] − d[v]| ≤ 1)' +
      (within.length ? '; rétegen belüli élek: ' + seqS(within) + ', a többi szomszédos rétegeket köt össze. ' : '; itt minden él szomszédos rétegek között fut. ');
  } else {
    var back = G.edges.filter(function (E) { return d[E.u] !== INF && d[E.v] < d[E.u]; }).map(function (E) { return E.k; });
    txt += 'Irányított gráfban minden (u, v) élre d[v] ≤ d[u] + 1, de egy él visszafelé tetszőlegesen messzire mutathat' + (back.length ? ' (itt: ' + seqS(back) + ')' : '') + '. ';
  }
  if (unr.length) txt += '<span class="bad">Az s-ből nem elérhető csúcsok (' + seqS(unr) + ') d értéke ∞ maradt, p = nil.</span> ';
  txt += 'Lépésszám: ' + kiv + ' kivétel és ' + viz + ' szomszéd-vizsgálat' + (G.directed ? ' (az elért csúcsok kimenő élei, ≤ e)' : ' (az elért csúcsok fokszámösszege, ≤ 2e)') + ' → O(n + e).';
  frame(null, txt, { esAll: esF });
  // út visszafejtése
  var t = tg;
  if (!t) { t = s; reach.forEach(function (v) { if (d[v] > d[t]) t = v; }); }
  if (t === s) return;
  var pns = {}, pes = {};
  if (d[t] === INF) {
    pns[t] = 'bad';
    frame(null, 'Célcsúcs: ' + C(t, 'bad') + '. d[' + esc(t) + '] = ∞ és p[' + esc(t) + '] = nil: <span class="bad">nincs s–' + esc(t) + ' út</span>, ' + esc(t) + ' nem érhető el s-ből' +
      (G.directed ? ' (irányított úton).' : ' (más komponensben van).') + ' Ezt a BFS a d tömbből O(1) időben megmondja.', { esAll: esF, ns: pns });
    return;
  }
  var x = t, path = [t]; pns[t] = 'path';
  frame(null, 'A legrövidebb s–' + esc(t) + ' utat a p mutatók mentén, <b>visszafelé</b> olvassuk ki. Kezdés: x ← ' + C(t, 'path') + ' (d[' + esc(t) + '] = ' + d[t] + ').', { esAll: esF, ns: ext(pns), vars: null });
  while (par[x] !== null) {
    var y = par[x]; pes[G.key(y, x)] = 'path'; pns[y] = 'path'; path.unshift(y);
    frame(null, 'p[' + esc(x) + '] = ' + C(y, 'path') + ', tehát az út ' + esc(y) + ' → ' + esc(x) + ' éllel folytatódik visszafelé.' + (par[y] === null ? ' p[' + esc(y) + '] = nil: elértük s-t.' : ''),
      { esAll: ext(esF, pes), ns: ext(pns) });
    x = y;
  }
  frame(null, '<span class="ok">Legrövidebb út: ' + seqS(path, ' → ') + '</span>, hossza ' + (path.length - 1) + ' él = d[' + esc(t) + ']. ' +
    'A BFS-fában az s-ből v-be vezető út mindig egy legrövidebb s–v út. Lépésszám: ' + kiv + ' kivétel + ' + viz + ' szomszéd-vizsgálat, O(n + e).', { esAll: ext(esF, pes), ns: ext(pns) });
}

function bfsValidate(p) {
  var G = makeGraph(p.E, {});
  var s = String(p.s || '').trim(), t = String(p.t || '').trim();
  if (!has(G.idx, s)) throw new Error('A kezdőcsúcs („' + s + '”) nem csúcsa a gráfnak.');
  if (t && !has(G.idx, t)) throw new Error('A célcsúcs („' + t + '”) nem csúcsa a gráfnak.');
}
var BFS_SC = regSc([
  { name: 'Irányítatlan, összefüggő gráf (s = S, cél: G)', params: { E: 'S-A, S-B, A-B, A-C, B-C, B-D, C-E, D-E, D-F, E-G, F-G', s: 'S', t: 'G',
    pos: { S: [0, 130], A: [90, 50], B: [90, 210], C: [180, 50], D: [180, 210], E: [270, 50], F: [270, 210], G: [360, 130] } } },
  { name: 'Irányított gráf (H nem érhető el)', params: { E: 'S>A, S>B, A>C, B>A, B>D, C>E, D>E, E>B, E>F, H>C, H>F', s: 'S', t: 'F',
    pos: { S: [0, 130], A: [90, 50], B: [90, 210], C: [180, 50], D: [180, 210], E: [270, 130], F: [360, 210], H: [360, 50] } } },
  { name: 'Nem összefüggő gráf (∞ marad; cél: F)', params: { E: 'S-A, S-B, A-C, B-C, C-D, E-F, E-G, F-G', s: 'S', t: 'F',
    pos: { S: [0, 120], A: [80, 50], B: [80, 190], C: [160, 120], D: [240, 120], E: [320, 50], G: [320, 190], F: [395, 120] } } }
]);
var BIP_CODE = [
  'eljárás PárosE(G)',
  '  minden v ∈ V : d[v] ← ∞; p[v] ← nil',
  '  minden s ∈ V :',
  '    ha d[s] = ∞ akkor   ▷ új komponens: BFS s-ből',
  '      d[s] ← 0; Q ← {s}',
  '      amíg Q ≠ ∅ :',
  '        u ← Kivesz(Q)',
  '        minden v szomszédja u-nak :',
  '          ha d[v] = ∞ akkor',
  '            d[v] ← d[u] + 1; p[v] ← u; Betesz(Q, v)',
  '  A ← {v : d[v] páros};  B ← {v : d[v] páratlan}',
  '  minden uv ∈ E :',
  '    ha d[u] és d[v] azonos paritású akkor   ▷ azonos osztály',
  '      z ← u és v legközelebbi közös őse   ▷ p mentén felfelé',
  '      vissza „nem páros”; tanú: z ⇝ u, uv, v ⇝ z (páratlan kör)',
  '  vissza „páros”: (A, B)'
];
var CA = 'active';
var CB = 'swap';

function bipRun(p, R) {
  var G = graphFor(p, { need: 'undir' });
  var d = {}, par = {}, es = {}, Q = [], kiv = 0, viz = 0, nchk = 0;
  G.ids.forEach(function (v) { d[v] = INF; par[v] = null; });
  var cls = function (v) { return d[v] === INF ? null : (d[v] % 2 === 0 ? CA : CB); };
  var clsN = function (v) { return d[v] % 2 === 0 ? 'A' : 'B'; };
  function classesHTML() {
    var A = G.ids.filter(function (v) { return d[v] !== INF && d[v] % 2 === 0; }), B = G.ids.filter(function (v) { return d[v] !== INF && d[v] % 2 === 1; });
    return '<div>' + C('A', CA) + ' (páros d) = ' + setS(A) + '</div><div>' + C('B', CB) + ' (páratlan d) = ' + setS(B) + '</div>';
  }
  function frame(line, msg, o) {
    o = o || {};
    var ns = {}, sub = {}, bold = ext(o.bold);
    G.ids.forEach(function (v) { ns[v] = cls(v); sub[v] = 'd=' + (d[v] === INF ? '∞' : d[v]); });
    if (o.u) bold[o.u] = true;
    var marks = []; if (o.u) marks.push({ node: o.u, label: 'u' }); if (o.v) marks.push({ node: o.v, label: 'v' });
    (o.mk || []).forEach(function (m) { marks.push(m); });
    var rs = {}; if (o.u) rs[G.idx[o.u]] = 'active'; if (o.v) rs[G.idx[o.v]] = 'cmp';
    var st = {}; (o.nw || []).forEach(function (v) { st[G.idx[v] + ',0'] = 'new'; st[G.idx[v] + ',1'] = 'new'; });
    var sc = [
      gPanel(G, { ns: ns, es: ext(es, o.es), sub: sub, marks: marks, bold: bold, pos: o.pos, subPos: o.pos ? 't' : null, title: o.gt || 'Gráf: színezés d paritása szerint' }),
      vTable(G, 'T', 'd és p', ['d', 'p'], function (v, j) { return j ? (par[v] === null ? 'nil' : par[v]) : (d[v] === INF ? '∞' : d[v]); }, { states: st, rowStates: rs }),
      { type: 'list', id: 'Q', title: 'Sor (Q)', style: 'queue', br: true, empty: 'üres (∅)', items: Q.map(function (v) { return { v: v, k: v, s: v === o.qn ? 'new' : 'visit' }; }) },
      { type: 'text', id: 'K', title: 'Osztályok', html: classesHTML() + (o.extra || '') }
    ];
    R.frame({ scene: sc, line: line, msg: msg, vars: o.vars || { u: o.u || '–', v: o.v || '–', Q: Q.length ? Q.slice() : '∅' },
      stats: { 'kivett csúcsok': kiv, 'szomszéd-vizsgálatok': viz, 'ellenőrzött élek': nchk } });
  }
  frame(2, 'Inicializálás: d[v] ← ∞, p[v] ← nil. Először komponensenként BFS-t futtatunk, és minden felfedezett csúcsot rögtön kiszínezünk d paritása szerint: ' +
    C('A', CA) + ' = páros, ' + C('B', CB) + ' = páratlan d. (Csúcsok és szomszédok ábécérendben.)');
  var roots = [];
  G.ids.forEach(function (s) {
    if (d[s] !== INF) { frame([3, 4], 's = ' + esc(s) + ': d[s] = ' + d[s] + ' ≠ ∞, már felfedeztük, kihagyjuk.'); return; }
    roots.push(s);
    d[s] = 0; Q.push(s);
    frame([3, 4, 5], 's = ' + C(s, CA) + ': d[s] = ∞ → új komponens, BFS indul innen. d[s] ← 0 (páros) → s az ' + C('A', CA) + ' osztályba kerül.', { nw: [s], qn: s });
    while (Q.length) {
      var u = Q.shift(); kiv++;
      frame([6, 7], 'u ← Kivesz(Q) = ' + C(u, cls(u)) + ' (d = ' + d[u] + ', ' + clsN(u) + ' osztály). Szomszédai: ' + nbrList(G, u) + '.', { u: u });
      G.adj[u].forEach(function (a) {
        var v = a.v, e1 = {}; e1[a.k] = 'active'; viz++;
        if (d[v] === INF) {
          d[v] = d[u] + 1; par[v] = u; Q.push(v); es[a.k] = 'tree';
          frame([8, 9, 10], esc(u) + ' szomszédja ' + C(v, cls(v)) + ': d[v] = ∞ → d[v] ← ' + d[v] + ' (' + (d[v] % 2 ? 'páratlan → B' : 'páros → A') + ' osztály), p[v] ← ' + esc(u) + '.', { u: u, v: v, es: e1, nw: [v], qn: v });
        } else frame([8, 9], esc(u) + ' szomszédja ' + C(v, cls(v)) + ': már felfedezett (d = ' + d[v] + '), nem változik semmi.', { u: u, v: v, es: e1 });
      });
    }
    frame(6, 'Q = ∅: ez a komponens kész (gyökere ' + esc(s) + ').');
  });
  frame(11, 'A BFS-ek véget értek. A = a páros, B = a páratlan d értékű csúcsok. Most minden élre ellenőrizzük, hogy a két végpontja <b>különböző</b> osztályba esik-e.');
  for (var i = 0; i < G.sorted.length; i++) {
    var E = G.sorted[i], u = E.u, v = E.v, e1 = {}; e1[E.k] = 'active'; nchk++;
    if (d[u] % 2 !== d[v] % 2) {
      frame([12, 13], 'Él ' + C(E.k, 'active') + ': d[' + esc(u) + '] = ' + d[u] + ', d[' + esc(v) + '] = ' + d[v] + ' – különböző paritás (' + clsN(u) + '–' + clsN(v) + '), rendben.', { u: u, v: v, es: e1 });
      continue;
    }
    // ütközés: páratlan kör keresése
    var eb = {}; eb[E.k] = 'bad'; es[E.k] = 'bad';
    frame(13, '<span class="bad">Él ' + esc(E.k) + ': d[' + esc(u) + '] = ' + d[u] + ' és d[' + esc(v) + '] = ' + d[v] + ' azonos paritású</span> – mindkét végpont a(z) ' + clsN(u) + ' osztályban van! ' +
      'Mivel |d[u] − d[v]| ≤ 1, valójában d[u] = d[v]. Most páratlan kört (tanút) keresünk.', { u: u, v: v });
    var x = u, y = v, pu = [u], pv = [v], pes = {}, bold = {}; bold[u] = bold[v] = true;
    frame(14, 'A legközelebbi közös ős (z) keresése: x ← ' + esc(u) + ', y ← ' + esc(v) + '; mindkettőből egyszerre lépünk felfelé a p mutatók mentén, amíg össze nem érnek.', { bold: bold, mk: [{ node: u, label: 'x' }, { node: v, label: 'y' }], vars: { x: x, y: y } });
    while (x !== y) {
      var px = par[x], py = par[y];
      pes[G.key(px, x)] = 'path'; pes[G.key(py, y)] = 'path'; es = ext(es, pes);
      x = px; y = py; pu.push(x); pv.push(y); bold[x] = bold[y] = true;
      frame(14, 'x ← p[x] = ' + esc(x) + ', y ← p[y] = ' + esc(y) + (x === y ? ' → <b>x = y</b>: ez a legközelebbi közös ős, z = ' + esc(x) + '.' : ' – még különbözők, tovább felfelé.'),
        { bold: bold, mk: x === y ? [{ node: x, label: 'z' }] : [{ node: x, label: 'x' }, { node: y, label: 'y' }], vars: { x: x, y: y } });
    }
    var z = x;
    // kör: z ... u, v ... z
    var cycle = pu.slice().reverse().concat(pv.slice(0, pv.length - 1)).concat([z]);
    var len = 2 * (d[u] - d[z]) + 1;
    es[E.k] = 'path';
    frame(15, '<span class="bad">A gráf nem páros.</span> Tanú – páratlan kör: ' + seqS(cycle, ' – ') + ' (a z ⇝ u és a z ⇝ v fa-út egyforma hosszú, ' + (d[u] - d[z]) + '–' + (d[u] - d[z]) + ' él, plusz az uv él): ' +
      'hossza 2(d[u] − d[z]) + 1 = 2(' + d[u] + ' − ' + d[z] + ') + 1 = ' + len + '. Kőnig tétele szerint páratlan kör esetén a gráf nem lehet páros. ' + nchk + ' élt ellenőriztünk; összesen O(n + e).',
      { bold: bold, mk: [{ node: z, label: 'z' }], extra: '<div class="bad" style="margin-top:4px">páratlan kör (' + len + ' él): ' + seqS(cycle, ' – ') + '</div>', vars: { z: z, 'kör hossza': len } });
    return;
  }
  // páros: két oszlopba rendezés
  var xs = [], ys = [];
  G.ids.forEach(function (v) { xs.push(G.pos[v].x); ys.push(G.pos[v].y); });
  var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
  if (x1 - x0 < 160) x1 = x0 + 160;
  var order = G.ids.slice().sort(function (a, b) { return (roots.indexOf(root(a)) - roots.indexOf(root(b))) || (d[a] - d[b]) || cmpId(a, b); });
  function root(v) { while (par[v] !== null) v = par[v]; return v; }
  var colA = order.filter(function (v) { return d[v] % 2 === 0; }), colB = order.filter(function (v) { return d[v] % 2 === 1; });
  var h = Math.max(y1 - y0, (Math.max(colA.length, colB.length) - 1) * 50);
  var pos2 = {};
  [colA, colB].forEach(function (col, ci) {
    var xx = ci ? x0 + (x1 - x0) * 0.82 : x0 + (x1 - x0) * 0.18;
    col.forEach(function (v, i) { pos2[v] = { x: Math.round(xx), y: Math.round(col.length > 1 ? y0 + h * i / (col.length - 1) : y0 + h / 2) }; });
  });
  frame(16, '<span class="ok">A gráf páros:</span> mind a(z) ' + nchk + ' él különböző osztályú csúcsokat köt össze. A két osztályt két oszlopba rendezve jól látszik, hogy minden él A és B között fut: ' +
    'A = ' + setS(colA) + ', B = ' + setS(colB) + '.' + (roots.length > 1 ? ' (A gráfnak ' + roots.length + ' komponense van; mindegyikben a BFS gyökere került A-ba.)' : '') + ' Lépésszám: O(n + e).',
    { pos: pos2, gt: 'Páros gráf: A (bal) és B (jobb) osztály' });
}
var BIP_SC = regSc([
  { name: 'Páros gráf (kocka)', params: { E: '1-2, 2-3, 3-4, 1-4, 5-6, 6-7, 7-8, 5-8, 1-5, 2-6, 3-7, 4-8',
    pos: { 1: [0, 0], 2: [250, 0], 3: [250, 250], 4: [0, 250], 5: [75, 75], 6: [175, 75], 7: [175, 175], 8: [75, 175] } } },
  { name: 'Nem páros (páratlan kör: tanú)', params: { E: '1-2, 1-7, 2-3, 2-4, 3-5, 4-6, 5-6, 7-8',
    pos: { 1: [0, 120], 2: [100, 120], 3: [200, 40], 4: [200, 200], 5: [300, 40], 6: [300, 200], 7: [0, 250], 8: [100, 250] } } },
  { name: 'Páros, de nem összefüggő', params: { E: '1-2, 2-3, 3-4, 1-4, 5-6, 5-7, 7-8, 9',
    pos: { 1: [0, 30], 2: [110, 30], 3: [110, 150], 4: [0, 150], 5: [220, 30], 6: [330, 30], 7: [220, 150], 8: [330, 150], 9: [165, 240] } } }
]);
var DFS_CODE = [
  'eljárás DFS(G)',
  '  minden v ∈ V :',
  '    mszám[v] ← 0',
  '  t ← 0; f ← 0',
  '  minden v ∈ V :',
  '    ha mszám[v] = 0 akkor Mélyít(v)   ▷ új DFS-fa gyökere',
  'eljárás Mélyít(u)',
  '  t ← t + 1; mszám[u] ← t   ▷ mélységi szám: belépés sorrendje',
  '  minden v szomszédja (irányított esetben ki-szomszédja) u-nak :',
  '    ha mszám[v] = 0 akkor',
  '      p[v] ← u; Mélyít(v)',
  '  f ← f + 1; bszám[u] ← f   ▷ befejezési szám: kilépés sorrendje'
];
var CLS_CODE = [
  'eljárás DFS(G)',
  '  minden v ∈ V : mszám[v] ← 0; bszám[v] ← 0',
  '  t ← 0; f ← 0',
  '  minden v ∈ V :',
  '    ha mszám[v] = 0 akkor Mélyít(v)   ▷ új DFS-fa',
  'eljárás Mélyít(u)',
  '  t ← t + 1; mszám[u] ← t',
  '  minden v ki-szomszédja u-nak :',
  '    ha mszám[v] = 0 akkor   ▷ (u, v) faél',
  '      p[v] ← u; Mélyít(v)',
  '    különben ha bszám[v] = 0 akkor (u, v) visszaél   ▷ v nyitott: őse u-nak',
  '    különben ha mszám[u] < mszám[v] akkor (u, v) előreél   ▷ v kész leszármazott',
  '    különben (u, v) keresztél   ▷ v korábban befejeződött',
  '  f ← f + 1; bszám[u] ← f'
];
var KOR_CODE = [
  'függvény VanKör(G)',
  '  minden v ∈ V : mszám[v] ← 0; bszám[v] ← 0',
  '  t ← 0; f ← 0',
  '  minden v ∈ V :',
  '    ha mszám[v] = 0 akkor Mélyít(v)',
  '  vissza „nincs kör”   ▷ nem volt visszaél',
  'eljárás Mélyít(u)',
  '  t ← t + 1; mszám[u] ← t',
  '  minden v (ki-)szomszédja u-nak :',
  '    ha mszám[v] = 0 akkor p[v] ← u; Mélyít(v)',
  '    különben ha G irányítatlan és v = p[u] akkor kihagyjuk   ▷ a szülőbe vezető faél',
  '    különben ha bszám[v] = 0 akkor   ▷ v nyitott: (u, v) visszaél',
  '      vissza „van kör”: a v ⇝ u fa-út és az (u, v) él',
  '  f ← f + 1; bszám[u] ← f'
];
var TOPO_CODE = [
  'eljárás TopRendezés(G)   ▷ G irányított gráf',
  '  L ← üres lista; minden v ∈ V : mszám[v] ← 0; bszám[v] ← 0',
  '  t ← 0; f ← 0',
  '  minden v ∈ V :',
  '    ha mszám[v] = 0 akkor Mélyít(v)',
  '  vissza L   ▷ a csúcsok csökkenő bszám szerint',
  'eljárás Mélyít(u)',
  '  t ← t + 1; mszám[u] ← t',
  '  minden v ki-szomszédja u-nak :',
  '    ha mszám[v] = 0 akkor p[v] ← u; Mélyít(v)',
  '    különben ha bszám[v] = 0 akkor vissza „kör van”   ▷ (u, v) visszaél',
  '  f ← f + 1; bszám[u] ← f',
  '  u-t L elejére szúrjuk'
];
var DFS_L = {
  basic: { init: [2, 3, 4], main: [5, 6], enter: [7, 8], tree: [9, 10, 11], seen: [9, 10], fin: 12, end: null },
  cls: { init: [2, 3], main: [4, 5], enter: [6, 7], tree: [8, 9, 10], back: [8, 11], fwd: [8, 12], cross: [8, 13], seen: [8], fin: 14, end: null },
  kor: { init: [2, 3], main: [4, 5], enter: [7, 8], tree: [9, 10], par: [9, 11], back: [9, 12], cyc: 13, seen: [9, 12], fin: 14, end: 6 },
  topo: { init: [2, 3], main: [4, 5], enter: [7, 8], tree: [9, 10], back: [9, 11], cyc: 11, seen: [9, 11], fin: [12, 13], end: 6 }
};
var TYPE = { fa: { s: 'tree', n: 'faél' }, vissza: { s: 'back', n: 'visszaél' }, 'előre': { s: 'fwd', n: 'előreél' }, kereszt: { s: 'cross', n: 'keresztél' } };

function dfsRun(p, R, mode) {
  var LN = DFS_L[mode];
  var G = graphFor(p, { need: mode === 'topo' ? 'dir' : null });
  var msz = {}, bsz = {}, par = {}, ns = {}, es = {}, el = {}, typ = {}, tOrder = [], stack = [], roots = {}, rootL = [];
  var t = 0, f = 0, L = [], paren = [], stop = false, nEx = 0, cnt = { fa: 0, vissza: 0, 'előre': 0, kereszt: 0 };
  G.ids.forEach(function (v) { msz[v] = 0; bsz[v] = 0; par[v] = null; });
  var sz = kiSz(G), dirG = G.directed;
  var bszS = function (v) { return bsz[v] ? bsz[v] : (mode === 'basic' ? '–' : 0); };
  function parenHTML() {
    if (!paren.length) return '<span class="mut">(üres)</span>';
    return '<span class="mono">' + paren.map(function (x, i) { return i === paren.length - 1 ? '<b style="color:var(--acc-ink)">' + esc(x) + '</b>' : esc(x); }).join(' ') + '</span>';
  }
  function frame(line, msg, o) {
    o = o || {};
    var sub = {}; G.ids.forEach(function (v) { sub[v] = msz[v] ? msz[v] + '/' + (bsz[v] || '–') : ''; });
    var marks = [];
    if (G.shape !== 'rect') { if (o.u) marks.push({ node: o.u, label: 'u' }); if (o.v) marks.push({ node: o.v, label: 'v' }); }
    var top = stack[stack.length - 1];
    var sc = [gPanel(G, { ns: ext(ns, o.ns), es: ext(es, o.es), el: mode === 'cls' || o.el ? ext(el, o.el) : null, sub: sub, marks: marks, bold: roots,
      title: (dirG ? 'Irányított gráf' : 'Gráf') + ' (felirat: mszám/bszám)', scale: G.shape === 'rect' ? 0.92 : undefined })];
    sc.push({ type: 'list', id: 'V', title: 'Verem (Mélyít-hívások)', style: 'stack', dir: 'v', empty: 'üres',
      items: stack.slice().reverse().map(function (v) { return { v: v, k: v, s: v === top ? 'active' : 'visit' }; }) });
    if (mode === 'topo') {
      sc.push({ type: 'list', id: 'L', title: 'L (kimenet)', dir: 'v', empty: 'üres', items: L.map(function (v) { return { v: v, k: v, s: v === o.lnew ? 'new' : 'done' }; }) });
    } else {
      var st = {}, rs = {};
      if (o.nm) st[G.idx[o.nm] + ',0'] = 'new';
      if (o.nb) st[G.idx[o.nb] + ',1'] = 'new';
      if (o.np) st[G.idx[o.np] + ',2'] = 'new';
      if (o.u) rs[G.idx[o.u]] = 'active'; if (o.v) rs[G.idx[o.v]] = 'cmp';
      sc.push(vTable(G, 'T', 'mszám, bszám, p', ['mszám', 'bszám', 'p'], function (v, j) { return j === 0 ? msz[v] : j === 1 ? bszS(v) : (par[v] === null ? '–' : par[v]); }, { states: st, rowStates: rs }));
    }
    if (mode === 'basic') sc.push({ type: 'text', id: 'Z', title: 'Zárójelezés: belépés „(u”, kilépés „u)”', br: true, html: parenHTML() });
    if (o.extra) sc.push(o.extra);
    var vars = { t: t, f: f, u: o.u || '–', v: o.v || '–', verem: stack.length ? stack.slice() : '∅' };
    if (mode === 'topo') vars.L = L.length ? L.slice() : '∅';
    var stats = { 'DFS-fák': rootL.length, 'megvizsgált élek': nEx };
    if (mode === 'cls') { stats['fa'] = cnt.fa; stats['vissza'] = cnt.vissza; stats['előre'] = cnt['előre']; stats['kereszt'] = cnt.kereszt; }
    R.frame({ scene: sc, line: line, msg: msg, vars: vars, stats: stats });
  }
  function setTop() { for (var i = 0; i < stack.length; i++) ns[stack[i]] = i === stack.length - 1 ? 'active' : 'visit'; }
  function cyclePath(u, v) { var path = [u], x = u; while (x !== v && par[x] !== null) { x = par[x]; path.unshift(x); } return path; } // v ... u
  function reportCycle(u, v, k) {
    var path = cyclePath(u, v), pes = {}, pns = {};
    for (var i = 0; i + 1 < path.length; i++) pes[G.key(path[i], path[i + 1])] = 'path';
    pes[k] = 'path'; path.forEach(function (x) { pns[x] = 'path'; });
    var cyc = path.concat([v]), len = path.length;
    var pel = {}; pel[k] = 'visszaél';
    es = ext(es, pes); ns = ext(ns, pns);
    var msg = '<span class="bad">Kör:</span> a DFS-fában v ⇝ u út: ' + seqS(path, ' → ') + ', ehhez hozzávéve az (u, v) visszaélt: ' + C(seqS(cyc, ' → '), 'path') + ' (' + len + ' él). ';
    if (mode === 'kor') msg += 'vissza „van kör”. A kör csúcsai közül v = ' + esc(v) + ' volt az elsőként felfedezett (mszám = ' + msz[v] + '): a fehér út lemma szerint a kör többi csúcsa ' +
      'v leszármazottja lett, így a kör v előtti csúcsából (u = ' + esc(u) + ') v-be mutató él szükségképpen visszaél.';
    else msg += 'Mivel a gráfban irányított kör van, <b>nincs topologikus sorrendje</b> (a kör csúcsai közül egyik sem lehetne „első”). Az algoritmus itt megáll.';
    frame(LN.cyc, msg, { u: u, v: v, el: pel });
  }
  function visit(u, fromLine) {
    t++; msz[u] = t; stack.push(u); setTop(); paren.push('(' + u);
    var nb = G.adj[u].map(function (a) { return a.v; });
    var note = '';
    frame(LN.enter, 'Mélyít(' + esc(u) + '): t ← t + 1 = ' + t + ', mszám[' + esc(u) + '] ← ' + t + '. A csúcs a verem tetejére kerül (nyitott). ' +
      (nb.length ? esc(u) + ' ' + sz + 'jai ábécérendben: ' + seqS(nb) + '.' : 'Nincs ' + sz + 'ja.') + note, { u: u, nm: u });
    for (var i = 0; i < G.adj[u].length; i++) {
      var a = G.adj[u][i], v = a.v, e1 = {}; e1[a.k] = 'active'; nEx++;
      if (msz[v] === 0) {
        par[v] = u; es[a.k] = 'tree'; typ[a.k] = 'fa'; cnt.fa++; tOrder.push(a.k); if (mode === 'cls') el[a.k] = 'fa';
        frame(LN.tree, C(u, 'active') + ' ' + sz + 'ja ' + C(v, 'cmp') + ': mszám[' + esc(v) + '] = 0, ide még nem léptünk → p[' + esc(v) + '] ← ' + esc(u) + ', és rekurzívan meghívjuk a Mélyít(' + esc(v) + ') eljárást. ' +
          'Az (u, v) él <b>faél</b>.', { u: u, v: v, es: e1, np: v });
        visit(v);
        if (stop) return;
        setTop();
        continue;
      }
      // már bejárt csúcs
      if (!dirG && v === par[u]) {
        if (mode === 'kor') frame(LN.par, C(u, 'active') + ' ' + sz + 'ja ' + esc(v) + ' = p[' + esc(u) + ']: ez a szülőbe vezető faél, ezen át jöttünk – nem visszaél, kihagyjuk.', { u: u, v: v, es: e1 });
        else frame(LN.seen, C(u, 'active') + ' ' + sz + 'ja ' + esc(v) + ' = p[' + esc(u) + ']: mszám[' + esc(v) + '] = ' + msz[v] + ' ≠ 0. Ez az a faél, amelyen át ide jöttünk' + (mode === 'cls' ? ' (már osztályoztuk)' : '') + ', nem lépünk vissza rajta.', { u: u, v: v, es: e1 });
        continue;
      }
      if (!dirG && typ[a.k]) {
        frame(LN.seen, C(u, 'active') + ' ' + sz + 'ja ' + esc(v) + ': ezt az élt már a másik végpontjából megvizsgáltuk (' + TYPE[typ[a.k]].n + '), most nem teszünk semmit.', { u: u, v: v, es: e1 });
        continue;
      }
      var open = bsz[v] === 0;
      if (mode === 'basic') {
        frame(LN.seen, C(u, 'active') + ' ' + sz + 'ja ' + esc(v) + ': mszám[' + esc(v) + '] = ' + msz[v] + ' ≠ 0, ide már léptünk (' + (open ? 'még nyitott, a veremben van' : 'már befejeződött') + '), ezért nem lépünk oda.', { u: u, v: v, es: e1 });
        continue;
      }
      var kind = open ? 'vissza' : (msz[u] < msz[v] ? 'előre' : 'kereszt');
      if (mode === 'cls') {
        typ[a.k] = kind; cnt[kind]++; es[a.k] = TYPE[kind].s; el[a.k] = kind; tOrder.push(a.k);
        var why;
        if (kind === 'vissza') why = 'mszám[v] = ' + msz[v] + ' ≠ 0 és bszám[v] = 0: v még <b>nyitott</b> (a veremben van), tehát őse u-nak → (u, v) <b>visszaél</b>.';
        else if (kind === 'előre') why = 'v már befejeződött (bszám[v] = ' + bsz[v] + '), és mszám[u] = ' + msz[u] + ' &lt; mszám[v] = ' + msz[v] + ': v u leszármazottja, de nem ezen az élen fedeztük fel → (u, v) <b>előreél</b>.';
        else why = 'v már befejeződött (bszám[v] = ' + bsz[v] + '), és mszám[u] = ' + msz[u] + ' &gt; mszám[v] = ' + msz[v] + ': v se nem őse, se nem leszármazottja u-nak → (u, v) <b>keresztél</b> (korábban befejezett csúcsba, „jobbról balra” mutat).';
        frame(LN[kind === 'vissza' ? 'back' : kind === 'előre' ? 'fwd' : 'cross'], C(u, 'active') + ' → ' + C(v, 'cmp') + ': ' + why, { u: u, v: v });
        continue;
      }
      if (open) {
        // visszaél: kör
        typ[a.k] = 'vissza'; es[a.k] = 'back';
        var pel = {}; pel[a.k] = 'visszaél';
        frame(LN.back, C(u, 'active') + ' ' + sz + 'ja ' + C(v, 'bad') + ': mszám[v] = ' + msz[v] + ' ≠ 0 és bszám[v] = 0 – v még <b>nyitott</b> (a veremben van), tehát őse u-nak: ' +
          '(u, v) <span class="bad">visszaél</span>! A DFS-fában van v ⇝ u út, ezzel az éllel együtt kört kapunk.', { u: u, v: v, el: pel });
        reportCycle(u, v, a.k);
        stop = true;
        return;
      }
      if (mode === 'kor') frame(LN.seen, C(u, 'active') + ' ' + sz + 'ja ' + esc(v) + ': bszám[v] = ' + bsz[v] + ' ≠ 0, v már befejeződött – ' + (msz[u] < msz[v] ? 'előreél' : 'keresztél') + ', ez nem jelez kört.', { u: u, v: v, es: e1 });
      else frame(LN.seen, C(u, 'active') + ' ki-szomszédja ' + esc(v) + ': bszám[v] = ' + bsz[v] + ' ≠ 0, v már befejeződött (benne van L-ben, és így u után lesz), nem teszünk semmit.', { u: u, v: v, es: e1 });
    }
    f++; bsz[u] = f; stack.pop(); ns[u] = 'done'; setTop(); paren.push(u + ')');
    var back = par[u] !== null ? ' Visszalépünk a szülőhöz: ' + esc(par[u]) + '.' : ' ' + esc(u) + ' a DFS-fa gyökere: visszatérünk a főciklusba.';
    if (mode === 'topo') {
      L.unshift(u);
      frame(LN.fin, esc(u) + ' minden ki-szomszédját bejártuk: f ← f + 1 = ' + f + ', bszám[' + esc(u) + '] ← ' + f + ', és ' + C(u, 'new') + ' az L <b>elejére</b> kerül. (Ami később fejeződik be, előrébb lesz.)' + back, { u: u, lnew: u });
    } else frame(LN.fin, esc(u) + ' minden ' + sz + 'ját megvizsgáltuk: f ← f + 1 = ' + f + ', bszám[' + esc(u) + '] ← ' + f + '. A csúcs befejeződött (kikerül a veremből).' + back, { u: u, nb: u });
  }
  frame(LN.init, 'Kezdetben minden csúcsra mszám[v] ← 0 (még nem jártunk benne)' + (mode === 'basic' ? '' : ' és bszám[v] ← 0') + ', t ← 0, f ← 0' + (mode === 'topo' ? ', L üres' : '') +
    '. A főciklus a csúcsokat, Mélyít pedig a ' + sz + 'okat <b>ábécérendben</b> veszi.');
  for (var i = 0; i < G.ids.length && !stop; i++) {
    var v = G.ids[i];
    if (msz[v] !== 0) { frame(LN.main, 'Főciklus: v = ' + esc(v) + ', mszám[v] = ' + msz[v] + ' ≠ 0 – ebben a csúcsban már jártunk, kihagyjuk.', { v: v }); continue; }
    roots[v] = true; rootL.push(v);
    frame(LN.main, 'Főciklus: v = ' + C(v, 'cmp') + ', mszám[v] = 0 → Mélyít(' + esc(v) + ') indul. ' + esc(v) + ' egy <b>új DFS-fa gyökere</b> (' + rootL.length + '. fa, vastag keret).', { v: v });
    visit(v);
  }
  if (stop) return;
  // összegzés
  var rootsS = seqS(rootL);
  if (mode === 'basic') {
    var first = null; G.ids.forEach(function (x) { if (bsz[x] === 1) first = x; });
    var r0 = rootL[0], ex = '';
    if (first && first !== r0) ex = ' Például u = ' + esc(r0) + ' (' + msz[r0] + '/' + bsz[r0] + ') őse v = ' + esc(first) + ' (' + msz[first] + '/' + bsz[first] + '): ' + msz[r0] + ' &lt; ' + msz[first] + ' és ' + bsz[r0] + ' &gt; ' + bsz[first] + '.';
    frame(LN.end, '<span class="ok">A DFS kész.</span> A DFS-erdő ' + rootL.length + ' fából áll (gyökerek: ' + rootsS + '); a zöld élek a faélek (p[v] → v). ' +
      'Zárójelezési tulajdonság: ha v leszármazottja u-nak, akkor mszám[u] &lt; mszám[v] és bszám[u] &gt; bszám[v] – a zárójelek egymásba ágyazódnak.' + ex +
      ' Lépésszám: ' + G.n + ' Mélyít-hívás és ' + nEx + ' élvizsgálat → O(n + e).');
  } else if (mode === 'cls') {
    var rows = tOrder.map(function (k) {
      var E = G.ek[k], uu = E.u, vv = E.v;
      if (!dirG && par[uu] === vv) { uu = E.v; vv = E.u; }
      if (!dirG && typ[k] === 'vissza' && msz[uu] < msz[vv]) { var tt = uu; uu = vv; vv = tt; }
      return '<tr><td>' + esc(uu) + (dirG ? ' → ' : ' – ') + esc(vv) + '</td><td>' + C(TYPE[typ[k]].n, { fa: 'ok', vissza: 'bad', 'előre': 'pivot', kereszt: 'cmp' }[typ[k]]) + '</td><td>' +
        msz[uu] + ' / ' + bsz[uu] + '</td><td>' + msz[vv] + ' / ' + bsz[vv] + '</td></tr>';
    }).join('');
    var tbl = '<table class="tbl" style="margin:0;font-size:13px"><tr><th>él (u, v)</th><th>típus</th><th>msz/bsz[u]</th><th>msz/bsz[v]</th></tr>' + rows + '</table>';
    frame(LN.end, '<span class="ok">Kész.</span> Faél: ' + cnt.fa + ', visszaél: ' + cnt.vissza + ', előreél: ' + cnt['előre'] + ', keresztél: ' + cnt.kereszt + '. ' +
      'Ellenőrizd a táblázatban a számfeltételeket: fa- és előreélnél msz[u] &lt; msz[v] és bsz[u] &gt; bsz[v]; visszaélnél msz[u] &gt; msz[v] és bsz[u] &lt; bsz[v]; keresztélnél msz[u] &gt; msz[v] és bsz[u] &gt; bsz[v].' +
      (dirG ? '' : ' Irányítatlan gráfban csak fa- és visszaél fordult elő – keresztél nem lehet, mert a második végpontot az első bejárása közben mindenképp felfedezzük.'),
      { extra: { type: 'text', id: 'X', title: 'Az élek osztályozása', br: true, html: tbl } });
  } else if (mode === 'kor') {
    frame(LN.end, '<span class="ok">Nincs visszaél → a gráf körmentes' + (dirG ? ' (DAG).' : ' (erdő).') + '</span> A DFS minden csúcsot bejárt (' + rootL.length + ' fa), és egyetlen visszaélt sem talált. ' +
      (dirG ? 'A tétel szerint irányított gráfban pontosan akkor van irányított kör, ha a DFS talál visszaélt.' : 'Irányítatlan gráf akkor és csak akkor erdő, ha a DFS-nek nincs visszaéle (a szülőbe mutató élt nem számítva).') +
      ' Lépésszám: O(n + e).');
  } else {
    frame(LN.end, 'vissza L: ' + C(seqS(L), 'ok') + '. Ez a csúcsok befejezési szám szerint csökkenő sorrendje (' + L.map(function (x) { return esc(x) + ' ' + bsz[x]; }).join(', ') + ').');
    var pos = {}; L.forEach(function (x, i2) { pos[x] = i2 + 1; });
    var lines = G.sorted.map(function (E) { return '<div>' + esc(E.u) + ' (' + pos[E.u] + '.) → ' + esc(E.v) + ' (' + pos[E.v] + '.) <span class="ok">✓</span></div>'; }).join('');
    var okE = {}; G.edges.forEach(function (E) { okE[E.k] = 'ok'; });
    frame(null, '<span class="ok">Ellenőrzés:</span> minden (u, v) élre bszám[u] > bszám[v], ezért u megelőzi v-t L-ben – minden él „előre” mutat. ' +
      'Indok: DAG-ban nincs visszaél; fa- és előreélnél v leszármazott, tehát előbb fejeződik be; keresztélnél v már korábban befejeződött. Lépésszám: O(n + e).',
      { es: okE, extra: { type: 'text', id: 'X', title: 'Élek és pozíciók L-ben', html: lines } });
  }
}

function dfsValidate(need) { return function (p) { makeGraph(p.E, { need: need }); }; }
var DFS_SC = regSc([
  { name: 'Irányítatlan gráf', params: { E: 'A-B, A-C, B-D, C-D, C-E, D-F, D-G, E-F',
    pos: { A: [0, 0], B: [0, 120], C: [140, 0], D: [140, 120], E: [280, 0], F: [280, 120], G: [140, 230] } } },
  { name: 'Irányított gráf', params: { E: 'A>B, B>C, C>A, B>E, E>D, D>C, D>F, E>F',
    pos: { A: [0, 100], B: [120, 20], C: [120, 180], E: [240, 20], D: [240, 180], F: [360, 100] } } },
  { name: 'Több DFS-fa (nem minden csúcs érhető el A-ból)', params: { E: 'A>B, B>C, C>A, B>E, E>D, D>C, D>F, E>F, G>A, G>H, H>F, I>H',
    pos: { A: [0, 100], B: [120, 20], C: [120, 180], E: [240, 20], D: [240, 180], F: [360, 100], G: [0, 280], H: [240, 280], I: [360, 280] } } }
]);
var CLS_SC = regSc([
  { name: 'Irányított gráf mind a négy éltípussal', params: { E: 'A>B, A>C, A>E, B>C, C>D, D>B, E>D, F>E, F>G, G>F',
    pos: { A: [150, 20], B: [60, 110], C: [130, 205], D: [60, 300], E: [250, 190], F: [370, 110], G: [370, 270] } } },
  { name: 'Irányított gráf, több DFS-fa', params: { E: 'A>B, B>C, C>A, B>E, E>D, D>C, D>F, E>F, G>A, G>H, H>F, I>H' } },
  { name: 'Irányítatlan gráf (csak fa- és visszaél)', params: { E: 'A-B, A-C, B-D, C-D, C-E, D-F, D-G, E-F' } }
]);
var KOR_SC = regSc([
  { name: 'Irányított gráf körrel', params: { E: 'A>B, A>C, B>D, C>D, D>E, E>C, E>F',
    pos: { A: [0, 100], B: [110, 20], C: [110, 180], D: [220, 100], E: [330, 180], F: [330, 20] } } },
  { name: 'Irányított körmentes gráf (DAG)', params: { E: 'A>B, A>C, B>D, C>D, D>E, C>E, E>F',
    pos: { A: [0, 100], B: [110, 20], C: [110, 180], D: [220, 100], E: [330, 180], F: [330, 20] } } },
  { name: 'Irányítatlan gráf körrel', params: { E: 'A-B, A-C, B-D, C-E, D-E, D-F',
    pos: { A: [0, 100], B: [110, 20], C: [110, 180], D: [220, 20], E: [220, 180], F: [330, 20] } } },
  { name: 'Irányítatlan fa (nincs kör)', params: { E: 'A-B, A-C, B-D, B-E, C-F, C-G',
    pos: { A: [160, 0], B: [80, 100], C: [240, 100], D: [30, 200], E: [130, 200], F: [190, 200], G: [290, 200] } } }
]);
var OLT_E = 'alsónadrág>nadrág, alsónadrág>cipő, nadrág>öv, nadrág>cipő, ing>öv, ing>nyakkendő, nyakkendő>zakó, öv>zakó, zokni>cipő';
var OLT_POS = { 'zokni': [20, 20], 'alsónadrág': [150, 20], 'ing': [420, 20], 'nadrág': [200, 120], 'nyakkendő': [440, 120], 'öv': [320, 230], 'cipő': [100, 340], 'zakó': [370, 340] };
var DAG2_E = 'A>C, B>C, B>D, C>E, D>E, D>F, E>G, F>G, H>F';
var DAG2_POS = { A: [0, 20], B: [120, 20], H: [300, 20], C: [40, 120], D: [180, 120], F: [300, 120], E: [100, 220], G: [220, 220] };
var TOPO_SC = regSc([
  { name: 'Öltözködés', params: { E: OLT_E, pos: OLT_POS, rect: true } },
  { name: 'Másik DAG (több forrás)', params: { E: DAG2_E, pos: DAG2_POS } },
  { name: 'Nem DAG (van kör) → nincs sorrend', params: { E: 'A>B, B>C, C>D, D>B, A>E, E>D',
    pos: { A: [0, 100], B: [110, 30], C: [230, 30], D: [230, 170], E: [110, 170] } } }
]);
var KAHN_CODE = [
  'függvény Kahn(G)   ▷ forrás-elhagyás',
  '  minden v ∈ V : be[v] ← v befoka',
  '  S ← {v : be[v] = 0}   ▷ a források (itt sorként kezeljük)',
  '  L ← üres lista',
  '  amíg S ≠ ∅ :',
  '    u ← Kivesz(S); u-t L végére írjuk',
  '    minden (u, v) ∈ E :   ▷ u kimenő élei',
  '      be[v] ← be[v] − 1   ▷ az élt elhagyjuk',
  '      ha be[v] = 0 akkor Betesz(S, v)',
  '  ha L-ben n-nél kevesebb csúcs van akkor vissza „kör van”',
  '  vissza L'
];

function kahnRun(p, R) {
  var G = graphFor(p, { need: 'dir' });
  var be = {}, S = [], L = [], ns = {}, es = {}, nDec = 0;
  G.ids.forEach(function (v) { be[v] = G.inn[v].length; });
  function frame(line, msg, o) {
    o = o || {};
    var sub = {}; G.ids.forEach(function (v) { sub[v] = 'be=' + be[v]; });
    var st = {}, rs = {};
    (o.nw || []).forEach(function (v) { st[G.idx[v] + ',0'] = 'new'; });
    if (o.u) rs[G.idx[o.u]] = 'active'; if (o.v) rs[G.idx[o.v]] = 'cmp';
    var sc = [
      gPanel(G, { ns: ext(ns, o.ns), es: ext(es, o.es), sub: o.pos ? {} : sub, pos: o.pos, title: 'Irányított gráf (felirat: aktuális befok)', scale: G.shape === 'rect' ? 0.92 : undefined }),
      vTable(G, 'T', 'befok', ['be'], function (v) { return be[v]; }, { states: st, rowStates: rs }),
      { type: 'list', id: 'L', title: 'L (kimenet)', dir: 'v', empty: 'üres', items: L.map(function (v) { return { v: v, k: v, s: v === o.ln ? 'new' : 'done' }; }) },
      { type: 'list', id: 'S', title: 'S: a források sora', style: 'queue', br: true, empty: 'üres (∅)', items: S.map(function (v) { return { v: v, k: v, s: v === o.sn ? 'new' : 'visit' }; }) }
    ];
    if (o.extra) sc.push(o.extra);
    R.frame({ scene: sc, line: line, msg: msg, vars: { u: o.u || '–', v: o.v || '–', S: S.length ? S.slice() : '∅', L: L.length ? L.slice() : '∅' },
      stats: { 'kiírt csúcsok': L.length + ' / ' + G.n, 'befok-csökkentések': nDec } });
  }
  frame(2, 'Minden csúcs befokát (bemenő éleinek számát) kiszámoljuk – egy menetben az élek végigolvasásával, O(n + e). A csúcsok feliratán és a táblázatban az <b>aktuális</b> befok látszik.', { nw: G.ids });
  G.ids.forEach(function (v) { if (be[v] === 0) { S.push(v); ns[v] = 'visit'; } });
  frame([3, 4], 'A 0 befokú csúcsok a <b>források</b>: S = ' + setS(S) + ' (ábécérendben tesszük a sorba). L üres.' + (S.length ? '' : ' <span class="bad">Nincs forrás – a gráfban biztosan van kör!</span>'));
  var prevU = null;
  while (S.length) {
    if (prevU) ns[prevU] = 'done';
    var u = S.shift(); L.push(u); ns[u] = 'active';
    frame([5, 6], 'S nem üres: u ← ' + C(u, 'active') + ' (be[u] = 0, forrás), és L végére írjuk: L = ' + seqS(L) + '. Most u kimenő éleit hagyjuk el: ' + nbrList(G, u) + '.', { u: u, ln: u });
    G.adj[u].forEach(function (a) {
      var v = a.v, e1 = {}; e1[a.k] = 'active';
      be[v]--; nDec++;
      frame([7, 8], 'Az (' + esc(u) + ', ' + esc(v) + ') élt elhagyjuk: be[' + esc(v) + '] ← ' + (be[v] + 1) + ' − 1 = ' + be[v] + (be[v] ? ' (még ' + be[v] + ' bemenő éle van).' : '.'), { u: u, v: v, es: e1, nw: [v] });
      es[a.k] = 'dim';
      if (be[v] === 0) {
        S.push(v); ns[v] = 'visit';
        frame(9, 'be[' + esc(v) + '] = 0: ' + C(v, 'visit') + ' forrás lett (minden előfeltétele már L-ben van), betesszük S végére: S = ' + setS(S) + '.', { u: u, v: v, sn: v });
      }
    });
    prevU = u;
  }
  if (prevU) ns[prevU] = 'done';
  if (L.length < G.n) {
    var rest = G.ids.filter(function (v) { return L.indexOf(v) < 0; }), rb = {};
    rest.forEach(function (v) { rb[v] = 'bad'; });
    frame(10, '<span class="bad">S kiürült, de L-ben csak ' + L.length + ' csúcs van (n = ' + G.n + ').</span> A megmaradt csúcsok (' + seqS(rest) + ') mindegyikébe még mutat él egy megmaradt csúcsból, ' +
      'tehát nincs köztük forrás → a gráfban <b>irányított kör van</b>, topologikus sorrend nem létezik.', { ns: rb });
    // kör keresése visszafelé lépkedve (a tétel indoklása szerint)
    var x = rest[0], seen = {}, seq = [], wes = {};
    while (!has(seen, x)) {
      seen[x] = seq.length; seq.push(x);
      var y = null; G.inn[x].forEach(function (a) { if (y === null && rest.indexOf(a.v) >= 0) y = a.v; });
      wes[G.key(y, x)] = 'cmp';
      frame(10, 'Kör keresése visszafelé lépkedve: a megmaradt ' + esc(x) + ' csúcsba a szintén megmaradt ' + esc(y) + ' csúcsból fut él (' + esc(y) + ' → ' + esc(x) + '), visszalépünk oda.' + (has(seen, y) ? ' ' + esc(y) + ' már szerepelt: <b>ismétlődés → kör</b>.' : ''),
        { ns: rb, es: ext(wes), u: x, v: y });
      x = y;
    }
    var cyc = seq.slice(seen[x]).reverse(), ces = {}, cns = ext(rb);
    for (var i = 0; i < cyc.length; i++) { ces[G.key(cyc[i], cyc[(i + 1) % cyc.length])] = 'path'; cns[cyc[i]] = 'path'; }
    frame(10, 'vissza „kör van”: ' + C(seqS(cyc.concat([cyc[0]]), ' → '), 'path') + '. A kör csúcsainak befoka sosem csökkenhet 0-ra, ezért a forrás-elhagyás elakad. ' +
      (rest.length > cyc.length ? 'A többi megmaradt csúcs (' + seqS(rest.filter(function (v) { return cyc.indexOf(v) < 0; })) + ') nincs a körön, de a körből elérhető, ezért szintén elakadt. ' : '') +
      'Lépésszám ekkor is O(n + e).', { ns: cns, es: ces });
    return;
  }
  frame(11, '<span class="ok">Minden csúcs bekerült L-be:</span> vissza L = ' + C(seqS(L), 'ok') + '. Ez topologikus sorrend: minden csúcs csak akkor került ki, amikor minden befutó éle már egy korábban kiírt csúcsból jött. ' +
    'Lépésszám: minden csúcs egyszer kerül S-be és L-be, minden élnél egy befok-csökkentés (' + nDec + ' = e) → O(n + e).');
  var pos = {}; L.forEach(function (x2, i2) { pos[x2] = i2 + 1; });
  var okE = {}; G.edges.forEach(function (E) { okE[E.k] = 'ok'; });
  frame(null, '<span class="ok">Ellenőrzés:</span> minden él előre mutat L-ben. ' + (G.ids.indexOf('alsónadrág') >= 0 ? 'Vesd össze a DFS-es eredménnyel (zokni, ing, nyakkendő, alsónadrág, nadrág, öv, zakó, cipő): mindkettő helyes – a topologikus sorrend nem egyértelmű.' : 'A topologikus sorrend általában nem egyértelmű; más forrás-választással más (szintén helyes) sorrendet kapnánk.'),
    { es: okE, extra: { type: 'text', id: 'X', title: 'Élek és pozíciók L-ben', html: G.sorted.map(function (E) { return '<div>' + esc(E.u) + ' (' + pos[E.u] + '.) → ' + esc(E.v) + ' (' + pos[E.v] + '.) <span class="ok">✓</span></div>'; }).join('') } });
}
var KAHN_SC = regSc([
  { name: 'Öltözködés', params: { E: OLT_E, pos: OLT_POS, rect: true } },
  { name: 'Másik DAG', params: { E: DAG2_E, pos: DAG2_POS } },
  { name: 'Körös gráf (elfogynak a források)', params: { E: 'A>B, A>E, B>C, C>D, D>B, D>F, E>F, G>E',
    pos: { A: [20, 90], B: [130, 20], C: [260, 20], D: [195, 130], E: [100, 230], F: [260, 250], G: [0, 320] } } }
]);

export const szelessegi = {
  title: 'Szélességi bejárás (BFS) lépésenként',
  intro: '<p>Csúcsok: fehér = felfedezetlen (d = ∞), világoskék = felfedezett, a sorban vár, kék = az éppen feldolgozott u, halványzöld = feldolgozott. ' +
    'A <b>szomszédokat ábécérendben</b> vizsgáljuk. A csúcsok fölötti/alatti szám a d érték; a zöld élek a BFS-fa élei. A végén a p mutatók mentén kiolvassuk a legrövidebb utat egy célcsúcsba.</p>',
  code: BFS_CODE,
  scenarios: BFS_SC,
  inputs: [{ key: 'E', label: 'Élek (A-B vagy A>B)', type: 'textarea', wide: true }, { key: 's', label: 'Kezdőcsúcs s', type: 'text' }, { key: 't', label: 'Célcsúcs (üres: a legtávolabbi)', type: 'text' }],
  inputHelp: GHELP,
  validate: bfsValidate,
  legend: [{ s: 'visit', label: 'felfedezett, a sorban vár' }, { s: 'active', label: 'u: feldolgozás alatt / vizsgált él' }, { s: 'done', label: 'feldolgozott' },
    { s: 'ok', label: 'BFS-fa éle (zöld)' }, { s: 'new', label: 'most beírt d, p' }, { s: 'path', label: 'legrövidebb út' }, { s: 'bad', label: 'nem elérhető' }],
  notes: '<p><b>Lépésszám:</b> minden elérhető csúcs pontosan egyszer kerül be a sorba és egyszer jön ki; kivételkor a szomszédsági listáját egyszer bejárjuk. ' +
    'Összesen O(n + e) listával (irányítatlan gráfban minden él kétszer, mindkét végéből vizsgálódik), mátrixszal O(n²). ' +
    'A sorban a d értékek mindig monoton nem csökkenők, és az eleje és a vége legfeljebb 1-gyel tér el – ezt a lejátszás közben a sor paneljén és a táblázaton is ellenőrizheted.</p>',
  run: bfsRun
};

export const parosGraf = {
  title: 'Páros gráf felismerése BFS-sel',
  intro: '<p>Komponensenként BFS (csúcsok és szomszédok <b>ábécérendben</b>, itt számok szerint), közben minden csúcsot d paritása szerint színezünk: ' + C('A', CA) + ' = páros, ' + C('B', CB) + ' = páratlan d. ' +
    'Utána minden élt megnézünk: ha egy él két végpontja azonos színű, a két fa-útból páratlan kört (tanút) építünk.</p>',
  code: BIP_CODE,
  scenarios: BIP_SC,
  inputs: [{ key: 'E', label: 'Élek (irányítatlan, A-B), izolált csúcs: csak a neve', type: 'textarea', wide: true }],
  inputHelp: GHELP,
  validate: function (p) { makeGraph(p.E, { need: 'undir' }); },
  legend: [{ s: CA, label: 'A osztály (páros d)' }, { s: CB, label: 'B osztály (páratlan d)' }, { s: 'ok', label: 'BFS-fa éle' }, { s: 'bad', label: 'azonos osztályú végpontok' }, { s: 'path', label: 'páratlan kör (tanú)' }],
  notes: '<p>Az élellenőrzés e lépés, a BFS O(n + e), a közös ős keresése legfeljebb O(n): összesen <b>O(n + e)</b>. ' +
    'Az ütköző él mindig egy rétegen belül fut (d[u] = d[v]), ezért a két fa-út egyforma hosszú, és a kör hossza 2(d[u] − d[z]) + 1, páratlan.</p>',
  run: bipRun
};

export const melysegi = {
  title: 'Mélységi bejárás (DFS) lépésenként',
  layout: 'wide',
  intro: '<p>A csúcsok mellett: <b>mszám/bszám</b>. Világoskék = nyitott (a veremben van), kék = a verem teteje (az aktuális Mélyít-hívás), halványzöld = befejezett; ' +
    'vastag keret = DFS-fa gyökere. A főciklus a csúcsokat, Mélyít a <b>szomszédokat ábécérendben</b> veszi.</p>',
  code: DFS_CODE,
  scenarios: DFS_SC,
  inputs: [{ key: 'E', label: 'Élek (A-B vagy A>B)', type: 'textarea', wide: true }],
  inputHelp: GHELP,
  validate: dfsValidate(null),
  legend: [{ s: 'visit', label: 'nyitott (veremben)' }, { s: 'active', label: 'verem teteje / vizsgált él' }, { s: 'done', label: 'befejezett' }, { s: 'ok', label: 'faél' }, { s: 'new', label: 'most beírt szám' }],
  notes: '<p>Minden csúcsra pontosan egyszer hívjuk meg a Mélyít-et (mszám = 0 csak egyszer teljesül), és Mélyít(u) egyszer járja be u szomszédsági listáját: összesen <b>O(n + e)</b> listával, <b>O(n²)</b> mátrixszal. ' +
    'A zárójelezés panelen a „(u” a belépés (mszám), az „u)” a kilépés (bszám) – a zárójelek helyesen ágyazódnak egymásba.</p>',
  run: function (p, R) { dfsRun(p, R, 'basic'); }
};

export const elosztalyozas = {
  title: 'Élek osztályozása DFS közben',
  layout: 'wide',
  intro: '<p>DFS (szomszédok ábécérendben), és minden élt a vizsgálat pillanatában osztályozunk: ' + C('fa', 'ok') + ' (zöld), ' + C('vissza', 'bad') + ' (piros szaggatott), ' +
    C('előre', 'pivot') + ' (lila pontozott), ' + C('kereszt', 'cmp') + ' (sárga szaggatott). Az üzenet mindig megmondja, melyik szabály döntött és miért.</p>',
  code: CLS_CODE,
  scenarios: CLS_SC,
  inputs: [{ key: 'E', label: 'Élek (A>B irányított; A-B irányítatlan is lehet)', type: 'textarea', wide: true }],
  inputHelp: GHELP,
  validate: dfsValidate(null),
  legend: [{ s: 'ok', label: 'faél' }, { s: 'bad', label: 'visszaél' }, { s: 'pivot', label: 'előreél' }, { s: 'cmp', label: 'keresztél' }, { s: 'visit', label: 'nyitott csúcs' }, { s: 'done', label: 'befejezett csúcs' }],
  notes: '<p>Az osztályozás nem drágítja a DFS-t: minden élnél csak két számot (mszám[v], bszám[v], illetve mszám[u]) nézünk meg, így összesen O(n + e). ' +
    'Visszaél ⇔ irányított kör; DAG-ban tehát csak fa-, előre- és keresztél van.</p>',
  run: function (p, R) { dfsRun(p, R, 'cls'); }
};

export const korkereses = {
  title: 'Kör keresése DFS-sel',
  layout: 'wide',
  intro: '<p>DFS (szomszédok ábécérendben); az első visszaélnél megállunk, és a v ⇝ u fa-útból plusz az (u, v) élből kirajzoljuk a kört (türkiz). ' +
    'Irányítatlan gráfban a szülőbe vezető élt kihagyjuk. Ha a DFS visszaél nélkül véget ér, a gráf körmentes.</p>',
  code: KOR_CODE,
  scenarios: KOR_SC,
  inputs: [{ key: 'E', label: 'Élek (A>B irányított vagy A-B irányítatlan)', type: 'textarea', wide: true }],
  inputHelp: GHELP,
  validate: dfsValidate(null),
  legend: [{ s: 'visit', label: 'nyitott (veremben)' }, { s: 'active', label: 'verem teteje / vizsgált él' }, { s: 'done', label: 'befejezett' }, { s: 'ok', label: 'faél' }, { s: 'bad', label: 'visszaél' }, { s: 'path', label: 'a megtalált kör' }],
  notes: '<p>Lépésszám O(n + e). Irányított gráfban a befejezett csúcsba mutató él (előre- vagy keresztél) nem jelez kört; csak a <b>nyitott</b> csúcsba mutató él (visszaél). ' +
    'Irányítatlan gráfban a szülőhöz vezető faélt ki kell hagyni, különben minden él „kör” lenne.</p>',
  run: function (p, R) { dfsRun(p, R, 'kor'); }
};

export const topologikusDfs = {
  title: 'Topologikus sorrend DFS-sel',
  layout: 'wide',
  intro: '<p>DFS (csúcsok és ki-szomszédok <b>ábécérendben</b>); amikor egy csúcs befejeződik, az L lista <b>elejére</b> kerül, így a végén L a csökkenő bszám szerinti sorrend. ' +
    'A felirat: mszám/bszám. Ha a DFS visszaélt talál, a gráfban kör van, és topologikus sorrend nem létezik.</p>',
  code: TOPO_CODE,
  scenarios: TOPO_SC,
  inputs: [{ key: 'E', label: 'Irányított élek (A>B)', type: 'textarea', wide: true }],
  inputHelp: GHELP,
  validate: dfsValidate('dir'),
  legend: [{ s: 'visit', label: 'nyitott (veremben)' }, { s: 'active', label: 'verem teteje / vizsgált él' }, { s: 'done', label: 'befejezett (L-ben)' }, { s: 'new', label: 'most L elejére került' }, { s: 'ok', label: 'faél' }, { s: 'path', label: 'kör (ha van)' }],
  notes: '<p>Lépésszám: egy DFS, <b>O(n + e)</b>; az L elejére szúrás O(1). Az öltözködés példában a befejezési számok: cipő 1, zakó 2, öv 3, nadrág 4, alsónadrág 5, nyakkendő 6, ing 7, zokni 8 – ' +
    'a csökkenő sorrend: zokni, ing, nyakkendő, alsónadrág, nadrág, öv, zakó, cipő. A topologikus sorrend általában nem egyértelmű: a Kahn-algoritmus ugyanerre a gráfra mást ad.</p>',
  run: function (p, R) { dfsRun(p, R, 'topo'); }
};

export const topologikusKahn = {
  title: 'Kahn-algoritmus (forrás-elhagyás)',
  layout: 'wide',
  intro: '<p>Minden csúcs aktuális befokát nyilvántartjuk (felirat és táblázat). A 0 befokú csúcsokat (forrásokat) egy S sorban tartjuk – kezdetben ábécérendben –, ' +
    'kivesszük, kiírjuk L végére, és „elhagyjuk” a kimenő éleit (szürke). Ha S előbb ürül ki, mint hogy minden csúcsot kiírtunk volna, kör van.</p>',
  code: KAHN_CODE,
  scenarios: KAHN_SC,
  inputs: [{ key: 'E', label: 'Irányított élek (A>B)', type: 'textarea', wide: true }],
  inputHelp: GHELP,
  validate: dfsValidate('dir'),
  legend: [{ s: 'visit', label: 'forrás, S-ben vár' }, { s: 'active', label: 'u / az éppen elhagyott él' }, { s: 'done', label: 'kiírva (L-ben)' }, { s: 'dim', label: 'elhagyott él' }, { s: 'bad', label: 'elakadt csúcs (kör)' }, { s: 'path', label: 'a megtalált kör' }],
  notes: '<p>Lépésszám <b>O(n + e)</b>: a befokok kiszámítása egy menet az éleken, utána minden csúcs egyszer kerül S-be és ki onnan, és minden élnél pontosan egyszer csökkentünk befokot. ' +
    'A helyesség a tétel indoklásából jön: DAG-ban mindig van forrás, és egy forrás elhagyása után a maradék is DAG.</p>',
  run: kahnRun
};
