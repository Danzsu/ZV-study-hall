import { layoutPanel, util as U } from './engine.js';

var chip = U.chip;
var esc = U.esc;
var INF = Infinity;

/* szám kiírása: ∞, −∞, Unicode mínusz */
function fN(x) {
  if (x === INF) return '∞';
  if (x === -INF) return '−∞';
  if (x === null || x === undefined || x === '') return '–';
  return x < 0 ? '−' + (-x) : String(x);
}

/* összeg második tagja: negatív szám zárójelben */
function fP(x) { return (typeof x === 'number' && x < 0 && isFinite(x)) ? '(' + fN(x) + ')' : fN(x); }

function sum2(a, b) { return fN(a) + ' + ' + fP(b); }

function sv(x) { return String(x === undefined || x === null ? '' : x).trim(); }

function ed(u, v) { return '(' + esc(u) + ', ' + esc(v) + ')'; }

/* névelő egy csúcsnév elé (az s, az a, a b, az 1, a 2 …) */
function az(x) {
  var t = String(x).toLowerCase();
  if (/^\d+$/.test(t)) { var q = +t; return (q === 1 || t.charAt(0) === '5' || (q >= 1000 && q < 2000)) ? 'az' : 'a'; }
  if (t.length === 1) return /[aáeéiíoóöőuúüűflmnrsxy]/.test(t) ? 'az' : 'a';
  return /^[aáeéiíoóöőuúüű]/.test(t) ? 'az' : 'a';
}

function Az(x) { var a = az(x); return a.charAt(0).toUpperCase() + a.slice(1); }

/* „Az (s, a) él” / „A (b, a) él” */
function Ed(u, v) { return Az(u) + ' ' + ed(u, v); }

function pathStr(P) { return P.map(esc).join(' → '); }
var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

function supNum(k) { return String(k).split('').map(function (c) { return SUP[c] || c; }).join(''); }

/* "s, a, s>a:4, a-b:2" – a magában álló név izolált csúcs (és a csúcssorrendet is rögzíti) */
function parseGraph(str) {
  var src = String(str === undefined || str === null ? '' : str).replace(/[−–]/g, '-');
  var nodes = [], seen = {}, edges = [];
  var addN = function (x) { if (!seen[x]) { seen[x] = 1; nodes.push(x); } };
  src.split(/[,;\n]+/).forEach(function (tok) {
    tok = tok.trim(); if (!tok) return;
    if (/^[^\s:>\-]+$/.test(tok)) { addN(tok); return; }
    var g = U.parseEdges(tok);
    g.nodes.forEach(addN);
    edges.push(g.edges[0]);
  });
  return { nodes: nodes, edges: edges };
}

function topoKahn(nodes, edges) {
  var indeg = {}, out = {};
  nodes.forEach(function (x) { indeg[x] = 0; out[x] = []; });
  edges.forEach(function (e) { indeg[e.v]++; out[e.u].push(e); });
  var deg = U.clone(indeg);
  var Q = nodes.filter(function (x) { return indeg[x] === 0; }), order = [], steps = [];
  var Q0 = Q.slice();
  while (Q.length) {
    var u = Q.shift(); order.push(u);
    var dec = [], fresh = [];
    out[u].forEach(function (e) {
      deg[e.v]--; dec.push({ v: e.v, to: deg[e.v] });
      if (deg[e.v] === 0) { Q.push(e.v); fresh.push(e.v); }
    });
    steps.push({ u: u, dec: dec, fresh: fresh });
  }
  return { order: order, steps: steps, indeg: indeg, sources: Q0, ok: order.length === nodes.length };
}

function checkGraph(g, o) {
  o = o || {};
  var maxN = o.maxN || 10, maxE = o.maxE || 30;
  if (!g.nodes.length) throw new Error('Adj meg legalább egy élt (például s>a:4).');
  if (g.nodes.length > maxN) throw new Error('Legfeljebb ' + maxN + ' csúcs legyen (most ' + g.nodes.length + ' van), hogy az ábra olvasható maradjon.');
  if (g.edges.length > maxE) throw new Error('Legfeljebb ' + maxE + ' él legyen (most ' + g.edges.length + ' van).');
  var pairs = {};
  g.edges.forEach(function (e) {
    var nm = e.u + (e.dir ? '>' : '-') + e.v;
    if (e.w === null || e.w === undefined || !isFinite(e.w)) throw new Error('Minden élnek adj súlyt: „' + nm + '” (minta: ' + e.u + (e.dir ? '>' : '-') + e.v + ':3).');
    if (Math.floor(e.w) !== e.w) throw new Error('Az élsúlyok egész számok legyenek („' + nm + ':' + e.w + '”).');
    if (Math.abs(e.w) > 999) throw new Error('Az élsúlyok abszolút értéke legfeljebb 999 legyen.');
    if (e.u === e.v) throw new Error('Hurokél nem lehet: „' + nm + '”.');
    if (o.directed && !e.dir) throw new Error('Itt irányított éleket adj meg (u>v:w alakban): „' + nm + '”.');
    if (o.nonneg && e.w < 0) throw new Error('A Dijkstra-algoritmushoz nemnegatív élsúlyok kellenek: „' + nm + ':' + e.w + '”. (A „Dijkstra negatív éllel” léptető megmutatja, mi romlik el.)');
    var k1 = e.u + '\u0001' + e.v, k2 = e.v + '\u0001' + e.u;
    if (pairs[k1] || (!e.dir && pairs[k2])) throw new Error('Ismétlődő él: „' + nm + '”.');
    pairs[k1] = 1; if (!e.dir) pairs[k2] = 1;
  });
  if (o.s !== undefined) {
    if (!o.s) throw new Error('Add meg a kezdőcsúcsot (s).');
    if (g.nodes.indexOf(o.s) < 0) throw new Error('A kezdőcsúcs („' + o.s + '”) nem szerepel a gráfban.');
  }
  if (o.t) { if (g.nodes.indexOf(o.t) < 0) throw new Error('A cél („' + o.t + '”) nem szerepel a gráfban.'); }
  if (o.dag) {
    var T = topoKahn(g.nodes, g.edges);
    if (!T.ok) {
      var rest = g.nodes.filter(function (x) { return T.order.indexOf(x) < 0; });
      throw new Error('A gráf nem DAG: van benne irányított kör (a körben vagy utána lévő csúcsok: ' + rest.join(', ') + ').');
    }
  }
}

function circlePos(ids) {
  var n = ids.length, r = n <= 2 ? 80 : n <= 4 ? 105 : n <= 6 ? 130 : n <= 8 ? 150 : 165;
  var start = n === 4 ? -3 * Math.PI / 4 : -Math.PI / 2;
  var P = U.circle(ids, 0, 0, r, start), out = {};
  ids.forEach(function (id) {
    var x = P[id].x, y = P[id].y, sp;
    if (Math.abs(y) >= Math.abs(x) * 0.75) sp = y < 0 ? 't' : 'b'; else sp = x < 0 ? 'l' : 'r';
    out[id] = { x: x, y: y, sp: sp };
  });
  return out;
}

/* g: {nodes, edges}; pos: {id:[x,y,subPos]} (opcionális); bends: {'u>v': hajlítás} */
function buildG(g, pos, bends, ids0) {
  var ids = (ids0 || g.nodes).slice(), P = {};
  var havePos = pos && ids.every(function (id) { return pos[id]; });
  if (havePos) ids.forEach(function (id) { var q = pos[id]; P[id] = { x: q[0], y: q[1], sp: q[2] || 't' }; });
  else P = circlePos(ids);
  var edges = g.edges.map(function (e, i) { return { u: e.u, v: e.v, w: e.w, dir: e.dir, i: i, bend: 0 }; });
  edges.forEach(function (e) {
    if (e.dir && edges.some(function (f) { return f.dir && f.u === e.v && f.v === e.u; })) e.bend = 0.16;
    if (havePos && bends && bends[e.u + '>' + e.v] !== undefined) e.bend = bends[e.u + '>' + e.v];
  });
  var out = {};
  ids.forEach(function (id) { out[id] = []; });
  edges.forEach(function (e) { out[e.u].push({ e: e, to: e.v }); if (!e.dir) out[e.v].push({ e: e, to: e.u }); });
  return { ids: ids, pos: P, edges: edges, out: out };
}

function edgeOf(G, u, v) {
  for (var i = 0; i < G.edges.length; i++) {
    var e = G.edges[i];
    if ((e.u === u && e.v === v) || (!e.dir && e.u === v && e.v === u)) return e;
  }
  return null;
}

/* s ⇝ t út a p mutatók mentén (null, ha nincs) */
function pathTo(par, s, t, n) {
  if (t === null || t === undefined) return null;
  var P = [t], x = t, guard = 0;
  while (x !== s && par[x] !== null && par[x] !== undefined && guard++ <= n + 1) { x = par[x]; P.unshift(x); }
  return P[0] === s ? P : null;
}

function pathEdges(G, P) {
  var es = [];
  for (var i = 1; i < (P || []).length; i++) { var e = edgeOf(G, P[i - 1], P[i]); if (e) es.push(e); }
  return es;
}
var SIDE = 720;
var ZOOM0 = 1.25;
var GAP = 18;

function autoScale(R, rowsSpec) {
  var bb = {};
  R.frames.forEach(function (f) {
    f.scene.forEach(function (p) {
      if (p.type === 'text') return;
      var L = layoutPanel(p); if (!L.bb || !isFinite(L.bb.x0)) return;
      var b = bb[p.id];
      if (!b) bb[p.id] = { x0: L.bb.x0, x1: L.bb.x1 }; else { b.x0 = Math.min(b.x0, L.bb.x0); b.x1 = Math.max(b.x1, L.bb.x1); }
    });
  });
  rowsSpec.forEach(function (rw) {
    var ids = rw[0], avail = rw[1], mx = rw[2] || 1, tot = 0, k = 0, sc = {};
    ids.forEach(function (id) { if (bb[id]) { tot += bb[id].x1 - bb[id].x0 + 20; k++; } });
    if (!k) return;
    var common = (avail - GAP * (k - 1)) / (ZOOM0 * tot);
    ids.forEach(function (id) {
      if (!bb[id]) return;
      var alone = avail / (ZOOM0 * (bb[id].x1 - bb[id].x0 + 20));
      sc[id] = Math.floor(Math.min(mx, common >= 0.66 ? common : alone) * 100) / 100;
    });
    R.frames.forEach(function (f) { f.scene.forEach(function (p) { if (sc[p.id] !== undefined && sc[p.id] < 1) p.scale = sc[p.id]; }); });
  });
}

/* utolsó kocka: a nem-fa élek halványak, a kiemelt út türkiz */
function finalEs(G, par, P) {
  var es = {};
  G.edges.forEach(function (e) { es[e.i] = (par[e.v] === e.u || (!e.dir && par[e.u] === e.v)) ? 'done' : 'dim'; });
  pathEdges(G, P).forEach(function (e) { es[e.i] = 'path'; });
  return es;
}

