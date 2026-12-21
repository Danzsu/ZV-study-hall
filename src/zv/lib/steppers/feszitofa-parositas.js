import { util as U } from './engine.js';

var chip = U.chip;

function natSort(a, b) {
  var ra = String(a).match(/(\d+|\D+)/g) || [], rb = String(b).match(/(\d+|\D+)/g) || [];
  for (var i = 0; i < Math.min(ra.length, rb.length); i++) {
    var x = ra[i], y = rb[i];
    if (x === y) continue;
    if (/^\d/.test(x) && /^\d/.test(y)) return Number(x) - Number(y);
    return x < y ? -1 : 1;
  }
  return ra.length - rb.length;
}

function fmtW(w) { return String(Math.round(w * 1000) / 1000).replace('.', ','); }

function setStr(a) { return '{' + a.join(', ') + '}'; }

function en(u, v) { u = String(u); v = String(v); return (u.length === 1 && v.length === 1) ? u + v : u + '–' + v; }

function chips(list, s) { return list.map(function (x) { return chip(x, s); }).join(' '); }

/* fa-elrendezés: gyökerek balról jobbra, a levelek egymás mellett */
function treeLayout(roots, kids, dx, dy) {
  var pos = {}, slot = 0;
  var place = function (v, d) {
    var ch = kids[v] || [];
    if (!ch.length) { pos[v] = { x: slot * dx, y: d * dy }; slot++; return; }
    ch.forEach(function (c) { place(c, d + 1); });
    pos[v] = { x: (pos[ch[0]].x + pos[ch[ch.length - 1]].x) / 2, y: d * dy };
  };
  roots.forEach(function (r, i) { if (i) slot += 0.45; place(r, 0); });
  return pos;
}

function parseWG(str) {
  var nodes = [], seen = {}, edges = [], pairs = {};
  var add = function (x) { if (!seen[x]) { seen[x] = 1; nodes.push(x); } };
  String(str || '').split(/[,;\n]+/).forEach(function (tok) {
    tok = tok.trim(); if (!tok) return;
    if (/^[A-Za-z0-9_]+$/.test(tok)) { add(tok); return; }   // izolált csúcs
    var e = U.parseEdges(tok).edges[0];
    if (e.dir) throw new Error('Irányítatlan éleket adj meg (A-B:3), nem irányítottat: „' + tok + '”.');
    if (e.w === null || !isFinite(e.w)) throw new Error('Minden élnek legyen súlya (pl. A-B:3): „' + tok + '”.');
    if (e.u === e.v) throw new Error('Hurokél nem lehet: „' + tok + '”.');
    var key = [e.u, e.v].sort().join('|');
    if (pairs[key]) throw new Error('Az ' + e.u + '–' + e.v + ' él kétszer szerepel.');
    pairs[key] = 1; add(e.u); add(e.v);
    edges.push({ u: e.u, v: e.v, w: e.w, i: edges.length });
  });
  nodes.sort(natSort);
  return { nodes: nodes, edges: edges };
}

function checkWG(str) {
  var G = parseWG(str);
  if (!G.edges.length) throw new Error('Adj meg legalább egy élt (pl. A-B:3).');
  if (G.nodes.length > 10) throw new Error('Legfeljebb 10 csúcs legyen (olvashatóság).');
  if (G.edges.length > 16) throw new Error('Legfeljebb 16 él legyen.');
  G.nodes.forEach(function (v) { if (v.length > 3) throw new Error('A csúcsnevek legfeljebb 3 karakteresek legyenek: ' + v); });
  return G;
}
var EX_E = 'A-B:1, B-C:4, A-C:3, C-D:2, B-D:5, D-E:7, C-E:6';
var TIE_E = 'B-E:1, C-E:1, A-B:2, B-C:2, C-D:2, D-A:2, A-C:3';
var TIE2_E = 'D-A:2, C-D:2, B-C:2, A-B:2, C-E:1, B-E:1, A-C:3';
var DIS_E = 'A-B:3, B-C:1, A-C:2, C-D:4, A-D:6, G-H:2, H-K:1, G-K:3, L';
var WG_PRESETS = [
  { E: EX_E, pos: { A: { x: 0, y: 100 }, B: { x: 140, y: 0 }, C: { x: 140, y: 200 }, D: { x: 290, y: 100 }, E: { x: 430, y: 200 } } },
  { E: TIE_E, pos: { A: { x: 0, y: 0 }, B: { x: 180, y: 0 }, C: { x: 180, y: 180 }, D: { x: 0, y: 180 }, E: { x: 330, y: 90 } } },
  { E: DIS_E, pos: { A: { x: 0, y: 0 }, B: { x: 150, y: 0 }, C: { x: 150, y: 150 }, D: { x: 0, y: 150 }, G: { x: 270, y: 0 }, H: { x: 420, y: 0 }, K: { x: 345, y: 130 }, L: { x: 470, y: 140 } } }
];

function wgSig(G) {
  return { n: G.nodes.join(','), e: G.edges.map(function (e) { return [e.u, e.v].sort(natSort).join('-'); }).sort().join(',') };
}
WG_PRESETS.forEach(function (P) { P.sig = wgSig(parseWG(P.E)); });