/* o: {d, p, ns, es, marks, title, scale, wl (élfeliratok), sub (csúcsfeliratok)} */
function gPanel(G, o) {
  var nodes = G.ids.map(function (id) {
    var P = G.pos[id], nd = { id: id, label: id, x: P.x, y: P.y, subPos: P.sp || 't' };
    var sub = (o.sub && o.sub[id] !== undefined) ? o.sub[id] : (o.d ? 'd=' + fN(o.d[id]) : null);
    if (sub !== null && sub !== undefined && sub !== '') nd.sub = sub;
    if (o.ns && o.ns[id]) nd.s = o.ns[id];
    if ((o.bold && o.bold[id]) || nd.s === 'path') nd.bold = true;
    return nd;
  });
  var edges = G.edges.map(function (e) {
    var s = (o.es && o.es[e.i]) || null;
    if (!s && o.p && (o.p[e.v] === e.u || (!e.dir && o.p[e.u] === e.v))) s = 'tree';
    var x = { u: e.u, v: e.v, w: o.wl ? o.wl[e.i] : fN(e.w), dir: e.dir, k: 'e' + e.i };
    /* a súlyfelirat távolsága az éltől: meredek élnél a felirat szélességétől függ */
    var A = G.pos[e.u], B = G.pos[e.v], dx = B.x - A.x, dy = B.y - A.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
    x.lo = Math.max(11, Math.round(5 + Math.abs(dy / L) * U.textW(x.w, 14) / 2 + Math.abs(dx / L) * 6));
    if (e.bend) x.bend = e.bend;
    if (s) x.s = s;
    return x;
  });
  var pn = { type: 'graph', id: 'G', title: o.title || 'Gráf', nodes: nodes, edges: edges };
  if (o.marks && o.marks.length) pn.marks = o.marks;
  if (o.scale && o.scale !== 1) pn.scale = o.scale;
  return pn;
}

/* d-táblázat: rows = [{h, v:{id:szöveg}, s:{id:állapot}}]; o.p: p mutatók alsó sora */
function hPanel(G, rows, o) {
  var R2 = [], st = {}, rh = [], rs = {};
  rows.forEach(function (r, i) {
    rh.push(r.h);
    R2.push(G.ids.map(function (id, j) {
      if (r.s && r.s[id]) st[i + ',' + j] = r.s[id];
      var v = r.v[id]; return v === undefined || v === null ? '' : v;
    }));
  });
  if (o.cur !== undefined && o.cur !== null) rs[o.cur] = 'active';
  if (o.p) {
    var pi = R2.length;
    rh.push('p');
    R2.push(G.ids.map(function (id, j) {
      if (o.pNew === id) st[pi + ',' + j] = 'new';
      var x = o.p[id]; return x === null || x === undefined ? '–' : x;
    }));
    rs[pi] = 'ok';
  }
  var pn = { type: 'table', id: 'T', title: o.title || '', colHead: G.ids.slice(), rowHead: rh, rows: R2, states: st, rowStates: rs, minW: 36 };
  if (o.corner) pn.corner = o.corner;
  if (o.scale && o.scale !== 1) pn.scale = o.scale;
  return pn;
}

function snapD(G, d, skip) {
  var v = {};
  G.ids.forEach(function (id) { v[id] = (skip && skip[id]) ? '' : fN(d[id]); });
  return v;
}

function distList(ids, d) { return ids.map(function (id) { return esc(id) + ': ' + fN(d[id]); }).join(', '); }

function parList(ids, par) {
  var a = ids.filter(function (id) { return par[id] !== null && par[id] !== undefined; }).map(function (id) { return 'p[' + esc(id) + '] = ' + esc(par[id]); });
  return a.length ? a.join(', ') : 'nincs';
}

function parVar(ids, par) {
  var a = ids.filter(function (id) { return par[id] !== null && par[id] !== undefined; }).map(function (id) { return id + '←' + par[id]; });
  return a.length ? a.join(' ') : '–';
}

/* automatikus cél: a legnagyobb (véges) d értékű csúcs */
function pickT(ids, d, s, t, maxMode) {
  t = sv(t);
  if (t && ids.indexOf(t) >= 0) return t;
  var best = null;
  ids.forEach(function (id) {
    if (id === s || !isFinite(d[id])) return;
    if (best === null || d[id] > d[best]) best = id;
  });
  return best;
}
/* közös bemenetek */
var IN_E = { key: 'E', label: 'Élek (u>v:w irányított, u-v:w irányítatlan; vesszővel elválasztva)', type: 'textarea', wide: true };
var IN_S = { key: 's', label: 'Kezdőcsúcs (s)', type: 'text' };
var IN_T = { key: 't', label: 'Kiemelt út célja (üresen: a legtávolabbi csúcs)', type: 'text' };
var HELP_G = 'Példa: <code>s>a:4, s>b:1, b>a:2</code>. Egy magában álló név (pl. <code>x</code>) izolált csúcs; ' +
  'a csúcsok sorrendje (a táblázat oszlopai) az első előfordulás sorrendje, ezért a csúcsokat előre is felsorolhatod: <code>s, a, b, s>b:1, …</code>. ' +
  'Legfeljebb 10 csúcs, egész súlyok. A csúcsok körben helyezkednek el.';
var LEG_SP = [
  { s: 'active', label: 'u: aktuális csúcs' }, { s: 'cmp', label: 'v: a relaxált él végpontja' },
  { s: 'visit', label: 'elért csúcs (d < ∞)' }, { s: 'done', label: 'kész csúcs' }, { s: 'new', label: 'most javult' },
  { s: 'ok', label: 'fa-él: p[v] = u' }, { s: 'path', label: 'kiemelt legrövidebb út' }, { s: 'dim', label: 'nem elérhető' }
];

function orderPanel(L, cur, okSet, title) {
  var html = L.map(function (a, i) {
    var st = i === cur ? 'active' : (okSet && okSet[i] ? 'ok' : null);
    return chip('(' + a.u + ', ' + a.v + ')', st);
  }).join(' ');
  return { type: 'text', id: 'O', title: title || 'Relaxálási sorrend (egy menet)', html: '<p>' + html + '</p>', br: true };
}

function dirList(G) {
  var L = [];
  G.edges.forEach(function (e) { L.push({ e: e, u: e.u, v: e.v, w: e.w }); if (!e.dir) L.push({ e: e, u: e.v, v: e.u, w: e.w }); });
  return L;
}
var DAG_CODE = [
  'Határozzuk meg a csúcsok egy topologikus sorrendjét.',
  'd[s] ← 0; minden más v-re d[v] ← ∞',
  'minden u csúcsra, topologikus sorrendben :',
  '  minden (u, v) ∈ E :',
  '    relaxáljuk az (u, v) élt',
  'Relaxálás(u, v):   ▷ a közelítés definíciója',
  '  ha d[u] + w(u, v) < d[v] akkor',
  '    d[v] ← d[u] + w(u, v); p[v] ← u'
];