function wgLayout(G) {
  var s = wgSig(G), i;
  for (i = 0; i < WG_PRESETS.length; i++) if (WG_PRESETS[i].sig.n === s.n && WG_PRESETS[i].sig.e === s.e) return WG_PRESETS[i].pos;
  for (i = 0; i < WG_PRESETS.length; i++) if (WG_PRESETS[i].sig.n === s.n) return WG_PRESETS[i].pos;
  return U.circle(G.nodes, 180, 150, 150);
}

function wgPanel(G, pos, ns, es, subs, title, extra) {
  var y0 = Infinity, y1 = -Infinity;
  G.nodes.forEach(function (v) { y0 = Math.min(y0, pos[v].y); y1 = Math.max(y1, pos[v].y); });
  var midY = (y0 + y1) / 2;
  var P = {
    type: 'graph', id: 'G', title: title,
    nodes: G.nodes.map(function (v) { return { id: v, label: v, x: pos[v].x, y: pos[v].y, s: ns[v] || null, sub: subs ? subs[v] : undefined, subPos: pos[v].y > midY + 1 ? 'b' : 't' }; }),
    edges: G.edges.map(function (e) { return { u: e.u, v: e.v, w: fmtW(e.w), s: es[e.i] || null, k: 'e' + e.i }; })
  };
  if (extra) Object.keys(extra).forEach(function (k) { P[k] = extra[k]; });
  return P;
}
var WG_INPUT_HELP = 'Irányítatlan, súlyozott élek vesszővel elválasztva: A-B:3 (tizedes súly ponttal: A-B:2.5). Izolált csúcs: csak a neve (pl. H). ' +
  'Legfeljebb 10 csúcs és 16 él. Ha a csúcshalmaz egy beépített példáéval egyezik, annak elrendezését kapja, különben körben helyezzük el a csúcsokat.';

function strList(a) { return (Array.isArray(a) ? a : U.parseList(a || '')).map(function (x) { return String(x).trim(); }).filter(function (x) { return x.length; }); }

function parsePairs(str, label) {
  var out = [];
  String(str || '').split(/[,;\s]+/).forEach(function (tok) {
    if (!tok) return;
    var m = tok.match(/^([^\s\-–]+)[\-–]([^\s\-–]+)$/);
    if (!m) throw new Error(label + ': nem értelmezhető él: „' + tok + '” (minta: a1-b2).');
    out.push([m[1], m[2]]);
  });
  return out;
}

function parseBip(p) {
  var A = strList(p.A), B = strList(p.B), inA = {}, inB = {};
  if (!A.length || !B.length) throw new Error('Mindkét osztályban legyen legalább egy csúcs.');
  A.forEach(function (a) { if (inA[a]) throw new Error('Ismétlődő csúcs az A osztályban: ' + a); inA[a] = 1; });
  B.forEach(function (b) {
    if (inB[b]) throw new Error('Ismétlődő csúcs a B osztályban: ' + b);
    if (inA[b]) throw new Error('A két osztály legyen diszjunkt: ' + b + ' mindkettőben szerepel.');
    inB[b] = 1;
  });
  var E = [], has = {};
  parsePairs(p.E, 'Élek').forEach(function (pr) {
    var a = pr[0], b = pr[1];
    [a, b].forEach(function (x) { if (!inA[x] && !inB[x]) throw new Error('Ismeretlen csúcs: ' + x + ' (nincs sem A-ban, sem B-ben).'); });
    if (inB[a] && inA[b]) { var t = a; a = b; b = t; }
    if (!(inA[a] && inB[b])) throw new Error('Az ' + pr[0] + '–' + pr[1] + ' él két végpontja ugyanabban az osztályban van: a gráf így nem páros (A, B).');
    var k = a + '|' + b;
    if (has[k]) throw new Error('Az ' + a + '–' + b + ' él kétszer szerepel.');
    has[k] = 1; E.push({ a: a, b: b, k: k });
  });
  var adj = {};
  A.forEach(function (a) { adj[a] = B.filter(function (b) { return has[a + '|' + b]; }); });
  return { A: A, B: B, E: E, has: has, adj: adj, inA: inA, inB: inB };
}

function checkBip(p, maxSide) {
  var bg = parseBip(p);
  maxSide = maxSide || 6;
  if (bg.A.length > maxSide || bg.B.length > 6) throw new Error('Osztályonként legfeljebb ' + (maxSide === 6 ? '6' : 'A-ban ' + maxSide + ', B-ben 6') + ' csúcs legyen.');
  if (bg.A.length + bg.B.length > 10) throw new Error('Összesen legfeljebb 10 csúcs legyen (olvashatóság).');
  if (!bg.E.length) throw new Error('Adj meg legalább egy élt.');
  if (bg.E.length > 20) throw new Error('Legfeljebb 20 él legyen.');
  bg.A.concat(bg.B).forEach(function (v) { if (v.length > 3) throw new Error('A csúcsnevek legfeljebb 3 karakteresek legyenek: ' + v); });
  return bg;
}

function parseMatching(bg, str, label) {
  var mA = {}, mB = {};
  parsePairs(str, label).forEach(function (pr) {
    var a = pr[0], b = pr[1];
    if (bg.inB[a] && bg.inA[b]) { var t = a; a = b; b = t; }
    if (!bg.has[a + '|' + b]) throw new Error(label + ': az ' + pr[0] + '–' + pr[1] + ' nem éle a gráfnak.');
    if (mA[a] || mB[b]) throw new Error(label + ': nem párosítás, mert ' + (mA[a] ? a : b) + ' két élre is illeszkedik.');
    mA[a] = b; mB[b] = a;
  });
  return { mA: mA, mB: mB };
}