function dagRun(p, R, mode) {
  var maxM = mode === 'max';
  var s = sv(p.s), g = parseGraph(p.E);
  checkGraph(g, { s: s, directed: true, dag: true, t: sv(p.t) });
  var T = topoKahn(g.nodes, g.edges);
  var G = buildG(g, p.pos, p.bend, T.order), ids = G.ids, n = ids.length;
  var NONE = maxM ? -INF : INF;
  var L = { topo: 1, init: 2, foru: 3, fore: 4, cmp: maxM ? [4, 5] : [5, 7], upd: maxM ? [5, 6] : [5, 8] };
  var d = {}, par = {}, doneS = {}, order = [], removed = {};
  ids.forEach(function (id) { d[id] = NONE; par[id] = null; });
  var deg = U.clone(T.indeg);
  var rows = [];
  var cnt = { rel: 0, ok: 0 };
  var scale = 1;
  var phase = 1;
  var cmpS = maxM ? '>' : '<', ncmpS = maxM ? '≤' : '≥';
  var unitS = p.unit ? ' ' + p.unit : '';
  function F(line, msg, o) {
    o = o || {};
    var ns = {}, sub = null, es = o.es || {};
    if (phase === 1) {
      sub = {};
      ids.forEach(function (id) { sub[id] = removed[id] ? '' : 'befok=' + deg[id]; ns[id] = removed[id] ? 'dim' : (deg[id] === 0 ? 'visit' : null); });
      G.edges.forEach(function (e) { if (removed[e.u] && !es[e.i]) es[e.i] = 'dim'; });
    } else {
      ids.forEach(function (id) { ns[id] = doneS[id] ? 'done' : (isFinite(d[id]) ? 'visit' : null); });
    }
    if (o.ns) Object.keys(o.ns).forEach(function (k) { ns[k] = o.ns[k]; });
    var last = rows.length - 1;
    var rr = rows.map(function (r, i) { var q = { h: r.h, v: r.v, s: U.clone(r.s) || {} }; if (i === last && o.cell) q.s[o.cell] = 'new'; return q; });
    var lst = order.map(function (x) { return { v: x, s: o.curU === x ? 'active' : (phase === 2 && doneS[x] ? 'done' : null) }; });
    var sc = [
      { type: 'list', id: 'TS', title: 'Topologikus sorrend', items: lst, style: 'plain', empty: '(még üres)' },
      gPanel(G, { d: phase === 2 ? d : null, sub: sub, p: phase === 2 ? par : null, ns: ns, es: es, title: maxM ? 'DAG (élsúly: időtartam / súly)' : 'DAG', scale: scale }),
      hPanel(G, rr, { p: phase === 2 ? par : null, pNew: o.pNew, title: 'd értékek: soronként a feldolgozott csúcs; alul p', corner: 'csúcs', scale: scale, cur: rows.length ? last : null })
    ];
    sc[1].br = true;
    R.frame({
      scene: sc, line: line, msg: msg,
      vars: { u: o.u || '–', '(u, v)': o.uv || '–', 'd[u] + w(u, v)': o.sum || '–', 'd[v]': o.dv || '–', sorrend: order.join(', ') || '–' },
      stats: { 'relaxálás': cnt.rel, 'sikeres relaxálás': cnt.ok, 'feldolgozott csúcs': Object.keys(doneS).length }
    });
  }
  /* 1. fázis: topologikus sorrend forrás-elhagyással */
  F(L.topo, '1. lépés: topologikus sorrend <b>forrás-elhagyással</b>. A csúcsok mellett az aktuális befokuk áll; a 0 befokúak (források) világoskékek: ' +
    T.sources.map(function (x) { return chip(x, 'visit'); }).join(' ') + '.');
  T.steps.forEach(function (st, k) {
    order.push(st.u);
    var decTxt = st.dec.map(function (x) { return esc(x.v) + ': ' + (x.to + 1) + ' → ' + x.to; }).join(', ');
    st.dec.forEach(function (x) { deg[x.v] = x.to; });
    removed[st.u] = true;
    var es = {}; G.out[st.u].forEach(function (a) { es[a.e.i] = 'active'; });
    var ns = {}; ns[st.u] = 'active';
    F(L.topo, 'Kiveszünk egy 0 befokú csúcsot: ' + chip(st.u, 'active') + ' lesz a sorrend ' + (k + 1) + '. eleme. ' +
      (st.dec.length ? 'Kimenő éleit töröljük, a ki-szomszédok befoka csökken (' + decTxt + ').' : 'Nincs kimenő éle.') +
      (st.fresh.length ? ' Új forrás: ' + st.fresh.map(esc).join(', ') + '.' : ''), { es: es, ns: ns, curU: st.u });
  });
  F(L.topo, 'Kész a topologikus sorrend: <b>' + order.map(esc).join(', ') + '</b>. Minden él előre mutat ebben a sorrendben (a táblázat oszlopai is ebben a sorrendben állnak). Ez O(n + e) lépés volt.');
  /* 2. fázis */
  phase = 2;
  d[s] = 0;
  rows.push({ h: 'kezdet', v: snapD(G, d), s: {} });
  F(L.init, 'd[' + esc(s) + '] ← 0, minden más csúcsra d ← ' + fN(NONE) + (maxM ? ' (leghosszabb útnál −∞ a „még nincs út” jele).' : '.'));
  var sIdx = order.indexOf(s);
  order.forEach(function (u, k) {
    var skip = {}; ids.forEach(function (x) { if (doneS[x]) skip[x] = true; });
    rows.push({ h: u, v: snapD(G, d, skip), s: (function () { var o = {}; o[u] = 'done'; return o; })() });
    var marks = [{ node: u, label: 'u' }];
    var ns = {}; ns[u] = 'active';
    var outs = G.out[u];
    if (!isFinite(d[u])) {
      cnt.rel += outs.length;
      doneS[u] = true;
      F([L.foru, L.fore], 'A sorrendben a ' + (k + 1) + '. csúcs: u = ' + chip(u, 'active') + ', d[u] = ' + fN(d[u]) + ': u s-ből <b>nem érhető el</b>' +
        (k < sIdx ? ' (a topologikus sorrendben s előtt áll)' : '') + '. ' +
        (outs.length ? 'Kimenő éleinek (' + outs.map(function (a) { return ed(u, a.to); }).join(', ') + ') relaxálása semmit nem változtat, mert ' + fN(NONE) + ' + w = ' + fN(NONE) + '.' : 'Kimenő éle sincs.'),
        { ns: ns, marks: marks, u: u, curU: u });
      return;
    }
    F(L.foru, 'A sorrendben a ' + (k + 1) + '. csúcs: u = ' + chip(u, 'active') + '. d[u] = ' + fN(d[u]) + ' már végleges, mert minden u-ba mutató él kezdőpontja korábban sorra került.' +
      (outs.length ? ' Relaxáljuk a kimenő éleit: ' + outs.map(function (a) { return ed(u, a.to); }).join(', ') + '.' : ' Nincs kimenő éle.'),
      { ns: ns, marks: marks, u: u, curU: u });
    outs.forEach(function (a) {
      var v = a.to, w = a.e.w;
      cnt.rel++;
      var nd = d[u] + w, better = maxM ? nd > d[v] : nd < d[v];
      var es = {}; es[a.e.i] = 'active';
      var ns2 = {}; ns2[u] = 'active'; ns2[v] = 'cmp';
      F(L.cmp, Ed(u, v) + ' él relaxálása: d[u] + w(u, v) = ' + sum2(d[u], w) + ' = ' + fN(nd) + ' ' + (better ? cmpS : ncmpS) + ' d[' + esc(v) + '] = ' + fN(d[v]) +
        (better ? ' → javítunk' + (maxM ? ' (hosszabb utat találtunk).' : '.') : ' → nem javít, d[' + esc(v) + '] marad.') +
        (maxM && p.unit ? ' (Ha ' + esc(u) + ' a t = ' + fN(d[u]) + ' időpontban kezdődik és ' + w + unitS + 'ig tart, ' + esc(v) + ' legkorábban t = ' + fN(nd) + '-kor kezdődhet.)' : ''),
        { es: es, ns: ns2, marks: marks, u: u, curU: u, uv: '(' + u + ', ' + v + ')', sum: fN(nd), dv: fN(d[v]) });
      if (better) {
        var old = par[v];
        d[v] = nd; par[v] = u; cnt.ok++;
        rows[rows.length - 1].v[v] = fN(nd);
        var es2 = {}; es2[a.e.i] = 'tree';
        var ns3 = {}; ns3[u] = 'active'; ns3[v] = 'new';
        F(L.upd, 'd[' + esc(v) + '] ← ' + fN(nd) + ', p[' + esc(v) + '] ← ' + esc(u) + '.' + (old !== null ? ' A korábbi ' + ed(old, v) + ' fa-él kiesik.' : ''),
          { es: es2, ns: ns3, marks: marks, u: u, curU: u, cell: v, pNew: v, uv: '(' + u + ', ' + v + ')', sum: fN(nd), dv: fN(nd) });
      }
    });
    doneS[u] = true;
  });
  /* eredmény */
  var t = pickT(ids, d, s, p.t, maxM), P = pathTo(par, s, t, n);
  var es = finalEs(G, par, P), ns = {};
  ids.forEach(function (id) { ns[id] = isFinite(d[id]) ? 'done' : 'dim'; });
  (P || []).forEach(function (x) { ns[x] = 'path'; });
  var unreach = ids.filter(function (id) { return !isFinite(d[id]); });
  var msg = '<span class="ok">Kész.</span> ' + (maxM ? 'Leghosszabb utak' : 'Távolságok') + ': ' + distList(ids, d) + '. ';
  if (maxM && p.unit && P) {
    msg += 'A projekt minimális időtartama d[' + esc(t) + '] = <b>' + fN(d[t]) + unitS + '</b>. A <b>kritikus út</b>: ' + pathStr(P) + '. Ha ezen bármelyik feladat csúszik, a projekt is csúszik; a többi feladatnak van tartaléka. ';
  } else if (P) {
    msg += 'Kiemelve a ' + (maxM ? 'leghosszabb' : 'legrövidebb') + ' s ⇝ ' + esc(t) + ' út: ' + pathStr(P) + ', hossza ' + fN(d[t]) + '. ';
  }
  if (unreach.length) msg += 'Nem elérhető (' + fN(NONE) + '): ' + unreach.map(esc).join(', ') + '. ';
  msg += 'Minden élt pontosan egyszer relaxáltunk (' + cnt.rel + ' relaxálás): O(n + e).';
  F(null, msg, { es: es, ns: ns });
}
var LEG_DAG = [{ s: 'active', label: 'u: soron következő csúcs' }, { s: 'cmp', label: 'v' }, { s: 'visit', label: 'forrás (1. fázis) / elért csúcs' },
  { s: 'done', label: 'feldolgozott csúcs' }, { s: 'new', label: 'most javult' }, { s: 'ok', label: 'fa-él (p)' }, { s: 'path', label: 'kiemelt út' }, { s: 'dim', label: 'törölt / nem elérhető' }];
var POS_DIJ = { s: [0, 100, 't'], a: [130, 0, 't'], b: [130, 200, 'b'], c: [320, 0, 't'], d: [320, 200, 'b'] };
var E_DIJ = 's>a:4, s>b:1, b>a:2, b>c:5, b>d:8, a>c:1, c>d:3';
var E_CLRS = 'r>s:5, r>t:3, s>t:2, s>x:6, t>x:7, t>y:4, t>z:2, x>y:-1, x>z:1, y>z:-2';
var POS_CLRS = { r: [0, 90, 't'], s: [100, 0, 't'], t: [100, 180, 'b'], x: [230, 0, 't'], y: [230, 110, 'r'], z: [340, 180, 'b'] };
var dagValidate = function (p) { checkGraph(parseGraph(p.E), { s: sv(p.s), directed: true, dag: true, t: sv(p.t) }); };
var DIJ_CODE = [
  'd[s] ← 0; minden más v-re d[v] ← ∞;   S ← ∅',
  'amíg S ≠ V :',
  '  u ← a V \\ S halmaz minimális d értékű csúcsa',
  '  S ← S ∪ {u}   ▷ u kész: d[u] = dist(s, u)',
  '  minden (u, v) ∈ E, v ∉ S :',
  '    ha d[u] + w(u, v) < d[v] akkor',
  '      d[v] ← d[u] + w(u, v); p[v] ← u'
];

function bfTruth(G, s, W) {
  var d = {}, par = {}, n = G.ids.length;
  G.ids.forEach(function (id) { d[id] = INF; par[id] = null; });
  d[s] = 0;
  var L = dirList(G);
  for (var i = 1; i < n; i++) L.forEach(function (a) { var w = W ? W(a.e) : a.w; if (d[a.u] + w < d[a.v]) { d[a.v] = d[a.u] + w; par[a.v] = a.u; } });
  var neg = L.some(function (a) { var w = W ? W(a.e) : a.w; return d[a.u] + w < d[a.v]; });
  return { d: d, par: par, neg: neg };
}

function pathLen(G, P, W) { var L = 0; pathEdges(G, P).forEach(function (e) { L += W ? W(e) : e.w; }); return L; }

function dijkstraRun(p, R, opt) {
  opt = opt || {};
  var neg = !!opt.neg;
  var s = sv(p.s), g = parseGraph(p.E);
  var c = neg ? (Number(p.c) || 0) : 0;
  checkGraph(g, { s: s, nonneg: !neg, t: sv(p.t) });
  var G = buildG(g, p.pos, p.bend), ids = G.ids, n = ids.length;
  var W = function (e) { return e.w + c; };
  var wl = null;
  if (c) { wl = {}; G.edges.forEach(function (e) { wl[e.i] = fN(e.w + c) + ' (' + fN(e.w) + ')'; }); }
  var d = {}, par = {}, inS = {}, done = [];
  ids.forEach(function (id) { d[id] = INF; par[id] = null; });
  d[s] = 0;
  var rows = [{ h: 'kezdet', v: snapD(G, d), s: {} }];
  var cnt = { sel: 0, cmp: 0, rel: 0, ok: 0 };
  var scale = 1;
  var gTitle = c ? 'Gráf (élsúly: w + ' + c + ', zárójelben az eredeti w)' : 'Gráf';
  function F(line, msg, o) {
    o = o || {};
    var ns = {};
    ids.forEach(function (id) { ns[id] = inS[id] ? 'done' : (d[id] < INF ? 'visit' : null); });
    if (o.ns) Object.keys(o.ns).forEach(function (k) { ns[k] = o.ns[k]; });
    var last = rows.length - 1;
    var rr = rows.map(function (r, i) { var q = { h: r.h, v: r.v, s: U.clone(r.s) || {} }; if (i === last && o.cell) q.s[o.cell] = 'new'; return q; });
    R.frame({
      scene: [gPanel(G, { d: d, p: par, ns: ns, es: o.es, title: gTitle, scale: scale, wl: wl, sub: o.sub }),
              hPanel(G, rr, { p: par, pNew: o.pNew, title: 'd értékek lépésenként; alul a p mutatók', corner: 'kész lesz', scale: scale, cur: o.noCur ? null : last })],
      line: line, msg: msg,
      vars: { u: o.u || '–', S: '{' + done.join(', ') + '}', '(u, v)': o.uv || '–', 'd[u] + w(u, v)': o.sum || '–', 'd[v]': o.dv || '–' },
      stats: { 'minimumválasztás': cnt.sel, 'összehasonlítás (min. keresése)': cnt.cmp, 'relaxálás': cnt.rel, 'sikeres relaxálás': cnt.ok }
    });
  }
  F(1, 'Kezdés: d[' + esc(s) + '] = 0, minden más csúcsra d = ∞, S = ∅ (még egyik csúcs sincs kész).' + (c ? ' Minden élsúlyhoz hozzáadtuk a c = ' + c + ' konstanst: az éleken w + c áll, zárójelben az eredeti w.' : ''), { noCur: true });
  while (done.length < n) {
    var cand = ids.filter(function (id) { return !inS[id]; });
    var u = cand[0];
    cand.forEach(function (id) { if (d[id] < d[u]) u = id; });
    cnt.sel++; cnt.cmp += cand.length - 1;
    var candTxt = cand.map(function (id) { return esc(id) + ' (' + fN(d[id]) + ')'; }).join(', ');
    var ties = cand.filter(function (id) { return d[id] === d[u]; });
    var nsC = {}; cand.forEach(function (id) { nsC[id] = d[id] < INF ? 'cmp' : null; });
    if (d[u] === INF) {
      /* a maradék csúcsok nem érhetők el */
      cand.forEach(function (id) { nsC[id] = 'dim'; });
      F([2, 3], 'S ≠ V, de a V \\ S halmaz minden csúcsára d = ∞: ' + cand.map(esc).join(', ') + ' s-ből <b>nem érhető el</b>. A pszeudokód szerint ezeket is sorra S-be tesszük, de az éleik relaxálása már semmit nem változtat (∞ + w nem kisebb semminél). ' +
        '(A gyakorlatban itt meg is állhatnánk.)', { ns: nsC, noCur: true });
      cand.forEach(function (x, q) {
        if (q > 0) { cnt.sel++; cnt.cmp += cand.length - q - 1; }   /* az elsőt már fent számoltuk */
        inS[x] = true; done.push(x);
        var skip = {}; done.forEach(function (y) { if (y !== x) skip[y] = true; });
        var o2 = {}; o2[x] = 'done';
        rows.push({ h: x, v: snapD(G, d, skip), s: o2 });
        var outs = G.out[x];
        cnt.rel += outs.filter(function (a) { return !inS[a.to]; }).length;
        var ns = {}; ns[x] = 'dim';
        F([3, 4, 5], 'u = ' + chip(x, 'dim') + ' (d = ∞) bekerül S-be. ' + (outs.length ? 'Kimenő élei (' + outs.map(function (a) { return ed(x, a.to); }).join(', ') + ') nem javítanak, mert d[u] = ∞.' : 'Nincs kimenő éle.'),
          { ns: ns, u: x, marks: [{ node: x, label: 'u' }] });
      });
      break;
    }
    nsC[u] = 'min';
    var tieTxt = ties.length > 1 ? ' <b>Holtverseny</b> (' + ties.map(esc).join(', ') + ' mind ' + fN(d[u]) + '): a szabály szerint a csúcsok felsorolási sorrendjében az elsőt választjuk, ez ' + esc(u) + '. (Bármelyik választás helyes eredményt adna.)' : '';
    F([2, 3], 'S ≠ V, folytatjuk. A V \\ S halmaz: ' + candTxt + '. A legkisebb d értékű csúcs: u = ' + chip(u, 'min') + ' (d = ' + fN(d[u]) + ').' + tieTxt +
      ' A tömbös megvalósításban ez ' + (cand.length - 1) + ' összehasonlítás.', { ns: nsC, u: u });
    inS[u] = true; done.push(u);
    var skip = {}; done.forEach(function (y) { if (y !== u) skip[y] = true; });
    var oo = {}; oo[u] = 'done';
    rows.push({ h: u, v: snapD(G, d, skip), s: oo });
    var outs = G.out[u];
    var marks = [{ node: u, label: 'u' }];
    var nsU = {}; nsU[u] = 'active';
    F(4, 'S ← S ∪ {' + esc(u) + '}: u = ' + chip(u, 'active') + ' kész, d[' + esc(u) + '] = ' + fN(d[u]) + ' végleges' + (neg ? '.' : ' (= dist(s, ' + esc(u) + ')).') +
      (par[u] !== null ? ' Az odavezető út utolsó éle ' + ed(par[u], u) + '.' : '') +
      (outs.length ? ' Most relaxáljuk a kimenő éleit: ' + outs.map(function (a) { return ed(u, a.to); }).join(', ') + '.' : ' Nincs kimenő éle, nincs mit relaxálni.'),
      { ns: nsU, marks: marks, u: u });
    outs.forEach(function (a) {
      var v = a.to, w = W(a.e), nd = d[u] + w;
      var es = {}, ns = {}; ns[u] = 'active';
      if (inS[v]) {
        var could = nd < d[v];
        es[a.e.i] = could ? 'bad' : 'dim';
        if (could) ns[v] = 'bad';
        F(5, Ed(u, v) + ' élt kihagyjuk, mert ' + esc(v) + ' ∈ S (már kész, d[' + esc(v) + '] = ' + fN(d[v]) + ').' +
          (could ? ' <span class="bad">Pedig d[u] + w(u, v) = ' + sum2(d[u], w) + ' = ' + fN(nd) + ' &lt; d[' + esc(v) + '] = ' + fN(d[v]) + ' lenne!</span> A negatív él miatt ' + esc(v) + ' túl korán lett kész: itt hibázik az algoritmus.'
                 : ' Nemnegatív súlyoknál ez sosem javítana: d[u] ≥ d[' + esc(v) + '] és w ≥ 0.'),
          { es: es, ns: ns, marks: marks, u: u, uv: '(' + u + ', ' + v + ')', sum: fN(nd), dv: fN(d[v]) });
        return;
      }
      cnt.rel++;
      var better = nd < d[v];
      es[a.e.i] = 'active'; ns[v] = 'cmp';
      F(6, Ed(u, v) + ' él relaxálása: d[u] + w(u, v) = ' + sum2(d[u], w) + ' = ' + fN(nd) + (better ? ' &lt; ' : ' ≥ ') + 'd[' + esc(v) + '] = ' + fN(d[v]) +
        (better ? ' → javítunk.' : ' → nem javít, d[' + esc(v) + '] marad' + (nd === d[v] ? ' (egyenlő érték nem javítás, mert a feltétel szigorú &lt;; p[' + esc(v) + '] = ' + esc(par[v]) + ' marad).' : '.')),
        { es: es, ns: ns, marks: marks, u: u, uv: '(' + u + ', ' + v + ')', sum: fN(nd), dv: fN(d[v]) });
      if (better) {
        var old = par[v];
        d[v] = nd; par[v] = u; cnt.ok++;
        rows[rows.length - 1].v[v] = fN(nd);
        var es2 = {}; es2[a.e.i] = 'tree';
        var ns2 = {}; ns2[u] = 'active'; ns2[v] = 'new';
        F(7, 'd[' + esc(v) + '] ← ' + fN(nd) + ', p[' + esc(v) + '] ← ' + esc(u) + '.' + (old !== null ? ' A korábbi ' + ed(old, v) + ' fa-él kiesik, helyette ' + ed(u, v) + ' kerül a fába.' : ''),
          { es: es2, ns: ns2, marks: marks, u: u, cell: v, pNew: v, uv: '(' + u + ', ' + v + ')', sum: fN(nd), dv: fN(nd) });
      }
    });
  }
  F(2, 'S = V: minden csúcs kész, az algoritmus véget ér.', { noCur: true });
  /* ---- eredmény ---- */
  var unreach = ids.filter(function (id) { return d[id] === INF; });
  var baseNs = function () { var ns = {}; ids.forEach(function (id) { ns[id] = d[id] < INF ? 'done' : 'dim'; }); return ns; };
  if (!neg) {
    var t = pickT(ids, d, s, p.t), P = pathTo(par, s, t, n);
    var es = finalEs(G, par, P), ns = baseNs();
    (P || []).forEach(function (x) { ns[x] = 'path'; });
    F(null, '<span class="ok">Kész.</span> Távolságok: ' + distList(ids, d) + '. A zöld élek a p mutatók (' + parList(ids, par) + '): a legrövidebb utak fája. ' +
      (P ? 'Kiemelve az s ⇝ ' + esc(t) + ' legrövidebb út: <b>' + pathStr(P) + '</b>, hossza ' + fN(d[t]) + '. ' : '') +
      (unreach.length ? 'Nem elérhető: ' + unreach.map(esc).join(', ') + ' (d = ∞). ' : '') +
      'Lépések: ' + n + ' minimumválasztás ' + cnt.cmp + ' összehasonlítással (n(n − 1)/2 = ' + (n * (n - 1) / 2) + ', ez adja az O(n²)-et), ' + cnt.rel + ' relaxálás, ebből ' + cnt.ok + ' sikeres.',
      { es: es, ns: ns, noCur: true });
    return;
  }
  /* negatív éles mód: összevetés a valódi távolságokkal */
  var orig = bfTruth(G, s, null);
  if (orig.neg) {
    F(null, '<span class="bad">A gráfban s-ből elérhető negatív kör van</span>: a legrövidebb utak nem értelmesek (a kört ismételve tetszőlegesen rövid út kapható), így a Dijkstra-algoritmus eredménye sem az. (A Bellman–Ford-algoritmus ezt felismeri.)', { ns: baseNs(), noCur: true });
    return;
  }
  if (!c) {
    var wrong = ids.filter(function (id) { return d[id] !== orig.d[id]; });
    if (!wrong.length) {
      F(null, 'Ezen a bemeneten a Dijkstra-algoritmus véletlenül helyes eredményt adott (' + distList(ids, d) + '), de negatív élek mellett ez nem garantált.', { ns: baseNs(), noCur: true });
      return;
    }
    var w0 = sv(p.t) && wrong.indexOf(sv(p.t)) >= 0 ? sv(p.t) : wrong[0];
    var Ptrue = pathTo(orig.par, s, w0, n), Pdij = pathTo(par, s, w0, n);
    var es3 = {}, ns3 = baseNs(), sub = {};
    ids.forEach(function (id) { sub[id] = 'd=' + fN(d[id]) + (d[id] !== orig.d[id] ? ' ≠ ' + fN(orig.d[id]) : ''); });
    pathEdges(G, Pdij).forEach(function (e) { es3[e.i] = 'bad'; });
    pathEdges(G, Ptrue).forEach(function (e) { es3[e.i] = 'path'; });
    (Ptrue || []).forEach(function (x) { ns3[x] = 'path'; });
    wrong.forEach(function (x) { ns3[x] = 'bad'; });
    F(null, '<span class="bad">Hibás eredmény!</span> ' + wrong.map(function (x) { return 'd[' + esc(x) + '] = ' + fN(d[x]) + ', de dist(s, ' + esc(x) + ') = ' + fN(orig.d[x]); }).join('; ') + '. ' +
      'A valódi legrövidebb s ⇝ ' + esc(w0) + ' út (türkiz): ' + pathStr(Ptrue) + ', hossza ' + fN(orig.d[w0]) + '; a Dijkstra által adott (piros): ' + pathStr(Pdij) + ', hossza ' + fN(d[w0]) + '. ' +
      'Ok: ' + esc(w0) + ' akkor lett kész, amikor a rövidebb út még nem volt ismert, később pedig a v ∉ S feltétel miatt már nem javulhatott. A bizonyítás „hossz(P) ≥ hossz(P az s ⇝ y szakaszon)” lépése negatív élnél hamis.',
      { es: es3, ns: ns3, sub: sub, noCur: true });
    return;
  }
  /* konstans eltolás */
  var allNonneg = G.edges.every(function (e) { return W(e) >= 0; });
  var tt = sv(p.t), Pd, Pt;
  if (!tt || ids.indexOf(tt) < 0) {
    tt = null;
    ids.forEach(function (id) {
      if (tt || id === s || d[id] === INF) return;
      var P1 = pathTo(par, s, id, n);
      if (P1 && pathLen(G, P1, null) > orig.d[id]) tt = id;
    });
    if (!tt) tt = pickT(ids, d, s, '');
  }
  Pd = pathTo(par, s, tt, n); Pt = pathTo(orig.par, s, tt, n);
  var es4 = {}, ns4 = baseNs();
  pathEdges(G, Pd).forEach(function (e) { es4[e.i] = 'path'; });
  (Pd || []).forEach(function (x) { ns4[x] = 'path'; });
  F(null, (allNonneg ? 'Az eltolt súlyok (w + ' + c + ') mind nemnegatívak, ezért az <b>eltolt gráfban</b> a Dijkstra-eredmény helyes: ' : 'Az eltolt gráfban még mindig van negatív él. Az eltolt gráfban kapott eredmény: ') +
    distList(ids, d) + '. ' + (Pd ? 'Az eltolt gráfban a legrövidebb s ⇝ ' + esc(tt) + ' út: ' + pathStr(Pd) + ', hossza ' + fN(d[tt]) + '. De vajon az eredeti gráfban is ez a legrövidebb?' : ''),
    { es: es4, ns: ns4, noCur: true });
  if (Pd && Pt) {
    var L1 = pathLen(G, Pd, null), k1 = Pd.length - 1, k2 = Pt.length - 1;
    var es5 = {}, ns5 = baseNs(), sub5 = {};
    ids.forEach(function (id) { sub5[id] = 'dist=' + fN(orig.d[id]); });
    pathEdges(G, Pd).forEach(function (e) { es5[e.i] = 'bad'; });
    pathEdges(G, Pt).forEach(function (e) { es5[e.i] = 'path'; });
    (Pt || []).forEach(function (x) { ns5[x] = 'path'; });
    var same = L1 === orig.d[tt];
    F(null, (same ? 'Ennél a csúcsnál az eredeti súlyokkal is ez a legrövidebb út (' + fN(L1) + '). ' :
      '<span class="bad">Nem!</span> Az eredeti súlyokkal (a csúcsok mellett most az eredeti távolságok) a kapott ' + pathStr(Pd) + ' út hossza ' + fN(L1) + ', a valódi legrövidebb ' + pathStr(Pt) + ' hossza viszont ' + fN(orig.d[tt]) + '. ') +
      'Az eltolás egy k élű út hosszát k · c-vel növeli (c = ' + c + '): ' + az(k1) + ' ' + k1 + ' élű ' + pathStr(Pd) + ' útnál a növekmény ' + k1 + ' · ' + c + ' = ' + (k1 * c) + ', ' + az(k2) + ' ' + k2 + ' élű ' + pathStr(Pt) + ' útnál ' + k2 + ' · ' + c + ' = ' + (k2 * c) + '. ' +
      '<b>Ezért a konstans hozzáadása megváltoztathatja, melyik út a legrövidebb, és nem javítja meg a Dijkstra-algoritmust.</b>',
      { es: es5, ns: ns5, sub: sub5, noCur: true });
  }
}
var BF_CODE = [
  'd[s] ← 0; minden más v-re d[v] ← ∞',
  'ciklus i ← 1 to n − 1 :',
  '  minden (u, v) ∈ E :',
  '    relaxáljuk az (u, v) élt',
  'minden (u, v) ∈ E :   ▷ ellenőrzés',
  '  ha d[u] + w(u, v) < d[v] akkor vissza „negatív kör van”',
  'Relaxálás(u, v):   ▷ a közelítés definíciója',
  '  ha d[u] + w(u, v) < d[v] akkor',
  '    d[v] ← d[u] + w(u, v); p[v] ← u'
];