function bipPos(bg) {
  var gy = 70, W = 230, h = Math.max(bg.A.length, bg.B.length) - 1, pos = {};
  bg.A.forEach(function (a, i) { pos[a] = { x: 0, y: ((h - (bg.A.length - 1)) / 2 + i) * gy }; });
  bg.B.forEach(function (b, i) { pos[b] = { x: W, y: ((h - (bg.B.length - 1)) / 2 + i) * gy }; });
  return pos;
}

function bipPanel(bg, pos, ns, es, subs, title, dash) {
  return {
    type: 'graph', id: 'G', title: title,
    nodes: bg.A.concat(bg.B).map(function (v) {
      return { id: v, label: v, x: pos[v].x, y: pos[v].y, s: ns[v] || null, bold: ns[v] === 'pivot', sub: subs && subs[v] ? subs[v] : undefined, subPos: bg.inA[v] ? 'l' : 'r' };
    }),
    edges: bg.E.map(function (e) { return { u: e.a, v: e.b, s: es[e.k] || null, k: e.a + '_' + e.b, dashed: !!(dash && dash[e.k]) }; })
  };
}

function mList(bg, mA) { return bg.A.filter(function (a) { return mA[a]; }).map(function (a) { return a + mA[a]; }); }

function mSize(bg, mA) { return bg.A.filter(function (a) { return mA[a]; }).length; }

function flipPath(path, mA, mB) {
  for (var i = 0; i + 1 < path.length; i += 2) { mA[path[i]] = path[i + 1]; mB[path[i + 1]] = path[i]; }
}

function pathEdgeKeys(bg, path) {
  var out = [];
  for (var i = 0; i + 1 < path.length; i++) { var x = path[i], y = path[i + 1]; out.push(bg.inA[x] ? x + '|' + y : y + '|' + x); }
  return out;
}

function keyName(k) { return k.replace('|', ''); }
var BIP_INPUTS = [
  { key: 'A', label: 'A osztály', type: 'array' },
  { key: 'B', label: 'B osztály', type: 'array' },
  { key: 'E', label: 'Élek (a-b párok)', type: 'textarea', wide: true }
];
var BIP_HELP = 'Az élek A–B párok vesszővel elválasztva, pl. a1-b2, a2-b1. Ellenőrizzük, hogy minden él egy A-beli és egy B-beli csúcsot köt össze (a gráf páros ezekkel az osztályokkal). Osztályonként legfeljebb 6, összesen legfeljebb 10 csúcs.';
/* példa páros gráfok */
var BX = { A: ['a1', 'a2', 'a3'], B: ['b1', 'b2', 'b3'], E: 'a1-b1, a1-b2, a2-b1, a3-b2, a3-b3' };
var B44 = { A: ['a1', 'a2', 'a3', 'a4'], B: ['b1', 'b2', 'b3', 'b4'] };
var KRUSKAL_CODE = [
  'Rendezzük az éleket: w(f₁) ≤ w(f₂) ≤ … ≤ w(fₑ)',
  'F ← ∅',
  'ciklus i ← 1 to e :',
  '  ha F ∪ {fᵢ} körmentes akkor  ▷ fᵢ két különböző komponenst köt össze',
  '    F ← F ∪ {fᵢ}',
  'vissza F'
];
var MAGYAR_CODE = [
  'M ← kiinduló párosítás (akár ∅)',
  'ismételd :  ▷ egy menet: javító út keresése alternáló erdővel',
  '  gyökerek ← A fedetlen csúcsai (0. szint); Q ← gyökerek',
  '  amíg Q ≠ ∅ :',
  '    a ← Kivesz(Q)',
  '    minden ab ∈ E \\ M élre, ahol b nincs az erdőben :',
  '      ha b fedetlen akkor',
  '        P ← az erdőbeli út a gyökértől b-ig  ▷ javító út',
  '        M ← M △ P; következő menet (2. sor)',
  '      különben a′ ← M(b); b és a′ az erdőbe (b ⇒ a′); Betesz(Q, a′)',
  '  ha nem volt javító út akkor vissza M  ▷ M maximális'
];

export const kruskal = {
  title: 'Kruskal algoritmusa',
  layout: 'wide',
  intro: '<p>Fent a rendezett éllista, lent a gráf (zöld: F erdő) és az unió-holvan táblázat (minden csúcs komponensének neve). Egy él akkor zár kört, ha a két végpontja egy komponensben van; ilyenkor narancssárga az F-beli út, amelyet bezárna. Unióskor a <b>kisebbik</b> komponenst nevezzük át.</p>',
  code: KRUSKAL_CODE,
  scenarios: [
    { name: 'Öt csúcs (A … E)', params: { E: EX_E } },
    { name: 'Egyenlő súlyú élek', params: { E: TIE_E } },
    { name: 'Egyenlő súlyúak más sorrendben', params: { E: TIE2_E } },
    { name: 'Nem összefüggő gráf (feszítő erdő)', params: { E: DIS_E } }
  ],
  inputs: [{ key: 'E', label: 'Élek súllyal (pl. A-B:3, B-C:1, …)', type: 'textarea', wide: true }],
  inputHelp: WG_INPUT_HELP + ' Egyenlő súlyú élek között a megadás sorrendje dönt.',
  validate: function (p) { checkWG(p.E); },
  legend: [{ s: 'active', label: 'vizsgált él (fᵢ)' }, { s: 'ok', label: 'bevett él (F)' }, { s: 'bad', label: 'kört zárna, kihagyjuk' }, { s: 'swap', label: 'a bezárt kör F-beli része' }, { s: 'cmp', label: 'Holvan-lekérdezés' }, { s: 'new', label: 'átnevezett csúcs' }, { s: 'dim', label: 'már nem kell vizsgálni' }],
  notes: '<p><b>Lépésszám:</b> a rendezés O(e log e) = O(e log n) (mert e ≤ n², így log e ≤ 2 log n). A Holvan-lekérdezések O(1)-esek (összesen O(e)), az átnevezések száma összesen ≤ n log₂ n, mert egy csúcs legfeljebb log₂ n-szer kap új nevet. Összesen <b>O(e log n)</b>.</p>' +
    '<p><b>Egyenlő súlyok:</b> a rendezés stabil, így az egyenlő súlyú élek a megadás sorrendjében jönnek. Más sorrend más MST-t adhat, de a súlya ugyanannyi (vö. a két „egyenlő súlyú” esetet).</p>' +
    '<p><b>Nem összefüggő gráf:</b> az algoritmus változtatás nélkül minimális feszítő erdőt ad (komponensenként MST-t, n − c élt).</p>',
  run: function (p, R) {
    var G = parseWG(p.E), n = G.nodes.length, pos = wgLayout(G);
    var sorted = G.edges.slice().sort(function (a, b) { return a.w - b.w || a.i - b.i; });
    var e_ = sorted.length;
    var comp = {}, members = {}, ren = {}, adjF = {};
    G.nodes.forEach(function (v) { comp[v] = v; members[v] = [v]; ren[v] = 0; adjF[v] = []; });
    var itemS = {}, itemSub = {}, es = {}, F = [], weight = 0, renTotal = 0, exam = 0;
    var hasTie = sorted.some(function (e, j) { return j > 0 && sorted[j - 1].w === e.w; });
    var eName = function (e) { return en(e.u, e.v); };
    var compList = function () {
      return G.nodes.filter(function (v) { return members[v] && members[v].length; })
        .map(function (v) { return members[v].slice().sort(natSort); })
        .sort(function (a, b) { return natSort(a[0], b[0]); });
    };
    var compStr = function () { return compList().map(setStr).join(' '); };
    var scene = function (o) {
      o = o || {};
      var items = sorted.map(function (e, j) {
        return { v: eName(e) + '(' + fmtW(e.w) + ')', k: e.i, s: itemS[j] || null, sub: itemSub[j] || ' ' };
      });
      var ees = {}; Object.keys(es).forEach(function (k) { ees[k] = es[k]; });
      (o.pathE || []).forEach(function (i) { ees[i] = 'swap'; });
      if (o.edge !== undefined) ees[o.edge] = o.edgeS || 'active';
      var ns = {};
      (o.renamed || []).forEach(function (v) { ns[v] = 'new'; });
      (o.ends || []).forEach(function (v) { ns[v] = o.endS || 'cmp'; });
      var cst = {};
      (o.ends || []).forEach(function (v) { cst['0,' + G.nodes.indexOf(v)] = 'cmp'; });
      (o.renamed || []).forEach(function (v) { var c = G.nodes.indexOf(v); cst['0,' + c] = 'new'; cst['1,' + c] = 'new'; });
      return [
        { type: 'array', id: 'L', title: 'Élek súly szerint rendezve: f₁, …, fₑ (e = ' + e_ + ')', items: items, fontSize: 15, cellH: 34,
          ptrs: o.i ? [{ i: o.i, label: 'i' }] : [] },
        wgPanel(G, pos, ns, ees, null, 'G és az F erdő (zöld élek)', { br: true, scale: 0.8 }),
        { type: 'table', id: 'K', title: 'Unió-holvan: a csúcsok komponensének neve', colHead: G.nodes, rowHead: ['Holvan', 'átnev.'], corner: '',
          rows: [G.nodes.map(function (v) { return comp[v]; }), G.nodes.map(function (v) { return ren[v]; })], states: cst, minW: 32, scale: 0.9 }
      ];
    };
    var vars = function (o) {
      o = o || {};
      var v = {};
      v.i = o.i || '–';
      v['fᵢ'] = o.e ? eName(o.e) + ', w = ' + fmtW(o.e.w) : '–';
      if (o.hu !== undefined) { v['Holvan(' + o.e.u + ')'] = o.hu; v['Holvan(' + o.e.v + ')'] = o.hv; }
      v.F = F.length ? setStr(F.map(eName)) : '∅';
      v.komponensek = compStr();
      return v;
    };
    var stats = function () { return { 'vizsgált élek': exam, 'bevett élek': F.length, 'összsúly': fmtW(weight), 'átnevezések': renTotal }; };
    var fr = function (line, msg, o) { R.frame({ scene: scene(o), line: line, msg: msg, vars: vars(o), stats: stats() }); };

    fr(1, 'Az élek súly szerint növekvő sorrendben: ' + sorted.map(function (e) { return eName(e) + '(' + fmtW(e.w) + ')'; }).join(', ') + '.' +
      (hasTie ? ' <b>Egyenlő súlyúak</b> között a megadás sorrendje dönt (stabil rendezés).' : ''));
    fr(2, 'F ← ∅. Kezdetben minden csúcs külön komponens (' + n + ' egycsúcsú fa). Az unió-holvan táblázat minden csúcsnál a komponense nevét tárolja; kezdetben ez maga a csúcs.');
    var stopped = false;
    for (var j = 0; j < e_; j++) {
      var e = sorted[j], i = j + 1;
      exam++;
      itemS[j] = 'active';
      fr(3, 'i = ' + i + ': a következő él f' + '<sub>' + i + '</sub> = ' + chip(eName(e), 'active') + ', súlya ' + fmtW(e.w) + '.', { i: i, e: e, edge: e.i, ends: [e.u, e.v] });
      var a = comp[e.u], b = comp[e.v];
      if (a !== b) {
        fr(4, 'Holvan(' + e.u + ') = ' + chip(a, 'cmp') + ' ≠ Holvan(' + e.v + ') = ' + chip(b, 'cmp') + ': ' + eName(e) + ' két különböző komponenst köt össze, ezért F ∪ {' + eName(e) + '} körmentes.',
          { i: i, e: e, edge: e.i, ends: [e.u, e.v], hu: a, hv: b });
        F.push(e); weight += e.w; es[e.i] = 'tree'; itemS[j] = 'ok'; itemSub[j] = 'be';
        adjF[e.u].push({ to: e.v, i: e.i }); adjF[e.v].push({ to: e.u, i: e.i });
        fr(5, 'F ← F ∪ {' + eName(e) + '}. Bevett élek: ' + F.length + ', összsúly: ' + fmtW(weight) + '.', { i: i, e: e, ends: [e.u, e.v], hu: a, hv: b });
        // unió: a kisebbik komponenst nevezzük át
        var keep = a, rn = b, why;
        if (members[a].length < members[b].length) { keep = b; rn = a; why = 'a(z) „' + a + '” komponens a kisebbik (' + members[a].length + ' &lt; ' + members[b].length + ')'; }
        else if (members[a].length > members[b].length) why = 'a(z) „' + b + '” komponens a kisebbik (' + members[b].length + ' &lt; ' + members[a].length + ')';
        else why = 'egyforma méretűek (' + members[a].length + ' = ' + members[b].length + '), ilyenkor a második végpont (' + e.v + ') komponensét nevezzük át';
        var moved = members[rn].slice().sort(natSort);
        moved.forEach(function (v) { comp[v] = keep; ren[v]++; });
        renTotal += moved.length;
        members[keep] = members[keep].concat(members[rn]); delete members[rn];
        fr(5, 'Unió(' + e.u + ', ' + e.v + '): ' + why + '. Csúcsainak (' + chips(moved, 'new') + ') új neve: „' + keep + '”, ez ' + moved.length + ' átnevezés. Komponensek: ' + compStr() + '.',
          { i: i, e: e, renamed: moved });
        if (F.length === n - 1 && j < e_ - 1) {
          var rest = [];
          for (var jj = j + 1; jj < e_; jj++) { itemS[jj] = 'dim'; itemSub[jj] = '–'; es[sorted[jj].i] = 'dim'; rest.push(eName(sorted[jj])); }
          fr(3, 'F-ben már n − 1 = ' + (n - 1) + ' él van, tehát F feszítőfa. A maradék élek (' + rest.join(', ') + ') mind kört alkotnának, ezért a ciklus itt <b>le is állhat</b>.', {});
          stopped = true;
          break;
        }
      } else {
        var path = (function () {
          var prev = {}, Q = [e.u], seen = {}; seen[e.u] = 1;
          while (Q.length) {
            var x = Q.shift(); if (x === e.v) break;
            adjF[x].forEach(function (o) { if (!seen[o.to]) { seen[o.to] = 1; prev[o.to] = { v: x, i: o.i }; Q.push(o.to); } });
          }
          var vs = [e.v], ei = [], y = e.v;
          while (y !== e.u) { ei.push(prev[y].i); y = prev[y].v; vs.push(y); }
          return { vs: vs.reverse(), ei: ei };
        })();
        itemS[j] = 'bad'; itemSub[j] = 'kör';
        fr(4, 'Holvan(' + e.u + ') = ' + chip(a, 'cmp') + ' = Holvan(' + e.v + ') = ' + chip(b, 'cmp') + ': ' + e.u + ' és ' + e.v + ' már egy komponensben vannak. F-ben van köztük út (' + chip(path.vs.join('–'), 'swap') + '), így ' +
          '<span class="bad">' + eName(e) + ' kört zárna</span> – kihagyjuk.', { i: i, e: e, edge: e.i, edgeS: 'bad', ends: [e.u, e.v], endS: 'bad', hu: a, hv: b, pathE: path.ei });
        es[e.i] = 'dim';
      }
    }
    var cl = compList(), c = cl.length;
    var skipped = sorted.filter(function (e, j) { return itemS[j] === 'bad'; }).map(eName);
    var sumStr = F.map(function (e) { return fmtW(e.w); }).join(' + ') + ' = ' + fmtW(weight);
    var fin;
    if (c === 1) {
      fin = '<span class="ok">Kész: F = ' + setStr(F.map(eName)) + ' minimális összsúlyú feszítőfa, súlya ' + sumStr + '.</span> ';
    } else {
      fin = '<span class="ok">Kész: a gráf nem összefüggő (' + c + ' komponens: ' + cl.map(setStr).join(', ') + '), így F = ' + setStr(F.map(eName)) + ' minimális összsúlyú <b>feszítő erdő</b>: n − c = ' + n + ' − ' + c + ' = ' + F.length + ' él, súlya ' + (F.length ? sumStr : '0') + '.</span> ';
    }
    fin += (skipped.length ? 'Kört alkotó, kihagyott élek: ' + skipped.join(', ') + '. ' : '') +
      (stopped ? 'A maradék éleket nem kellett megvizsgálni. ' : '') +
      exam + ' élt vizsgáltunk, összesen ' + renTotal + ' átnevezés történt (egy csúcs legfeljebb ⌊log₂ n⌋ = ' + Math.floor(Math.log(n) / Math.LN2 + 1e-9) + ' alkalommal kaphat új nevet).';
    G.edges.forEach(function (e) { if (es[e.i] !== 'tree') es[e.i] = 'dim'; });
    fr(6, fin, {});
  }
};