function negCycleFrom(par, u, v, n) {
  var p2 = U.clone(par); p2[v] = u;
  var x = v;
  for (var i = 0; i < n; i++) { if (p2[x] === null || p2[x] === undefined) return null; x = p2[x]; }
  var cyc = [x], y = p2[x], guard = 0;
  while (y !== x && guard++ <= n) { if (y === null || y === undefined) return null; cyc.push(y); y = p2[y]; }
  cyc.reverse();          // p2 mentén visszafelé gyűjtöttük: megfordítva az élek irányában haladunk
  return { cyc: cyc, p2: p2 };
}

function bfRun(p, R) {
  var s = sv(p.s), g = parseGraph(p.E);
  checkGraph(g, { s: s, directed: true, maxE: 20, t: sv(p.t) });
  var G = buildG(g, p.pos, p.bend), ids = G.ids, n = ids.length;
  var early = sv(p.early) === 'igen';
  var L = dirList(G);
  var d = {}, par = {};
  ids.forEach(function (id) { d[id] = INF; par[id] = null; });
  d[s] = 0;
  var rows = [{ h: 'kezdet', v: snapD(G, d), s: {} }];
  var cnt = { pass: 0, rel: 0, ok: 0, chk: 0 };
  var scale = 1;
  var okSet = {}, phase = 'run';
  function F(line, msg, o) {
    o = o || {};
    var ns = {};
    ids.forEach(function (id) { ns[id] = d[id] < INF ? 'visit' : null; });
    if (o.ns) Object.keys(o.ns).forEach(function (k) { ns[k] = o.ns[k]; });
    var last = rows.length - 1;
    var rr = rows.map(function (r, i) { var q = { h: r.h, v: r.v, s: U.clone(r.s) || {} }; if (i === last && o.cell) q.s[o.cell] = 'new'; return q; });
    R.frame({
      scene: [gPanel(G, { d: d, p: par, ns: ns, es: o.es, title: 'Gráf', scale: scale, sub: o.sub }),
              hPanel(G, rr, { p: par, pNew: o.pNew, title: 'd értékek menetenként; alul a p mutatók', corner: 'menet', scale: scale, cur: o.noCur ? null : last }),
              orderPanel(L, o.cur === undefined ? -1 : o.cur, okSet, phase === 'chk' ? 'Ellenőrző menet: az élek ugyanebben a sorrendben' : 'Relaxálási sorrend minden menetben (zöld: ebben a menetben sikeres)')],
      line: line, msg: msg,
      vars: { i: o.i !== undefined ? o.i : '–', '(u, v)': o.uv || '–', 'd[u] + w(u, v)': o.sum || '–', 'd[v]': o.dv || '–', p: parVar(ids, par) },
      stats: { 'menet': cnt.pass, 'relaxálás': cnt.rel, 'sikeres relaxálás': cnt.ok, 'ellenőrzött él': cnt.chk }
    });
  }
  F(1, 'Kezdés: d[' + esc(s) + '] = 0, minden más csúcsra d = ∞. n = ' + n + ', tehát n − 1 = ' + (n - 1) + ' menet lesz' + (early ? ' (legfeljebb: ha egy menetben semmi nem változik, megállunk)' : '') +
    '. Az élek sorrendje minden menetben: ' + L.map(function (a) { return ed(a.u, a.v); }).join(', ') + '.', { noCur: true });
  var stoppedEarly = false;
  for (var i = 1; i <= n - 1; i++) {
    cnt.pass++; okSet = {};
    var changed = false;
    rows.push({ h: i + '. menet után', v: snapD(G, d), s: {} });
    F(2, i + '. menet (i = ' + i + '): sorban relaxáljuk mind a ' + L.length + ' élt.', { i: i });
    for (var k = 0; k < L.length; k++) {
      var a = L[k], u = a.u, v = a.v, w = a.w;
      cnt.rel++;
      var nd = d[u] + w, better = nd < d[v];
      var es = {}; es[a.e.i] = 'active';
      var ns = {}; ns[u] = 'active'; ns[v] = 'cmp';
      var msg = Ed(u, v) + ' él relaxálása: ';
      if (d[u] === INF) msg += 'd[' + esc(u) + '] = ∞, így d[u] + w(u, v) = ∞ sem javíthat (' + esc(u) + '-ig még nem találtunk utat).';
      else msg += 'd[u] + w(u, v) = ' + sum2(d[u], w) + ' = ' + fN(nd) + (better ? ' &lt; ' : ' ≥ ') + 'd[' + esc(v) + '] = ' + fN(d[v]) + (better ? ' → javítunk.' : ' → nem javít.');
      F([4, 8], msg, { es: es, ns: ns, cur: k, i: i, uv: '(' + u + ', ' + v + ')', sum: fN(nd), dv: fN(d[v]) });
      if (better) {
        var old = par[v];
        d[v] = nd; par[v] = u; cnt.ok++; changed = true; okSet[k] = true;
        rows[rows.length - 1].v[v] = fN(nd);
        var es2 = {}; es2[a.e.i] = 'tree';
        var ns2 = {}; ns2[u] = 'active'; ns2[v] = 'new';
        F([4, 9], 'd[' + esc(v) + '] ← ' + fN(nd) + ', p[' + esc(v) + '] ← ' + esc(u) + '.' + (old !== null ? ' A korábbi ' + ed(old, v) + ' fa-él kiesik.' : ''),
          { es: es2, ns: ns2, cur: k, i: i, cell: v, pNew: v, uv: '(' + u + ', ' + v + ')', sum: fN(nd), dv: fN(nd) });
      }
    }
    var cur = rows[rows.length - 1].v;
    var rowTxt = ids.map(function (id) { return esc(id) + ' = ' + cur[id]; }).join(', ');
    if (!changed && early) {
      stoppedEarly = true;
      F(2, 'A ' + i + '. menetben <b>semmi sem változott</b> (' + rowTxt + '). Gyorsítás: megállhatunk, mert a további menetek is ugyanezt adnák; ' +
        'az ellenőrző menet sem találna javítható élt (épp most néztük meg mindet), tehát <b>nincs negatív kör</b>. ' + (n - 1 - i > 0 ? (n - 1 - i) + ' menetet és az ellenőrzést megspóroltuk.' : ''), { i: i });
      break;
    }
    F(2, 'A ' + i + '. menet vége: ' + rowTxt + '.' + (changed ? ' (' + Object.keys(okSet).length + ' sikeres relaxálás ebben a menetben.)' : ' Ebben a menetben semmi sem változott.') +
      (i < n - 1 ? '' : ' Ez volt az utolsó, az (n − 1)-edik menet.'), { i: i });
  }
  if (!stoppedEarly) {
    phase = 'chk'; okSet = {};
    F(5, 'Ellenőrző menet: van-e még javítható él? Ha nincs s-ből elérhető negatív kör, akkor n − 1 menet után d[v] = dist(s, v) minden v-re, és egyetlen él sem javíthat.', { noCur: true });
    for (var k2 = 0; k2 < L.length; k2++) {
      var b = L[k2], nd2 = d[b.u] + b.w;
      cnt.chk++;
      var bad = nd2 < d[b.v];
      var esC = {}; esC[b.e.i] = bad ? 'bad' : 'active';
      var nsC = {}; nsC[b.u] = 'active'; nsC[b.v] = bad ? 'bad' : 'cmp';
      if (!bad) {
        F([5, 6], 'Ellenőrzés: ' + ed(b.u, b.v) + ': ' + (d[b.u] === INF ? 'd[' + esc(b.u) + '] = ∞, nem javíthat.' : 'd[u] + w(u, v) = ' + sum2(d[b.u], b.w) + ' = ' + fN(nd2) + ' ≥ d[' + esc(b.v) + '] = ' + fN(d[b.v]) + ', rendben.'),
          { es: esC, ns: nsC, cur: k2, noCur: true, uv: '(' + b.u + ', ' + b.v + ')', sum: fN(nd2), dv: fN(d[b.v]) });
        continue;
      }
      F(6, 'Ellenőrzés: ' + ed(b.u, b.v) + ': d[u] + w(u, v) = ' + sum2(d[b.u], b.w) + ' = ' + fN(nd2) + ' &lt; d[' + esc(b.v) + '] = ' + fN(d[b.v]) + '! ' +
        '<span class="bad">n − 1 menet után is van javítható él → vissza „negatív kör van”.</span>', { es: esC, ns: nsC, cur: k2, noCur: true, uv: '(' + b.u + ', ' + b.v + ')', sum: fN(nd2), dv: fN(d[b.v]) });
      var NC = negCycleFrom(par, b.u, b.v, n);
      if (NC) {
        var C = NC.cyc, esN = {}, nsN = {}, sumW = 0, parts = [];
        ids.forEach(function (id) { nsN[id] = d[id] < INF ? 'visit' : null; });
        for (var q = 0; q < C.length; q++) {
          var x = C[q], y = C[(q + 1) % C.length], e = edgeOf(G, x, y);
          if (e) { esN[e.i] = 'bad'; sumW += e.w; parts.push(fP(e.w)); }
          nsN[x] = 'bad';
        }
        F(null, '<span class="bad">Negatív kör: ' + pathStr(C.concat([C[0]])) + '</span>, összsúlya ' + parts.join(' + ') + ' = ' + fN(sumW) + ' &lt; 0. ' +
          '(Megtalálása: a javítható ' + ed(b.u, b.v) + ' él után a p mutatókon n-szer visszalépve biztosan a körbe érünk.) A kört ismételve az út tetszőlegesen rövid lehet, ezért a kör csúcsaiba és az onnan elérhető csúcsokba nincs legrövidebb út.',
          { es: esN, ns: nsN, noCur: true });
      }
      return;
    }
    F(5, '<span class="ok">Az ellenőrző menet nem talált javítható élt: nincs s-ből elérhető negatív kör</span>, a d értékek a valódi távolságok.', { noCur: true });
  }
  var t = pickT(ids, d, s, p.t), P = pathTo(par, s, t, n);
  var es3 = finalEs(G, par, P), ns3 = {};
  ids.forEach(function (id) { ns3[id] = d[id] < INF ? 'done' : 'dim'; });
  (P || []).forEach(function (x) { ns3[x] = 'path'; });
  var unreach = ids.filter(function (id) { return d[id] === INF; });
  F(null, '<span class="ok">Kész.</span> Távolságok: ' + distList(ids, d) + '. ' + (P ? 'Kiemelve az s ⇝ ' + esc(t) + ' legrövidebb út: ' + pathStr(P) + ', hossza ' + fN(d[t]) + '. ' : '') +
    (unreach.length ? 'Nem elérhető: ' + unreach.map(esc).join(', ') + '. ' : '') +
    'Lépések: ' + cnt.pass + ' menet × ' + L.length + ' él = ' + cnt.rel + ' relaxálás' + (cnt.chk ? ' + ' + cnt.chk + ' ellenőrzés' : '') + '; általában O(n · e).',
    { es: es3, ns: ns3, noCur: true });
}
var POS_BF = { s: [0, 100, 't'], a: [150, 0, 't'], b: [150, 200, 'b'], c: [300, 0, 't'] };
var FLOYD_CODE = [
  'D ← D⁽⁰⁾   ▷ D[i, j] = w(i, j); nincs él: ∞; D[i, i] = 0',
  'ciklus k ← 1 to n :',
  '  ciklus i ← 1 to n :',
  '    ciklus j ← 1 to n :',
  '      ha D[i, k] + D[k, j] < D[i, j] akkor',
  '        D[i, j] ← D[i, k] + D[k, j]',
  'ha valamely i-re D[i, i] < 0 akkor vissza „negatív kör van”',
  'vissza D'
];