export const magyarModszer = {
  title: 'Magyar módszer',
  layout: 'wide',
  intro: '<p>Balra a páros gráf (vastag zöld: M, kék: az erdő A→B élei, „sz.”: szint az erdőben), középen az alternáló erdő, jobbra a sor (Q). ' +
    'Fedetlen b esetén megvan a javító út (türkiz), és M ← M △ P. Ha a sor kiürül, M maximális; a lila csúcsok a Kőnig-féle lefogó halmaz.</p>',
  code: MAGYAR_CODE,
  scenarios: [
    { name: 'Kezdő párosítás: M = {a1b1, a3b2}', params: { A: BX.A, B: BX.B, E: BX.E, M: 'a1-b1, a3-b2' } },
    { name: 'Üres párosításból (4 + 4 csúcs)', params: { A: B44.A, B: B44.B, E: 'a1-b1, a1-b2, a1-b3, a2-b1, a3-b2, a3-b3, a4-b3, a4-b4', M: '' } },
    { name: 'Nincs teljes párosítás (Kőnig, Hall)', params: { A: B44.A, B: B44.B, E: 'a1-b1, a1-b2, a2-b1, a3-b1, a3-b2, a4-b2, a4-b3, a4-b4', M: '' } }
  ],
  inputs: BIP_INPUTS.concat([{ key: 'M', label: 'Kiinduló párosítás (üres is lehet)', type: 'text' }]),
  inputHelp: BIP_HELP + ' A kiinduló párosítás élei is a-b párok (pl. a1-b1, a3-b2); üresen hagyva M = ∅.',
  validate: function (p) { var bg = checkBip(p); parseMatching(bg, p.M, 'Kiinduló párosítás'); },
  legend: [{ s: 'match', label: 'M-beli él' }, { s: 'visit', label: 'erdőbeli csúcs / A→B erdőél' }, { s: 'active', label: 'a: feldolgozott csúcs, vizsgált él' }, { s: 'cmp', label: 'kihagyott él' }, { s: 'path', label: 'javító út (szaggatott: nem M-beli éle)' }, { s: 'new', label: 'javítással bevett él' }, { s: 'bad', label: 'kivett él / Hall-sértő X' }, { s: 'pivot', label: 'Kőnig-lefogás T' }],
  notes: '<p><b>Lépésszám:</b> egy menet egy bejárás: minden A-csúcs legfeljebb egyszer kerül a sorba, és minden élt legfeljebb egyszer vizsgálunk, O(n + e). Legfeljebb ν(G) ≤ n/2 javítás, így O(n(n + e)).</p>' +
    '<p><b>Megállás után:</b> X = az utolsó erdő csúcsai. T = (A \\ X) ∪ (B ∩ X) lefogó, |T| = |M| (Kőnig: ν = τ). Ha maradt fedetlen A-csúcs, akkor X<sub>A</sub> = A ∩ X sérti a Hall-feltételt: N(X<sub>A</sub>) = B ∩ X, és |B ∩ X| = |A ∩ X| − (gyökerek száma) &lt; |X<sub>A</sub>|.</p>',
  run: function (p, R) {
    var bg = parseBip(p), m0 = parseMatching(bg, p.M, 'Kiinduló párosítás'), mA = m0.mA, mB = m0.mB, pos = bipPos(bg);
    var phase = 0, exam = 0, augs = 0;
    var inF = {}, lev = {}, par = {}, kids = {}, roots = [], Q = [];
    var all = bg.A.concat(bg.B);
    var covered = function (v) { return bg.inA[v] ? !!mA[v] : !!mB[v]; };
    var scene = function (o) {
      o = o || {};
      var ns = {}, es = {}, subs = {}, dash = {};
      bg.E.forEach(function (e) { if (mA[e.a] === e.b) es[e.k] = 'match'; });
      if (!o.T && !o.hall) Object.keys(inF).forEach(function (v) { ns[v] = 'visit'; subs[v] = 'sz. ' + lev[v]; if (bg.inB[v] && par[v] !== undefined) es[par[v] + '|' + v] = 'visit'; });
      if (o.a) ns[o.a] = 'active';
      if (o.edge) es[o.edge] = o.edgeS || 'active';
      if (o.path) { o.path.forEach(function (v) { ns[v] = 'path'; }); pathEdgeKeys(bg, o.path).forEach(function (x) { var inM = mA[x.split('|')[0]] === x.split('|')[1]; es[x] = inM ? 'match' : 'path'; dash[x] = !inM; }); }
      if (o.flip) { o.flip.rem.forEach(function (x) { es[x] = 'bad'; }); o.flip.add.forEach(function (x) { es[x] = 'new'; }); o.flip.vs.forEach(function (v) { ns[v] = 'path'; }); }
      if (o.T) { all.forEach(function (v) { ns[v] = null; subs[v] = undefined; }); o.T.forEach(function (v) { ns[v] = 'pivot'; subs[v] = 'T'; }); }
      if (o.hall) { all.forEach(function (v) { ns[v] = null; subs[v] = undefined; }); o.hall.X.forEach(function (v) { ns[v] = 'bad'; subs[v] = 'X'; }); o.hall.N.forEach(function (v) { ns[v] = 'cmp'; subs[v] = 'N(X)'; }); }
      // erdő panel
      var fv = Object.keys(inF), fpanel;
      if (!fv.length) {
        fpanel = { type: 'text', id: 'F', title: 'Alternáló erdő', html: '<p class="mut">' + (o.emptyMsg || '(üres erdő)') + '</p>' };
      } else {
        var fpos = treeLayout(roots, kids, 54, 52), fns = {};
        fv.forEach(function (v) { fns[v] = 'visit'; });
        if (o.T) o.T.forEach(function (v) { if (inF[v]) fns[v] = 'pivot'; });
        if (o.hall) { o.hall.X.forEach(function (v) { fns[v] = 'bad'; }); o.hall.N.forEach(function (v) { fns[v] = 'cmp'; }); }
        if (o.a && inF[o.a]) fns[o.a] = 'active';
        var pe = {};
        if (o.path) { o.path.forEach(function (v) { fns[v] = 'path'; }); o.path.forEach(function (v) { pe[v] = 1; }); }
        if (o.flip) o.flip.vs.forEach(function (v) { fns[v] = 'path'; pe[v] = 1; });
        fpanel = {
          type: 'graph', id: 'F', title: (o.T || o.hall) ? 'Az utolsó alternáló erdő: X' : 'Alternáló erdő (' + roots.length + ' gyökér)', scale: 0.85,
          nodes: fv.map(function (v) { return { id: v, label: v, x: fpos[v].x, y: fpos[v].y, s: fns[v] }; }),
          edges: fv.filter(function (v) { return par[v] !== undefined; }).map(function (v) {
            return { u: par[v], v: v, k: 'f' + v, s: (pe[v] && pe[par[v]]) ? 'path' : bg.inA[v] ? 'match' : 'visit' };
          })
        };
      }
      return [
        bipPanel(bg, pos, ns, es, subs, 'G = (A, B; E), M és az erdő', dash),
        fpanel,
        { type: 'list', id: 'Q', title: 'Sor (Q)', items: Q.slice(), style: 'queue', dir: 'v', empty: '∅' }
      ];
    };
    var vars = function (o) {
      o = o || {};
      return { menet: phase || '–', a: o.a || '–', b: o.b || '–', gyökerek: roots.length ? roots.join(', ') : '–', M: setStr(mList(bg, mA)), '|M|': mSize(bg, mA) };
    };
    var stats = function () { return { '|M|': mSize(bg, mA), 'menet': phase, 'vizsgált élek': exam, 'javítások': augs }; };
    var fr = function (line, msg, o) { R.frame({ scene: scene(o), line: line, msg: msg, vars: vars(o), stats: stats() }); };

    fr(1, 'Kiinduló párosítás: M = ' + setStr(mList(bg, mA)) + ', |M| = ' + mSize(bg, mA) + '.', { emptyMsg: 'Az erdőt minden menet elején újraépítjük.' });
    var finish = function () {
      var X = {}; Object.keys(inF).forEach(function (v) { X[v] = 1; });
      var nu = mSize(bg, mA);
      var T = bg.A.filter(function (a) { return !X[a]; }).concat(bg.B.filter(function (b) { return X[b]; }));
      var XA = bg.A.filter(function (a) { return X[a]; }), XB = bg.B.filter(function (b) { return X[b]; });
      var perfect = nu === bg.A.length && bg.A.length === bg.B.length;
      fr(11, '<span class="ok">Nincs javító út, ezért M maximális (Berge-tétel): ν(G) = |M| = ' + nu + '.</span> ' +
        (nu === bg.A.length ? (perfect ? 'M teljes párosítás.' : 'M fedi az A osztályt.') : 'Fedetlen A-csúcs maradt (' + bg.A.filter(function (a) { return !mA[a]; }).join(', ') + '), így A-t fedő párosítás nincs.'), {});
      var Xs = Object.keys(X).length ? setStr(all.filter(function (v) { return X[v]; })) : '∅';
      Q = [];
      fr(11, '<b>Kőnig-lefogás:</b> X = az utolsó alternáló erdő csúcsai = ' + Xs + '. T = (A \\ X) ∪ (B ∩ X) = ' + setStr(T) + '. ' +
        'Minden élnek van T-beli végpontja, és |T| = ' + T.length + ' = |M|. Mivel ν ≤ τ ≤ |T| = |M| ≤ ν, itt ν(G) = τ(G) = ' + nu + ' (Kőnig tétele).',
        { T: T, emptyMsg: 'Az erdő csúcsai (X): ' + Xs });
      if (XA.length && XA.length > XB.length) {
        fr(11, '<b>Hall-feltételt sértő halmaz:</b> X<sub>A</sub> = A ∩ X = ' + setStr(XA) + ', szomszédai N(X<sub>A</sub>) = B ∩ X = ' + setStr(XB) + '. ' +
          '|N(X<sub>A</sub>)| = ' + XB.length + ' &lt; ' + XA.length + ' = |X<sub>A</sub>|, ezért Hall tétele szerint nincs A-t fedő párosítás – ez a „tanú”.',
          { hall: { X: XA, N: XB }, emptyMsg: 'X<sub>A</sub> = ' + setStr(XA) + ', N(X<sub>A</sub>) = ' + setStr(XB) });
      }
    };
    while (true) {
      phase++;
      inF = {}; lev = {}; par = {}; kids = {};
      roots = bg.A.filter(function (a) { return !mA[a]; });
      Q = roots.slice();
      roots.forEach(function (r) { inF[r] = 1; lev[r] = 0; kids[r] = []; });
      if (!roots.length) {
        fr(3, phase + '. menet: nincs fedetlen A-beli csúcs, így az erdő üres. Javító út sincs, hiszen minden javító út egyik vége fedetlen A-csúcs (páratlan hosszú út A és B között).', { emptyMsg: '(üres erdő: nincs fedetlen A-csúcs)' });
        finish();
        return;
      }
      fr(3, phase + '. menet: az erdő gyökerei az A fedetlen csúcsai: ' + chips(roots, 'visit') + ' (0. szint). ' + (roots.length > 1 ? 'Mind bekerülnek a sorba.' : 'Bekerül a sorba.'), {});
      var found = null;
      while (Q.length && !found) {
        var a = Q.shift();
        fr([4, 5], 'Q ≠ ∅, a ← Kivesz(Q) = ' + chip(a, 'active') + ' (szint ' + lev[a] + '). Végignézzük a szomszédait: ' + (bg.adj[a].length ? bg.adj[a].join(', ') : 'nincs') + '.', { a: a });
        for (var j = 0; j < bg.adj[a].length && !found; j++) {
          var b = bg.adj[a][j], k = a + '|' + b;
          exam++;
          if (mA[a] === b) { fr(6, a + b + ' ∈ M: A-ból B-be csak nem M-beli élen lépünk, ezt kihagyjuk.', { a: a, b: b, edge: k, edgeS: 'cmp' }); continue; }
          if (inF[b]) { fr(6, b + ' már az erdőben van (' + lev[b] + '. szint), kihagyjuk.', { a: a, b: b, edge: k, edgeS: 'cmp' }); continue; }
          if (!mB[b]) {
            par[b] = a; lev[b] = lev[a] + 1; inF[b] = 1; kids[a].push(b); kids[b] = [];
            var path = [b], x = b;
            while (par[x] !== undefined) { x = par[x]; path.unshift(x); }
            fr(7, a + ' → ' + b + ' (nem M-beli), és ' + chip(b, 'path') + ' <b>fedetlen</b>: találtunk javító utat!', { a: a, b: b, edge: k, edgeS: 'path' });
            fr(8, 'A javító utat a fa mentén visszafelé olvassuk ki, ' + b + ' csúcstól a gyökérig (' + path[0] + '): P = ' + chip(path.join(' '), 'path') + ', ' + (path.length - 1) + ' él.', { path: path, b: b });
            var ks = pathEdgeKeys(bg, path), add = ks.filter(function (y, i) { return i % 2 === 0; }), rem = ks.filter(function (y, i) { return i % 2 === 1; });
            flipPath(path, mA, mB); augs++;
            fr(9, 'M ← M △ P: ' + (rem.length ? 'kivesszük: ' + rem.map(keyName).join(', ') + '; ' : '') + 'bevesszük: ' + add.map(keyName).join(', ') + '. Új M = ' + setStr(mList(bg, mA)) + ', |M| = ' + mSize(bg, mA) + '. Jöhet a következő menet.',
              { flip: { add: add, rem: rem, vs: path } });
            found = path;
          } else {
            var a2 = mB[b];
            par[b] = a; par[a2] = b; lev[b] = lev[a] + 1; lev[a2] = lev[a] + 2; inF[b] = 1; inF[a2] = 1;
            kids[a].push(b); kids[b] = [a2]; kids[a2] = []; Q.push(a2);
            fr(10, a + ' → ' + b + ' (nem M-beli). ' + b + ' fedett, a párja a′ = M(' + b + ') = ' + a2 + ': ' + b + ' ⇒ ' + a2 + '. ' + b + ' és ' + a2 + ' az erdőbe kerül (' + lev[b] + '. és ' + lev[a2] + '. szint), ' + a2 + ' a sor végére.', { a: a, b: b, edge: k, edgeS: 'active' });
          }
        }
      }
      if (!found) {
        fr(11, 'A sor kiürült, az erdő nem bővíthető tovább, és nem találtunk javító utat: <b>nincs</b> javító út.', {});
        finish();
        return;
      }
    }
  }
};