function floydRun(p, R) {
  var g = parseGraph(p.E);
  checkGraph(g, { maxN: 6, maxE: 20 });
  var G = buildG(g, p.pos, p.bend), ids = G.ids, n = ids.length;
  var D = [], Pm = [], i, j, k;
  for (i = 0; i < n; i++) { D.push([]); Pm.push([]); for (j = 0; j < n; j++) { D[i].push(i === j ? 0 : INF); Pm[i].push(null); } }
  G.edges.forEach(function (e) {
    var a = ids.indexOf(e.u), b = ids.indexOf(e.v);
    if (e.w < D[a][b]) { D[a][b] = e.w; Pm[a][b] = a; }
    if (!e.dir && e.w < D[b][a]) { D[b][a] = e.w; Pm[b][a] = b; }
  });
  var cnt = { cmp: 0, upd: 0 };
  var curK = -1;
  var scale = 1;
  var nm = function (x) { return ids[x] === String(x + 1) ? String(x + 1) : (x + 1) + ' = ' + ids[x]; };
  function reconstruct(a, b) {
    if (a === b || D[a][b] === INF) return null;
    var P = [b], x = b, guard = 0;
    while (x !== a && guard++ <= n) { x = Pm[a][x]; if (x === null) return null; P.unshift(x); }
    if (x !== a) return null;
    return P.map(function (q) { return ids[q]; });
  }
  function F(line, msg, o) {
    o = o || {};
    var st = {}, rs = {}, cs = {};
    if (curK >= 0) {
      rs[curK] = 'pivot'; cs[curK] = 'pivot';
      for (var q = 0; q < n; q++) { st[curK + ',' + q] = 'visit'; st[q + ',' + curK] = 'visit'; }
    }
    if (o.cells) Object.keys(o.cells).forEach(function (key) { st[key] = o.cells[key]; });
    var rows = D.map(function (r) { return r.map(fN); });
    var ns = {}, es = {};
    if (curK >= 0) ns[ids[curK]] = 'pivot';
    if (o.ns) Object.keys(o.ns).forEach(function (x) { ns[x] = o.ns[x]; });
    if (o.path) pathEdges(G, o.path).forEach(function (e) { es[e.i] = o.pathS || 'path'; });
    var marks = curK >= 0 ? [{ node: ids[curK], label: 'k' }] : [];
    R.frame({
      scene: [gPanel(G, { ns: ns, es: es, marks: marks, title: 'Gráf', scale: scale }),
              { type: 'table', id: 'D', title: 'D' + (curK >= 0 ? '⁽' + supNum(curK + 1) + '⁾ számítása (k = ' + (curK + 1) + ')' : (o.kTitle ? '' : '⁽⁰⁾')) + (o.kTitle || ''), colHead: ids.slice(), rowHead: ids.slice(), corner: 'i \\ j',
                rows: rows, states: st, rowStates: rs, colStates: cs, minW: 42, scale: scale }],
      line: line, msg: msg,
      vars: { k: curK >= 0 ? nm(curK) : '–', i: o.i !== undefined ? ids[o.i] : '–', j: o.j !== undefined ? ids[o.j] : '–', 'D[i,k] + D[k,j]': o.sum || '–', 'D[i,j]': o.dij || '–' },
      stats: { 'összehasonlítás': cnt.cmp, 'javítás': cnt.upd }
    });
  }
  F(1, 'D⁽⁰⁾: a közvetlen élek súlyai, ∞ ahol nincs él, az átlóban 0. A csúcsok sorszámozása: ' + ids.map(function (x, q) { return (q + 1) + ' = ' + esc(x); }).join(', ') + '.' +
    ' Most még egyetlen belső csúcs sem megengedett.');
  for (k = 0; k < n; k++) {
    curK = k;
    var changed = 0;
    F(2, 'k = ' + esc(nm(k)) + ': mostantól ' + az(ids[k]) + ' ' + esc(ids[k]) + ' csúcs is lehet belső csúcs. Minden (i, j) párra megnézzük, rövidebb-e az i → ' + esc(ids[k]) + ' → j kerülő: D[i, k] + D[k, j] &lt; D[i, j]? ' +
      'A k-adik sor és oszlop (kék) ebben a menetben nem változik.', {});
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      cnt.cmp++;
      var a = D[i][k], b = D[k][j];
      if (a === INF || b === INF) continue;
      var nd = a + b;
      if (nd < D[i][j]) {
        var old = D[i][j];
        D[i][j] = nd; Pm[i][j] = Pm[k][j]; changed++; cnt.upd++;
        var cells = {}; cells[i + ',' + k] = 'active'; cells[k + ',' + j] = 'active'; cells[i + ',' + j] = i === j && nd < 0 ? 'bad' : 'new';
        var ns = {}; ns[ids[i]] = 'active'; if (j !== i) ns[ids[j]] = 'cmp';
        var P = i === j ? null : reconstruct(i, j);
        F([5, 6], 'D[' + esc(ids[i]) + ', ' + esc(ids[j]) + '] = min(D[' + esc(ids[i]) + ', ' + esc(ids[j]) + '], D[' + esc(ids[i]) + ', ' + esc(ids[k]) + '] + D[' + esc(ids[k]) + ', ' + esc(ids[j]) + ']) = min(' + fN(old) + ', ' + sum2(a, b) + ') = <b>' + fN(nd) + '</b> → javul.' +
          (P ? ' Az új út: ' + pathStr(P) + '.' : '') +
          (i === j && nd < 0 ? ' <span class="bad">Átlóbeli elem negatív lett: ' + az(ids[i]) + ' ' + esc(ids[i]) + ' csúcson át negatív kör megy!</span>' : ''),
          { cells: cells, ns: ns, path: P, i: i, j: j, sum: fN(nd), dij: fN(old) });
      }
    }
    F([2, 3, 4], 'k = ' + esc(nm(k)) + ' kész: D⁽' + supNum(k + 1) + '⁾ elkészült. ' + (changed ? changed + ' cella javult' : 'Egyetlen cella sem javult') + ' a ' + (n * n) + ' összehasonlításból' +
      ' (a többi összehasonlítás nem javított, azokat nem mutattuk lépésenként).', {});
  }
  var negs = []; for (i = 0; i < n; i++) if (D[i][i] < 0) negs.push(i);
  curK = -1;
  if (negs.length) {
    var cellsN = {}; negs.forEach(function (q) { cellsN[q + ',' + q] = 'bad'; });
    var nsN = {}; negs.forEach(function (q) { nsN[ids[q]] = 'bad'; });
    F(7, '<span class="bad">Negatív kör van:</span> az átlóban negatív érték áll: ' + negs.map(function (q) { return 'D[' + esc(ids[q]) + ', ' + esc(ids[q]) + '] = ' + fN(D[q][q]); }).join(', ') + '. ' +
      'Ezek a csúcsok egy negatív körön vannak; a mátrix többi értéke sem a valódi távolság (negatív kör esetén a legrövidebb út nem értelmes).', { cells: cellsN, ns: nsN, kTitle: ' (végeredmény)' });
    return;
  }
  F(7, 'Az átlóban minden érték 0: <b>nincs negatív kör</b>.', { cells: (function () { var c = {}; for (var q = 0; q < n; q++) c[q + ',' + q] = 'ok'; return c; })(), kTitle: ' (végeredmény)' });
  /* egy kiemelt út: a legtöbb élből álló legrövidebb út */
  var best = null;
  for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
    var P2 = reconstruct(i, j);
    if (P2 && (!best || P2.length > best.P.length)) best = { i: i, j: j, P: P2 };
  }
  var cellsF = {};
  if (best) cellsF[best.i + ',' + best.j] = 'path';
  var nsF = {}; if (best) best.P.forEach(function (x) { nsF[x] = 'path'; });
  F(8, '<span class="ok">Kész:</span> D minden csúcspár távolságát tartalmazza (a nem elérhető párokra ∞). ' + cnt.cmp + ' = n³ összehasonlítás, ' + cnt.upd + ' javítás: Θ(n³). ' +
    (best ? 'Példaként kiemelve: D[' + esc(ids[best.i]) + ', ' + esc(ids[best.j]) + '] = ' + fN(D[best.i][best.j]) + ', az út ' + pathStr(best.P) + '.' : ''),
    { cells: cellsF, ns: nsF, path: best ? best.P : null, kTitle: ' (végeredmény)' });
}

export const dag = {
  title: 'Legrövidebb utak DAG-ban',
  intro: '<p>Először forrás-elhagyással topologikus sorrendet számolunk (a csúcsok mellett a befok), aztán ebben a sorrendben vesszük a csúcsokat, és relaxáljuk a kimenő éleiket. A táblázat soronként mutatja a d értékeket egy-egy csúcs feldolgozása után (a feldolgozott csúcs értéke kiemelve, végleges).</p>',
  code: DAG_CODE,
  scenarios: [
    { name: 'DAG negatív élekkel', params: { E: 's>a:2, s>b:6, a>b:3, a>c:5, a>e:2, b>c:-4, b>d:1, c>d:2, c>e:-1, d>e:3', s: 's', t: 'e',
      pos: { s: [0, 110, 't'], a: [110, 0, 't'], b: [110, 220, 'b'], c: [220, 110, 't'], d: [330, 220, 'b'], e: [330, 0, 't'] } } },
    { name: 'Nem elérhető csúcs (r az s előtt)', params: { E: E_CLRS, s: 's', t: 'z', pos: POS_CLRS } },
    { name: 'A Dijkstra-példa gráfja (ez is DAG)', params: { E: E_DIJ, s: 's', t: 'd', pos: POS_DIJ } }
  ],
  inputs: [IN_E, IN_S, IN_T],
  inputHelp: 'Csak irányított élek (u>v:w), irányított kör nélkül; a súly negatív is lehet. ' + HELP_G.replace('A csúcsok körben helyezkednek el.', 'A csúcsok topologikus sorrendben, körben helyezkednek el.'),
  validate: dagValidate,
  legend: LEG_DAG,
  notes: '<p><b>1. eset:</b> a d értékek: s = 0, a = 2, b = 5, c = 1, d = 3, e = 0. A Dijkstra-algoritmus itt hibázna: e-t az s → a → e úttal d[e] = 4 értékkel tenné készre, mielőtt a b → c (−4) él kiderülne; ' +
    'a helyes s → a → b → c → e út hossza 2 + 3 − 4 − 1 = 0. A DAG-algoritmust a negatív élek nem zavarják.</p>' +
    '<p><b>2. eset:</b> r az egyetlen forrás, ezért a topologikus sorrend r-rel kezdődik; s-ből r nem érhető el, d[r] = ∞ marad. Eredmény: s = 0, t = 2, x = 6, y = 5, z = 3.</p>' +
    '<p><b>Lépésszám:</b> topologikus sorrend O(n + e), utána minden csúcsot egyszer veszünk, minden élt egyszer relaxálunk: összesen O(n + e).</p>',
  run: function (p, R) { dagRun(p, R, 'min'); autoScale(R, [[['TS'], SIDE], [['G', 'T'], SIDE]]); }
};

export const dijkstra = {
  title: 'Dijkstra',
  intro: '<p>Minden körben a nem kész csúcsok közül a legkisebb d értékű lesz kész (lila), aztán relaxáljuk a belőle induló, még nem kész csúcsba vezető éleket. A táblázat soronként mutatja: a kész lett csúcs (kiemelve) és a többi csúcs d értéke.</p>',
  code: DIJ_CODE,
  scenarios: [
    { name: 'Öt csúcs, irányított gráf', params: { E: E_DIJ, s: 's', t: 'd', pos: POS_DIJ } },
    { name: 'Irányítatlan gráf', params: { E: 's, a, b, c, d, e, s-a:7, s-b:9, s-e:14, a-b:10, a-c:15, b-c:11, b-e:2, c-d:6, d-e:9', s: 's', t: 'd',
      pos: { s: [0, 150, 'l'], a: [110, 270, 'b'], b: [160, 140, 'r'], c: [310, 250, 'b'], d: [340, 60, 't'], e: [140, 10, 't'] } } },
    { name: 'Nem elérhető csúcsok', params: { E: 's, a, b, c, d, s>a:3, s>b:5, a>b:1, c>a:2, c>d:4, d>b:2', s: 's', t: 'b',
      pos: { s: [0, 100, 't'], a: [140, 10, 't'], b: [140, 190, 'b'], c: [290, 10, 't'], d: [290, 190, 'b'] } } },
    { name: 'Egyenlő távolságok (holtverseny)', params: { E: 's, a, b, c, d, s>a:2, s>b:2, a>c:3, b>c:3, b>d:4, c>d:1', s: 's', t: 'd',
      pos: { s: [0, 100, 't'], a: [130, 0, 't'], b: [130, 200, 'b'], c: [290, 0, 't'], d: [290, 200, 'b'] } } }
  ],
  inputs: [IN_E, IN_S, IN_T],
  inputHelp: 'Nemnegatív egész súlyok; irányított (u>v:w) és irányítatlan (u-v:w) él is lehet. Holtversenynél a csúcsok felsorolási sorrendjében első csúcs lesz kész. ' + HELP_G,
  validate: function (p) { checkGraph(parseGraph(p.E), { s: sv(p.s), nonneg: true, t: sv(p.t) }); },
  legend: [{ s: 'min', label: 'kiválasztott minimum' }].concat(LEG_SP),
  notes: '<p><b>Az ötcsúcsú gráf</b> táblázatának sorai: s után a = 4, b = 1; b után a = 3, c = 6, d = 9; a után c = 4; c után d = 7. A legrövidebb út d-be s → b → a → c → d, hossza 7; p[b] = s, p[a] = b, p[c] = a, p[d] = c.</p>' +
    '<p><b>Irányítatlan gráf:</b> minden él mindkét irányban használható; ha a másik végpont már kész, az élt kihagyjuk. A végén c és d is 20 távolságú: holtverseny, c a korábbi a felsorolásban.</p>' +
    '<p><b>Holtverseny:</b> a és b egyaránt 2 – a felsorolási sorrend szerint a lesz kész előbb. A c-be két egyformán rövid út vezet (5); a második nem javít, mert a feltétel szigorú (&lt;), így p[c] = a marad. Ugyanígy d-be: 6 = 6, p[d] = b marad.</p>' +
    '<p><b>Lépésszám:</b> a minimum kiválasztása itt lineáris keresés (|V \\ S| − 1 összehasonlítás), összesen n(n − 1)/2: O(n²). Kupaccal O((n + e) log n).</p>',
  run: function (p, R) { dijkstraRun(p, R, {}); autoScale(R, [[['G', 'T'], SIDE]]); }
};

export const dijkstraNegativEl = {
  title: 'Dijkstra negatív éllel – hibás eredmény',
  intro: '<p>Ugyanaz a Dijkstra-algoritmus negatív éllel. Figyeld a „v ∉ S” feltételt: a már kész csúcsba vezető élt kihagyjuk, akkor is, ha javítana (piros). A végén összevetjük a valódi távolságokkal.</p>',
  code: DIJ_CODE,
  scenarios: [
    { name: 'Három csúcs, egy negatív él', params: { E: 's>a:2, s>b:3, b>a:-2', s: 's', t: 'a', c: 0, pos: { s: [0, 90, 't'], a: [170, 0, 't'], b: [170, 180, 'b'] } } },
    { name: 'Minden súlyhoz +2 (konstans eltolás)', params: { E: 's>a:2, s>b:3, b>a:-2', s: 's', t: 'a', c: 2, pos: { s: [0, 90, 't'], a: [170, 0, 't'], b: [170, 180, 'b'] } } },
    { name: 'A Bellman–Ford-példa gráfja', params: { E: 's>a:4, s>b:5, b>a:-3, a>c:2', s: 's', t: 'c', c: 0, pos: { s: [0, 100, 't'], a: [150, 0, 't'], b: [150, 200, 'b'], c: [300, 0, 't'] } } }
  ],
  inputs: [IN_E, IN_S, IN_T, { key: 'c', label: 'Minden súlyhoz hozzáadott konstans', type: 'number' }],
  inputHelp: 'Negatív súly is megengedett. A konstans (pl. 2) minden élsúlyhoz hozzáadódik, és a Dijkstra az így kapott súlyokkal fut; a végén az eredeti súlyokkal vetjük össze. ' + HELP_G,
  validate: function (p) {
    checkGraph(parseGraph(p.E), { s: sv(p.s), t: sv(p.t) });
    var c = Number(p.c) || 0;
    if (Math.floor(c) !== c || Math.abs(c) > 100) throw new Error('A konstans egész szám legyen, legfeljebb 100 abszolút értékű.');
  },
  legend: [{ s: 'min', label: 'kiválasztott minimum' }, { s: 'active', label: 'u' }, { s: 'cmp', label: 'v' }, { s: 'done', label: 'kész' },
    { s: 'new', label: 'most javult' }, { s: 'ok', label: 'fa-él (p)' }, { s: 'bad', label: 'hiba / kihagyott javítás' }, { s: 'path', label: 'valódi legrövidebb út' }],
  notes: '<p><b>Három csúcs:</b> élek s → a (2), s → b (3), b → a (−2). A Dijkstra-algoritmus először a-t teszi készre d[a] = 2 értékkel, pedig s → b → a hossza 1.</p>' +
    '<p><b>Konstans eltolás:</b> +2-vel minden súly nemnegatív (4, 5, 0), de az eltolt gráfban s → a (4) rövidebb, mint s → b → a (5). Egy k élű út k · 2-vel nő, ezért a sok élből álló utak jobban „büntetődnek”, és megváltozhat, melyik út a legrövidebb.</p>' +
    '<p><b>A Bellman–Ford-példa gráfja</b> (s → a 4, s → b 5, b → a −3, a → c 2): a Dijkstra az a csúcsot d[a] = 4 értékkel teszi készre (helyesen 2), és ezért c-re is rossz értéket ad (6 a helyes 4 helyett).</p>',
  run: function (p, R) { dijkstraRun(p, R, { neg: true }); autoScale(R, [[['G', 'T'], SIDE]]); }
};

export const bellmanFord = {
  title: 'Bellman–Ford',
  intro: '<p>n − 1 menetben, minden menetben ugyanabban a sorrendben relaxáljuk az összes élt (a sorrend lent látszik), majd egy ellenőrző menet keres még javítható élt. A táblázat soronként a menetek utáni d értékeket mutatja.</p>',
  code: BF_CODE,
  scenarios: [
    { name: 'Rossz élsorrend: mindhárom menet kell', params: { E: 's, a, b, c, a>c:2, b>a:-3, s>a:4, s>b:5', s: 's', t: 'c', early: 'nem', pos: POS_BF } },
    { name: 'Negatív kör (s-ből elérhető)', params: { E: 's, a, b, c, d, s>a:1, a>b:2, b>c:-4, c>a:1, c>d:2', s: 's', t: 'd', early: 'nem',
      pos: { s: [0, 100, 't'], a: [120, 100, 'b'], b: [240, 10, 't'], c: [240, 190, 'b'], d: [370, 190, 'b'] } } },
    { name: 'Korai megállás (jó élsorrend)', params: { E: 's, a, b, c, s>a:4, s>b:5, b>a:-3, a>c:2', s: 's', t: 'c', early: 'igen', pos: POS_BF } },
    { name: 'Negatív kör, de s-ből nem elérhető', params: { E: 's, a, b, c, d, s>a:2, a>b:3, s>b:6, c>d:-3, d>c:1', s: 's', t: 'b', early: 'nem',
      pos: { s: [0, 100, 't'], a: [130, 10, 't'], b: [130, 190, 'b'], c: [290, 10, 't'], d: [290, 190, 'b'] } } }
  ],
  inputs: [IN_E, IN_S, IN_T, { key: 'early', label: 'Korai megállás', type: 'select', options: [{ value: 'nem', label: 'nem (mindig n − 1 menet)' }, { value: 'igen', label: 'igen (ha egy menetben semmi sem változik)' }] }],
  inputHelp: 'Csak irányított élek (u>v:w), negatív súly is lehet. Az élek megadási sorrendje = a relaxálási sorrend minden menetben. Legfeljebb 20 él. ' + HELP_G,
  validate: function (p) { checkGraph(parseGraph(p.E), { s: sv(p.s), directed: true, maxE: 20, t: sv(p.t) }); },
  legend: [{ s: 'active', label: 'u / vizsgált él' }, { s: 'cmp', label: 'v' }, { s: 'visit', label: 'elért (d < ∞)' }, { s: 'new', label: 'most javult' },
    { s: 'ok', label: 'fa-él (p) / sikeres a menetben' }, { s: 'bad', label: 'javítható él, negatív kör' }, { s: 'path', label: 'kiemelt út' }, { s: 'dim', label: 'nem elérhető' }],
  notes: '<p><b>Az első eset:</b> sorrend (a, c), (b, a), (s, a), (s, b). Menetek után: 1.: 0, 4, 5, ∞; 2.: 0, 2, 5, 6; 3.: 0, 2, 5, 4. Az ellenőrző menet nem talál javítható élt, nincs negatív kör. ' +
    'A rossz sorrend miatt kell mind a 3 menet: a c értéke az a javulása után csak a következő menetben javulhat.</p>' +
    '<p><b>Negatív kör:</b> a → b → c → a összsúlya 2 − 4 + 1 = −1. A d értékek menetről menetre csökkennek, az ellenőrző menet javítható élt talál. A kört a p mutatókon visszalépve kapjuk meg.</p>' +
    '<p><b>Korai megállás:</b> ugyanaz a gráf jó sorrendben, (s, a), (s, b), (b, a), (a, c): az 1. menet után minden érték végleges, a 2. menetben semmi sem változik, ezért megállunk (a 3. menetet és az ellenőrzést megspóroljuk).</p>' +
    '<p><b>Nem elérhető negatív kör</b> (c → d → c, −2): a d értékük ∞ marad, az ellenőrzés nem jelez. A tétel csak az s-ből elérhető negatív körről szól.</p>' +
    '<p><b>Lépésszám:</b> (n − 1) · e relaxálás + e ellenőrzés: O(n · e); szomszédsági mátrixszal (minden menetben n² lehetséges élt nézünk) O(n³).</p>',
  run: function (p, R) { bfRun(p, R); autoScale(R, [[['G', 'T'], SIDE]]); }
};

export const floyd = {
  title: 'Floyd',
  intro: '<p>k = 1, …, n menetben frissítjük a D mátrixot: a k-adik sor és oszlop (kék) adja a kerülő utak két szakaszát. Csak a javuló cellákat mutatjuk lépésenként (rózsaszín cella, kék tagok), menetenként egy összegzéssel; a gráfon a k csúcs lila, a javult út türkiz.</p>',
  code: FLOYD_CODE,
  scenarios: [
    { name: 'Negatív éllel (4 csúcs)', params: { E: '1, 2, 3, 4, 1>3:-2, 2>1:4, 2>3:3, 3>4:2, 4>2:-1',
      pos: { 1: [0, 110, 'l'], 2: [140, 0, 't'], 3: [140, 220, 'b'], 4: [280, 110, 'r'] } } },
    { name: 'Negatív kör', params: { E: '1, 2, 3, 4, 1>2:2, 2>3:1, 3>1:-4, 3>4:2, 4>2:1',
      pos: { 1: [0, 110, 'l'], 2: [140, 0, 't'], 3: [140, 220, 'b'], 4: [280, 110, 'r'] } } },
    { name: 'A Dijkstra-példa gráfja (5 csúcs)', params: { E: E_DIJ, pos: POS_DIJ } }
  ],
  inputs: [IN_E],
  inputHelp: 'Legfeljebb 6 csúcs (hogy a mátrix olvasható maradjon). Irányított (u>v:w) és irányítatlan (u-v:w) él is lehet, a súly negatív is. A csúcsok sorszáma az első előfordulás sorrendje (pl. <code>1, 2, 3, 1>3:-2, …</code>).',
  validate: function (p) { checkGraph(parseGraph(p.E), { maxN: 6, maxE: 20 }); },
  legend: [{ s: 'pivot', label: 'k-adik sor/oszlop fejléce, k csúcs' }, { s: 'visit', label: 'a k-adik sor és oszlop' }, { s: 'active', label: 'D[i,k], D[k,j] / i' },
    { s: 'new', label: 'javult cella' }, { s: 'cmp', label: 'j' }, { s: 'path', label: 'az új (rövidebb) út' }, { s: 'bad', label: 'negatív átlóelem' }],
  notes: '<p><b>1. eset</b> (negatív éllel, negatív kör nélkül) végeredménye soronként: 1: 0, −1, −2, 0; 2: 4, 0, 2, 4; 3: 5, 1, 0, 2; 4: 3, −1, 1, 0.</p>' +
    '<p><b>2. eset:</b> az 1 → 2 → 3 → 1 kör összsúlya 2 + 1 − 4 = −1, ezért a végén az átló negatív elemeket tartalmaz.</p>' +
    '<p><b>3. eset:</b> az s sora a Dijkstra-algoritmus eredménye (0, 3, 1, 4, 7); Floyd a többi csúcsból induló távolságokat is megadja.</p>' +
    '<p><b>Lépésszám:</b> mindig pontosan n³ összehasonlítás: Θ(n³), O(n²) tár (egyetlen mátrix, helyben).</p>',
  run: function (p, R) { floydRun(p, R); autoScale(R, [[['G', 'D'], SIDE]]); }
};
