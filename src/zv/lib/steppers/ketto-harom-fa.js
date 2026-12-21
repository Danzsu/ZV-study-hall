import { util as U } from './engine.js';

var chip = U.chip;

function M() { // M(kulcs1, érték1, kulcs2, érték2, ...) -> objektum (null kulcsot kihagy)
  var m = {};
  for (var i = 0; i + 1 < arguments.length; i += 2) { var k = arguments[i]; if (k !== null && k !== undefined) m[k] = arguments[i + 1]; }
  return m;
}

function ext(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

// névelő számok elé: az 1, az 5, az 50, a 2, a 10 ...
function az(n) { var s = String(n); if (s === '1') return 'az'; return s.charAt(0) === '5' ? 'az' : 'a'; }

function Az(n) { return az(n) === 'az' ? 'Az' : 'A'; }

function kStr(K) { return '[' + K.join(' ') + ']'; }

function parseKeys(str, label) {
  if (Array.isArray(str)) return str.slice();
  var t = String(str === undefined || str === null ? '' : str).trim();
  if (!t) return [];
  return t.split(/[\s,;]+/).filter(function (x) { return x.length; }).map(function (p) {
    var n = Number(p);
    if (!isFinite(n) || Math.floor(n) !== n) throw new Error((label || 'Kulcsok') + ': csak egész számokat adj meg (hibás: „' + p + '”).');
    return n;
  });
}

function fmtKeys(a) { return (a || []).join(', '); }

function checkKeys(a, label, max) {
  if (a.length > max) throw new Error(label + ': legfeljebb ' + max + ' kulcsot adj meg.');
  a.forEach(function (x) { if (x < 0 || x > 999) throw new Error(label + ': a kulcsok 0 és 999 közötti egészek legyenek.'); });
}

function uniq(a) { var s = {}, out = []; a.forEach(function (x) { if (!s[x]) { s[x] = 1; out.push(x); } }); return out; }

function assertSet(actual, set, what) {
  var exp = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  if (actual.join(',') !== exp.join(',')) throw new Error('Belső hiba (' + what + '): a kulcshalmaz eltér.');
}

function seqPanel(items, cur, title, lab) {
  return { type: 'list', id: 'SEQ', title: title, items: items.map(function (v, i) { return { v: lab ? lab(v) : v, s: i < cur ? 'dim' : i === cur ? 'active' : null }; }) };
}

function mkEmit(R, scene, vars, stats, after) {
  return {
    live: !!R,
    f: function (o) {
      if (!R) return;
      R.frame({ scene: scene(o), line: o.line === undefined ? null : o.line, msg: o.msg, vars: vars ? vars(o) : null, stats: stats ? stats() : null });
      if (after) after();
    }
  };
}
var QUIET = { live: false, f: function () { } };

function L23() { return { N: {}, root: null, cnt: 0 }; }

function lLeaf(T, x) { var id = 'L' + x; T.N[id] = { leaf: true, key: x }; return id; }

function lInner(T, ch) { var id = 'i' + (++T.cnt); T.N[id] = { leaf: false, ch: ch }; return id; }

function lMin(T, id) { var n = T.N[id]; while (!n.leaf) n = T.N[n.ch[0]]; return n.key; }

function lGuides(T, id) { var n = T.N[id]; return n.leaf ? [] : n.ch.slice(1).map(function (c) { return lMin(T, c); }); }

function lPar(T, id) { for (var k in T.N) { var n = T.N[k]; if (!n.leaf && n.ch.indexOf(id) >= 0) return k; } return null; }

function lHeight(T) { if (!T.root) return -1; var h = 0, n = T.N[T.root]; while (!n.leaf) { h++; n = T.N[n.ch[0]]; } return h; }

function lLeaves(T) { var out = []; if (T.root) (function w(id) { var n = T.N[id]; if (n.leaf) out.push(n.key); else n.ch.forEach(w); })(T.root); return out; }

function lSnap(T) { var m = {}; Object.keys(T.N).forEach(function (id) { if (!T.N[id].leaf) m[id] = lGuides(T, id); }); return m; }

function lCheck(T) {
  if (!T.root) { if (Object.keys(T.N).length) throw new Error('Belső hiba (2-3 fa): árva csúcsok.'); return; }
  var depth = null, prev = -Infinity, cnt = 0;
  (function w(id, d) {
    var n = T.N[id]; if (!n) throw new Error('Belső hiba (2-3 fa): hiányzó csúcs.');
    cnt++;
    if (n.leaf) {
      if (depth === null) depth = d; else if (depth !== d) throw new Error('Belső hiba (2-3 fa): a levelek nem egy szinten vannak.');
      if (n.key <= prev) throw new Error('Belső hiba (2-3 fa): a levelek nem rendezettek.');
      prev = n.key; return;
    }
    if (n.ch.length < 2 || n.ch.length > 3) throw new Error('Belső hiba (2-3 fa): ' + n.ch.length + ' gyerekes belső csúcs.');
    n.ch.forEach(function (c) { w(c, d + 1); });
  })(T.root, 0);
  if (cnt !== Object.keys(T.N).length) throw new Error('Belső hiba (2-3 fa): árva csúcsok.');
}

// útválasztás az útjelzők szabálya szerint
function lRoute(g, x) {
  if (x < g[0]) return { i: 0, c: 1, ks: ['cmp'], line: 0, txt: 'x = ' + x + ' < ' + g[0] + ' (1. útjelző), ezért az 1. (bal) gyerekbe lépünk' };
  if (g.length === 1) return { i: 1, c: 1, ks: ['cmp'], line: 1, txt: 'x = ' + x + ' ≥ ' + g[0] + ' (az egyetlen útjelző), és csak 2 gyerek van, ezért a 2. (jobb) gyerekbe lépünk' };
  if (x < g[1]) return { i: 1, c: 2, ks: ['cmp', 'cmp'], line: 1, txt: g[0] + ' ≤ x = ' + x + ' < ' + g[1] + ', ezért a 2. (középső) gyerekbe lépünk' };
  return { i: 2, c: 2, ks: ['cmp', 'cmp'], line: 2, txt: 'x = ' + x + ' ≥ ' + g[1] + ' (2. útjelző), ezért a 3. (jobb) gyerekbe lépünk' };
}

function lPanel(T, o, lastG) {
  var nodes = {};
  Object.keys(T.N).forEach(function (id) {
    var n = T.N[id], nd;
    if (n.leaf) nd = { keys: [n.key], s: (o.ns && o.ns[id]) || 'done' };
    else {
      var g = lGuides(T, id), old = lastG ? lastG[id] : null, ex = (o.ks && o.ks[id]) || [];
      var ks = g.map(function (v, j) { return ex[j] || (lastG && (!old || old.indexOf(v) < 0) ? 'new' : null); });
      nd = { keys: g, ch: n.ch.slice(), s: (o.ns && o.ns[id]) || null };
      if (ks.some(Boolean)) nd.ks = ks;
    }
    if (o.es && o.es[id]) nd.es = o.es[id];
    nodes[id] = nd;
  });
  var n = lLeaves(T).length, h = lHeight(T);
  return { type: 'tree', kind: 'multi', id: 'T', title: o.title || ('2-3 fa (levélorientált) – ' + n + ' levél, h = ' + Math.max(h, 0)), root: T.root, nodes: nodes, float: o.float || [], marks: o.marks || [], hgap: 12 };
}

function lDesc(T, id) { if (!id || !T.N[id]) return '–'; return T.N[id].leaf ? 'levél ' + T.N[id].key : 'útjelzők ' + kStr(lGuides(T, id)); }

function lDiffTxt(T, lastG) {
  var out = [];
  Object.keys(T.N).forEach(function (id) {
    if (T.N[id].leaf || !lastG || !lastG[id]) return;
    var g = lGuides(T, id);
    if (g.join(',') !== lastG[id].join(',')) out.push(kStr(lastG[id]) + ' → ' + kStr(g));
  });
  return out.length ? ' Útjelzők frissítése: ' + out.join(', ') + '.' : '';
}

function esPath(path) { var m = {}; path.forEach(function (c) { m[c] = 'active'; }); return m; }

/* -- beszúrás (E: képkocka-kibocsátó; st: számlálók) -- */
function lIns(T, x, E, st) {
  var fx = function (at) { return [{ id: 'fx', keys: [x], at: at, dx: 0, dy: -36 }]; };
  if (!T.root) {
    T.root = lLeaf(T, x);
    E.f({ line: 2, msg: 'A fa üres: ' + chip(x, 'new') + ' lesz az egyetlen levél, egyben a gyökér is.', ns: M(T.root, 'new') });
    return 'ok';
  }
  var R0 = T.N[T.root];
  if (R0.leaf) {
    st.cmp++;
    if (R0.key === x) {
      E.f({ line: 3, msg: 'A gyökér egyetlen levél, és éppen ' + x + ': a kulcs már a fában van, nem szúrjuk be újra.', ns: M(T.root, 'found'), float: fx(T.root) });
      return 'dup';
    }
    E.f({ line: 3, msg: 'A gyökér egyetlen levél (' + R0.key + '). Mellé kell tenni az új ' + chip(x, 'new') + ' levelet, de egy belső csúcsnak legalább 2 gyereke kell.', ns: M(T.root, 'cmp'), float: fx(T.root) });
    var nl = lLeaf(T, x), old = T.root;
    T.root = lInner(T, x < R0.key ? [nl, old] : [old, nl]);
    E.f({ line: 3, msg: 'Új belső csúcs lesz a gyökér, gyerekei a két levél növekvő sorrendben. Az útjelzője a 2. részfa minimuma: ' + chip(Math.max(x, R0.key), 'new') + '. A fa magassága 1 lett.', ns: M(nl, 'new') });
    return 'ok';
  }
  var v = T.root, path = [];
  E.f({ line: 4, v: v, msg: 'Az új ' + chip(x, 'new') + ' kulcs helyét a gyökértől lefelé keressük, az útjelzők alapján.', ns: M(v, 'active'), float: fx(v), marks: [{ node: v, label: 'v' }] });
  while (!T.N[T.N[v].ch[0]].leaf) {
    var g = lGuides(T, v), r = lRoute(g, x), c = T.N[v].ch[r.i];
    st.cmp += r.c;
    E.f({ line: 5, v: v, msg: 'v útjelzői: ' + kStr(g) + '. ' + r.txt + '.', ns: M(v, 'cmp'), ks: M(v, r.ks), es: esPath(path.concat([c])), float: fx(v), marks: [{ node: v, label: 'v' }] });
    path.push(c); v = c;
  }
  var leaves = T.N[v].ch.map(function (c2) { return T.N[c2].key; });
  var j = leaves.indexOf(x);
  st.cmp += j >= 0 ? j + 1 : leaves.length;
  if (j >= 0) {
    E.f({ line: 6, v: v, msg: 'v gyerekei levelek: ' + leaves.join(', ') + '. ' + Az(x) + ' ' + x + ' már köztük van, ezért nem szúrjuk be újra (nincs ismétlődő kulcs).', ns: M(v, 'active', T.N[v].ch[j], 'found'), es: esPath(path), float: fx(v), marks: [{ node: v, label: 'v' }] });
    return 'dup';
  }
  E.f({ line: 6, v: v, msg: 'v gyerekei már levelek: ' + leaves.join(', ') + '. ' + Az(x) + ' ' + x + ' nincs köztük, tehát új levélként v alá kerül.', ns: M(v, 'active'), es: esPath(path), float: fx(v), marks: [{ node: v, label: 'v' }] });
  var pos = 0; while (pos < leaves.length && leaves[pos] < x) pos++;
  var nl2 = lLeaf(T, x);
  T.N[v].ch.splice(pos, 0, nl2);
  var k = T.N[v].ch.length;
  E.f({ line: 7, v: v, msg: chip(x, 'new') + ' ' + az(pos + 1) + ' ' + (pos + 1) + '. helyre kerül v gyerekei között (balról jobbra növekvő sorrend). v-nek most ' + k + ' gyereke van, útjelzői: ' + kStr(lGuides(T, v)) + '. ' +
    (k === 3 ? '3 gyerek megengedett: nincs túlcsordulás, csak az útjelzők frissültek.' : '4 gyerek nem megengedett: túlcsordulás!'),
    ns: M(v, k === 4 ? 'bad' : 'active', nl2, 'new'), es: esPath(path), marks: [{ node: v, label: 'v' }] });
  while (T.N[v].ch.length === 4) {
    st.split++;
    var ch = T.N[v].ch.slice(), gs = lGuides(T, v);
    E.f({ line: 8, v: v, msg: 'v-nek 4 gyereke van, ezért kettévágjuk: két csúcs lesz belőle, 2–2 gyerekkel. Az új (jobb oldali) csúcs legkisebb kulcsa, ' + chip(gs[1], 'pivot') + ' lesz a szülőben az új útjelző.', ns: M(v, 'bad'), ks: M(v, [null, 'pivot', null]), marks: [{ node: v, label: 'v' }] });
    var vp = lInner(T, ch.slice(2));
    T.N[v].ch = ch.slice(0, 2);
    var par = lPar(T, v);
    if (!par) {
      T.root = lInner(T, [v, vp]);
      E.f({ line: [9, 10], v: T.root, msg: 'Vágás: v megtartja az 1–2. gyereket (útjelzője ' + kStr(lGuides(T, v)) + '), az új v′ megkapja a 3–4.-et (útjelzője ' + kStr(lGuides(T, vp)) + '). v a gyökér volt, ezért <b>új gyökér</b> jön létre, gyerekei v és v′, útjelzője ' + chip(gs[1], 'new') + '. A fa magassága eggyel nőtt (h = ' + lHeight(T) + '); minden levél mélysége eggyel nőtt, így továbbra is egy szinten vannak.',
        ns: M(v, 'swap', vp, 'swap', T.root, 'new'), marks: [{ node: v, label: 'v' }, { node: vp, label: 'v′' }] });
      v = T.root;
      break;
    }
    var pi = T.N[par].ch.indexOf(v);
    T.N[par].ch.splice(pi + 1, 0, vp);
    var pk = T.N[par].ch.length;
    E.f({ line: [9, 11], v: par, msg: 'Vágás: v megtartja az 1–2. gyereket (útjelzője ' + kStr(lGuides(T, v)) + '), az új v′ megkapja a 3–4.-et (útjelzője ' + kStr(lGuides(T, vp)) + '). v′ a szülő gyerekei közé kerül, közvetlenül v után; a szülő útjelzői: ' + kStr(lGuides(T, par)) + ' (új: ' + chip(gs[1], 'new') + ' = v′ minimuma). A szülőnek most ' + pk + ' gyereke van.',
      ns: M(v, 'swap', vp, 'swap', par, pk === 4 ? 'bad' : 'active'), marks: [{ node: v, label: 'v' }, { node: vp, label: 'v′' }] });
    v = par;
    E.f({ line: 12, v: v, msg: 'v ← v szülője. ' + (pk === 4 ? 'Neki is 4 gyereke lett: a vágás felfelé terjed.' : 'Neki ' + pk + ' gyereke van, ez megengedett: a ciklus véget ér.'), ns: M(v, pk === 4 ? 'bad' : 'active'), marks: [{ node: v, label: 'v' }] });
  }
  E.f({ line: 13, v: null, msg: '<span class="ok">Kész:</span> ' + chip(x, 'new') + ' beszúrva. A levelek balról jobbra: ' + lLeaves(T).join(', ') + '; a magasság h = ' + lHeight(T) + '. Minden belső csúcsnak 2 vagy 3 gyereke van, minden levél egy szinten, az útjelzők a 2. és 3. részfa minimumai.', ns: M(nl2, 'new') });
  return 'ok';
}

/* -- törlés -- */
function lDel(T, x, E, st) {
  var fx = function (at, s) { return [{ id: 'fx', keys: [x], at: at, s: s, dx: 0, dy: -36 }]; };
  if (!T.root) { E.f({ line: 2, msg: 'A fa üres, nincs mit törölni.' }); return 'none'; }
  var R0 = T.N[T.root];
  if (R0.leaf) {
    st.cmp++;
    if (R0.key !== x) {
      E.f({ line: 2, msg: 'A gyökér egyetlen levél (' + R0.key + '), ez nem ' + x + ': a kulcs nincs a fában.', ns: M(T.root, 'bad'), float: fx(T.root, 'bad') });
      return 'none';
    }
    E.f({ line: 2, msg: 'A gyökér egyetlen levél, éppen ' + x + ': töröljük, és a fa üres lesz.', ns: M(T.root, 'found'), float: fx(T.root, 'bad') });
    delete T.N[T.root]; T.root = null;
    E.f({ line: 2, msg: '<span class="ok">Kész:</span> a fa üres.' });
    return 'ok';
  }
  var v = T.root, path = [];
  E.f({ line: 3, v: v, msg: 'A törlendő ' + x + ' levelet a gyökértől keressük, az útjelzők alapján.', ns: M(v, 'active'), float: fx(v, 'bad'), marks: [{ node: v, label: 'v' }] });
  while (!T.N[T.N[v].ch[0]].leaf) {
    var g = lGuides(T, v), r = lRoute(g, x), c = T.N[v].ch[r.i];
    st.cmp += r.c;
    E.f({ line: 3, v: v, msg: 'v útjelzői: ' + kStr(g) + '. ' + r.txt + '.', ns: M(v, 'cmp'), ks: M(v, r.ks), es: esPath(path.concat([c])), float: fx(v, 'bad'), marks: [{ node: v, label: 'v' }] });
    path.push(c); v = c;
  }
  var leaves = T.N[v].ch.map(function (c2) { return T.N[c2].key; });
  var j = leaves.indexOf(x);
  st.cmp += j >= 0 ? j + 1 : leaves.length;
  if (j < 0) {
    var dim = {}; T.N[v].ch.forEach(function (c3) { dim[c3] = 'dim'; });
    E.f({ line: 4, v: v, msg: '<span class="bad">v levelei: ' + leaves.join(', ') + ' – ' + x + ' nincs köztük, tehát nincs a fában.</span> Ha benne volna, csak itt lehetne; nincs teendő, a fa nem változik.', ns: ext(dim, M(v, 'bad')), es: esPath(path), float: fx(v, 'bad'), marks: [{ node: v, label: 'v' }] });
    return 'none';
  }
  var lid = T.N[v].ch[j];
  E.f({ line: 4, v: v, msg: 'Megtaláltuk: ' + az(x) + ' ' + chip(x, 'found') + ' levél v ' + (j + 1) + '. gyereke.', ns: M(v, 'active', lid, 'found'), es: esPath(path), marks: [{ node: v, label: 'v' }, { node: lid, label: 'x' }] });
  T.N[v].ch.splice(j, 1); delete T.N[lid];
  var k = T.N[v].ch.length;
  E.f({ line: 5, v: v, msg: 'Töröljük v gyerekei közül ezt a levelet: ' + x + '. v-nek ' + k + ' gyereke maradt. ' + (k >= 2 ? 'Ez legalább 2: nincs alulcsordulás.' : (v === T.root ? 'v a gyökér.' : 'Csak 1 gyerek maradt: alulcsordulás!')) + E.diff(),
    ns: M(v, k >= 2 ? 'active' : 'bad'), marks: [{ node: v, label: 'v' }] });
  while (v !== T.root && T.N[v].ch.length === 1) {
    var u = lPar(T, v), Un = T.N[u], p = Un.ch.indexOf(v);
    var L = p > 0 ? Un.ch[p - 1] : null, Rr = p < Un.ch.length - 1 ? Un.ch[p + 1] : null;
    var lc = L ? T.N[L].ch.length : 0, rc = Rr ? T.N[Rr].ch.length : 0;
    var mk = [{ node: v, label: 'v' }]; if (L) mk.push({ node: L, label: 'bal t.' }); if (Rr) mk.push({ node: Rr, label: 'jobb t.' });
    E.f({ line: [6, 7], v: v, msg: 'v nem a gyökér, és csak 1 gyereke van. Megnézzük a szomszédos testvéreit: ' + (L ? 'a bal testvérnek ' + lc + ' gyereke van' : 'bal testvér nincs') + ', ' + (Rr ? 'a jobb testvérnek ' + rc + ' gyereke van' : 'jobb testvér nincs') + '.',
      ns: M(v, 'bad', L, 'cmp', Rr, 'cmp'), marks: mk });
    if (lc === 3 || rc === 3) {
      var s = lc === 3 ? L : Rr, moved;
      if (s === L) { moved = T.N[L].ch.pop(); T.N[v].ch.unshift(moved); }
      else { moved = T.N[Rr].ch.shift(); T.N[v].ch.push(moved); }
      st.borrow++;
      E.f({ line: [8, 9], v: v, msg: 'A ' + (s === L ? 'bal' : 'jobb') + ' testvérnek 3 gyereke van: <b>kölcsönzés</b>. v átveszi tőle a hozzá legközelebbi (' + (s === L ? 'utolsó' : 'első') + ') gyerekét (' + lDesc(T, moved) + '). Most v-nek és a testvérnek is 2 gyereke van, a ciklus véget ér.' + E.diff(),
        ns: M(v, 'swap', s, 'swap', moved, 'new'), marks: [{ node: v, label: 'v' }] });
      break;
    }
    var s2 = L || Rr, only = T.N[v].ch[0];
    if (s2 === L) T.N[L].ch.push(only); else T.N[Rr].ch.unshift(only);
    Un.ch.splice(p, 1); delete T.N[v];
    st.merge++;
    E.f({ line: [10, 11], v: u, msg: 'Egyik szomszédos testvérnek sincs 3 gyereke, ezért <b>összevonás</b>: v egyetlen gyereke (' + lDesc(T, only) + ') átkerül a ' + (s2 === L ? 'bal' : 'jobb') + ' testvérhez, amelynek így 3 gyereke lesz, v-t pedig töröljük. A szülőnek ' + Un.ch.length + ' gyereke maradt.' + E.diff(),
      ns: M(s2, 'swap', only, 'new', u, Un.ch.length === 1 ? 'bad' : 'active'), marks: [{ node: u, label: 'szülő' }] });
    v = u;
    E.f({ line: 12, v: v, msg: 'v ← v szülője. ' + (Un.ch.length >= 2 ? 'Neki ' + Un.ch.length + ' gyereke van, ez rendben van: a ciklus véget ér.' : (v === T.root ? 'v a gyökér, és csak 1 gyereke maradt.' : 'Neki is csak 1 gyereke maradt: az alulcsordulás felfelé terjed.')),
      ns: M(v, Un.ch.length >= 2 ? 'active' : 'bad'), marks: [{ node: v, label: 'v' }] });
  }
  if (T.N[T.root] && !T.N[T.root].leaf && T.N[T.root].ch.length === 1) {
    var oldR = T.root, nr = T.N[oldR].ch[0];
    E.f({ line: 13, v: oldR, msg: 'A gyökérnek csak 1 gyereke maradt, ez belső csúcsnál nem megengedett.', ns: M(oldR, 'bad'), marks: [{ node: oldR, label: 'gyökér' }] });
    delete T.N[oldR]; T.root = nr;
    E.f({ line: 13, v: nr, msg: 'A gyökeret töröljük, egyetlen gyereke lesz az új gyökér. <b>A fa magassága eggyel csökkent</b> (h = ' + Math.max(0, lHeight(T)) + '); minden levél mélysége eggyel csökkent, így továbbra is egy szinten vannak.', ns: M(nr, 'active') });
  }
  E.f({ line: 14, v: null, msg: '<span class="ok">Kész:</span> ' + x + ' törölve. A levelek: ' + (lLeaves(T).join(', ') || '–') + '; a magasság h = ' + Math.max(0, lHeight(T)) + '. Az útjelzők mindenhol a 2. és 3. részfa minimumai.' });
  return 'ok';
}

function lBuild(keys) { var T = L23(), st = { cmp: 0, split: 0, borrow: 0, merge: 0 }; uniq(keys).forEach(function (x) { lIns(T, x, QUIET, st); }); lCheck(T); return T; }

// képkocka-kibocsátó a levélorientált léptetőkhöz
function lEmitter(R, T, x, st, pre, statKeys) {
  var E;
  var lastG = lSnap(T);
  E = mkEmit(R,
    function (o) { return (pre ? [pre()] : []).concat([ext(lPanel(T, o, lastG), pre ? { br: true } : {})]); },
    function (o) { var vv = { x: x }; if (o.v !== undefined) vv.v = lDesc(T, o.v); vv['magasság h'] = Math.max(0, lHeight(T)); vv['levelek n'] = lLeaves(T).length; return vv; },
    function () { var s = {}; statKeys.forEach(function (k) { s[k[1]] = st[k[0]]; }); return s; },
    function () { lastG = lSnap(T); });
  E.diff = function () { return lDiffTxt(T, lastG); };
  return E;
}
var L_INS_CODE = [
  'eljárás Beszúr(x)',
  '  ha a fa üres akkor x lesz az egyetlen levél (a gyökér); kész',
  '  ha a gyökér levél akkor új gyökér, gyerekei a két levél; kész',
  '  v ← gyökér',
  '  amíg v gyerekei belső csúcsok : v ← a megfelelő gyerek (útjelzők)',
  '  ha x már v egyik levele akkor kész     ▷ nincs ismétlődés',
  '  x új levél v gyerekei közé, a rendezett helyére',
  '  amíg v-nek 4 gyereke van :              ▷ túlcsordulás',
  '    vágás: v marad az 1–2. gyerekkel, új v′ kapja a 3–4.-et',
  '    ha v a gyökér akkor új gyökér, gyerekei v és v′   ▷ a magasság nő',
  '    különben v′ a szülő gyerekei közé kerül, közvetlenül v után',
  '    v ← v szülője',
  '  kész (az útjelzők a módosult csúcsokban frissültek)'
];

function BT(t) { return { N: {}, root: null, cnt: 0, t: t }; }

function bNode(T, keys, ch) { var id = 'b' + (++T.cnt); T.N[id] = { keys: keys, ch: ch }; return id; }

function bPar(T, id) { for (var k in T.N) if (T.N[k].ch.indexOf(id) >= 0) return k; return null; }

function bMinK(t) { return Math.ceil(t / 2) - 1; }

function bHeight(T) { if (!T.root) return -1; var h = 0, n = T.N[T.root]; while (n.ch.length) { h++; n = T.N[n.ch[0]]; } return h; }

function bKeys(T) { var out = []; if (T.root) (function w(id) { var n = T.N[id]; if (!n.ch.length) { out.push.apply(out, n.keys); return; } n.ch.forEach(function (c, i) { w(c); if (i < n.keys.length) out.push(n.keys[i]); }); })(T.root); return out; }

function bCheck(T) {
  if (!T.root) { if (Object.keys(T.N).length) throw new Error('Belső hiba (B-fa): árva csúcsok.'); return; }
  var t = T.t, minK = bMinK(t), depth = null, cnt = 0;
  (function w(id, d, lo, hi) {
    var n = T.N[id]; if (!n) throw new Error('Belső hiba (B-fa): hiányzó csúcs.');
    cnt++;
    if (n.keys.length > t - 1) throw new Error('Belső hiba (B-fa): túl sok kulcs.');
    if (id !== T.root && n.keys.length < minK) throw new Error('Belső hiba (B-fa): túl kevés kulcs.');
    if (!n.keys.length) throw new Error('Belső hiba (B-fa): üres csúcs.');
    for (var i = 0; i < n.keys.length; i++) {
      if (n.keys[i] <= lo || n.keys[i] >= hi) throw new Error('Belső hiba (B-fa): rossz kulcssorrend.');
      if (i && n.keys[i] <= n.keys[i - 1]) throw new Error('Belső hiba (B-fa): rendezetlen csúcs.');
    }
    if (!n.ch.length) { if (depth === null) depth = d; else if (depth !== d) throw new Error('Belső hiba (B-fa): a levelek nem egy szinten vannak.'); return; }
    if (n.ch.length !== n.keys.length + 1) throw new Error('Belső hiba (B-fa): gyerekszám ≠ kulcsszám + 1.');
    n.ch.forEach(function (c, j) { w(c, d + 1, j ? n.keys[j - 1] : lo, j < n.keys.length ? n.keys[j] : hi); });
  })(T.root, 0, -Infinity, Infinity);
  if (cnt !== Object.keys(T.N).length) throw new Error('Belső hiba (B-fa): árva csúcsok.');
}

function ksAt(len, idx, s) { var a = []; for (var i = 0; i < len; i++) a.push(i === idx ? s : null); return a; }

function bRouteTxt(K, i, x) {
  if (i === 0) return 'x = ' + x + ' < ' + K[0] + ', ezért az 1. (bal szélső) gyerekbe lépünk';
  if (i === K.length) return 'x = ' + x + ' > ' + K[K.length - 1] + ', ezért az utolsó (' + (i + 1) + '.) gyerekbe lépünk';
  return K[i - 1] + ' < x = ' + x + ' < ' + K[i] + ', ezért ' + az(i + 1) + ' ' + (i + 1) + '. gyerekbe lépünk';
}

function bIns(T, x, E, st) {
  var t = T.t, maxK = t - 1;
  var fx = function (at) { return [{ id: 'fx', keys: [x], at: at, dx: 0, dy: -36 }]; };
  if (!T.root) {
    T.root = bNode(T, [x], []);
    E.f({ line: 3, v: T.root, msg: 'A fa üres: létrehozzuk a gyökeret (ez egyben levél) ' + az(x) + ' ' + chip(x, 'new') + ' kulccsal.', ns: M(T.root, 'new') });
    return 'ok';
  }
  var v = T.root, path = [];
  E.f({ line: 2, v: v, msg: Az(x) + ' ' + chip(x, 'new') + ' helyét keressük a gyökértől lefelé.', ns: M(v, 'active'), float: fx(v), marks: [{ node: v, label: 'v' }] });
  var K, i;
  while (true) {
    K = T.N[v].keys; i = 0;
    while (i < K.length && K[i] < x) i++;
    st.cmp += Math.min(i + 1, K.length);
    if (i < K.length && K[i] === x) {
      E.f({ line: 2, v: v, msg: Az(x) + ' ' + x + ' már a fában van, nem szúrjuk be újra.', ns: M(v, 'found'), ks: M(v, ksAt(K.length, i, 'found')), es: esPath(path), marks: [{ node: v, label: 'v' }] });
      return 'dup';
    }
    if (!T.N[v].ch.length) break;
    var c = T.N[v].ch[i];
    var cmpKs = K.map(function (k2, j) { return (j === i || j === i - 1) ? 'cmp' : null; });
    E.f({ line: 2, v: v, msg: 'v kulcsai: ' + kStr(K) + '. ' + bRouteTxt(K, i, x) + '.', ns: M(v, 'cmp'), ks: M(v, cmpKs), es: esPath(path.concat([c])), float: fx(v), marks: [{ node: v, label: 'v' }] });
    path.push(c); v = c;
  }
  T.N[v].keys.splice(i, 0, x);
  var n = T.N[v].keys.length;
  E.f({ line: 3, v: v, msg: 'v levél (kulcsai ' + kStr(K.slice(0, i).concat(K.slice(i + 1))) + '). ' + Az(x) + ' ' + chip(x, 'new') + ' a rendezett helyére kerül: ' + kStr(T.N[v].keys) + '. ' +
    (n <= maxK ? 'Legfeljebb ' + maxK + ' kulcs megengedett: nincs túlcsordulás, kész.' : n + ' kulcs nem fér el egy csúcsban (legfeljebb ' + maxK + '): túlcsordulás!'),
    ns: M(v, n <= maxK ? 'active' : 'bad'), ks: M(v, ksAt(n, i, 'new')), es: esPath(path), marks: [{ node: v, label: 'v' }] });
  while (T.N[v].keys.length > maxK) {
    var m = Math.floor((t - 1) / 2), K3 = T.N[v].keys.slice(), up = K3[m], C3 = T.N[v].ch.slice();
    E.f({ line: 4, v: v, msg: 'v-ben ' + K3.length + ' kulcs van (túlcsordulás). A középső kulcs, ' + chip(up, 'pivot') + ' felmegy a szülőbe, v pedig kettéválik: ' + kStr(K3.slice(0, m)) + ' és ' + kStr(K3.slice(m + 1)) + '.', ns: M(v, 'bad'), ks: M(v, ksAt(K3.length, m, 'pivot')), marks: [{ node: v, label: 'v' }] });
    var rid = bNode(T, K3.slice(m + 1), C3.length ? C3.slice(m + 1) : []);
    T.N[v].keys = K3.slice(0, m); T.N[v].ch = C3.length ? C3.slice(0, m + 1) : [];
    st.split++;
    var par = bPar(T, v);
    if (!par) {
      T.root = bNode(T, [up], [v, rid]);
      E.f({ line: [5, 6], v: T.root, msg: 'v a gyökér volt: <b>új gyökér</b> jön létre ' + az(up) + ' ' + chip(up, 'new') + ' kulccsal, gyerekei a két fél, ' + kStr(T.N[v].keys) + ' és ' + kStr(T.N[rid].keys) + '. A fa magassága eggyel nőtt (h = ' + bHeight(T) + '), a levelek továbbra is egy szinten vannak.',
        ns: M(v, 'swap', rid, 'swap', T.root, 'new'), ks: M(T.root, ['new']) });
      v = T.root;
      break;
    }
    var pi = T.N[par].ch.indexOf(v);
    T.N[par].keys.splice(pi, 0, up); T.N[par].ch.splice(pi + 1, 0, rid);
    var pk = T.N[par].keys.length;
    E.f({ line: 5, v: par, msg: 'Vágás: a bal fél ' + kStr(T.N[v].keys) + ', a jobb fél ' + kStr(T.N[rid].keys) + '; ' + az(up) + ' ' + chip(up, 'new') + ' a szülőbe kerül, éppen a két fél közé: a szülő kulcsai ' + kStr(T.N[par].keys) + '.',
      ns: M(v, 'swap', rid, 'swap', par, pk > maxK ? 'bad' : 'active'), ks: M(par, ksAt(pk, pi, 'new')), marks: [{ node: par, label: 'szülő' }] });
    v = par;
    E.f({ line: 7, v: v, msg: 'v ← v szülője. ' + (pk > maxK ? 'Benne most ' + pk + ' kulcs van: a túlcsordulás felfelé terjed.' : 'Benne ' + pk + ' kulcs van, ez megengedett: kész.'), ns: M(v, pk > maxK ? 'bad' : 'active'), marks: [{ node: v, label: 'v' }] });
  }
  return 'ok';
}

function bDel(T, x, E, st) {
  var t = T.t, minK = bMinK(t);
  var fx = function (at) { return [{ id: 'fx', keys: [x], at: at, s: 'bad', dx: 0, dy: -36 }]; };
  if (!T.root) { E.f({ line: 9, msg: 'A fa üres, nincs mit törölni.' }); return 'none'; }
  var v = T.root, path = [], K, i;
  E.f({ line: 9, v: v, msg: 'A törlendő ' + x + ' kulcsot keressük a gyökértől.', ns: M(v, 'active'), float: fx(v), marks: [{ node: v, label: 'v' }] });
  while (true) {
    K = T.N[v].keys; i = 0;
    while (i < K.length && K[i] < x) i++;
    st.cmp += Math.min(i + 1, K.length);
    if (i < K.length && K[i] === x) break;
    if (!T.N[v].ch.length) {
      E.f({ line: 9, v: v, msg: '<span class="bad">v levél, kulcsai ' + kStr(K) + ' – ' + x + ' nincs köztük, tehát nincs a fában.</span> Nincs teendő.', ns: M(v, 'bad'), es: esPath(path), float: fx(v), marks: [{ node: v, label: 'v' }] });
      return 'none';
    }
    var c = T.N[v].ch[i];
    var cmpKs = K.map(function (k2, j) { return (j === i || j === i - 1) ? 'cmp' : null; });
    E.f({ line: 9, v: v, msg: 'v kulcsai: ' + kStr(K) + '. ' + bRouteTxt(K, i, x) + '.', ns: M(v, 'cmp'), ks: M(v, cmpKs), es: esPath(path.concat([c])), float: fx(v), marks: [{ node: v, label: 'v' }] });
    path.push(c); v = c;
  }
  E.f({ line: 9, v: v, msg: 'Megtaláltuk: ' + az(x) + ' ' + chip(x, 'found') + ' a ' + kStr(K) + ' csúcsban van, amely ' + (T.N[v].ch.length ? '<b>belső csúcs</b>.' : '<b>levél</b>.'), ns: M(v, 'active'), ks: M(v, ksAt(K.length, i, 'found')), es: esPath(path), marks: [{ node: v, label: 'v' }] });
  if (T.N[v].ch.length) {
    var w = T.N[v].ch[i + 1], sp = [w];
    while (T.N[w].ch.length) { w = T.N[w].ch[0]; sp.push(w); }
    var succ = T.N[w].keys[0];
    E.f({ line: 10, v: w, msg: 'Belső kulcsot nem törölhetünk közvetlenül. A rákövetkezője a jobb oldali részfa minimuma: onnan mindig az első gyerekbe lépve levélhez érünk, ennek első kulcsa ' + chip(succ, 'pivot') + '.', ns: M(v, 'active', w, 'cmp'), ks: M(v, ksAt(K.length, i, 'found'), w, ksAt(T.N[w].keys.length, 0, 'pivot')), es: esPath(path.concat(sp)), marks: [{ node: v, label: 'x helye' }, { node: w, label: 'levél' }] });
    T.N[v].keys[i] = succ;
    E.f({ line: 10, v: w, msg: Az(x) + ' ' + x + ' helyére a rákövetkezője, ' + chip(succ, 'new') + ' kerül (a keresőfa-tulajdonság így megmarad). Most a rákövetkezőt kell törölni a levélből.', ns: M(v, 'swap', w, 'active'), ks: M(v, ksAt(K.length, i, 'new'), w, ksAt(T.N[w].keys.length, 0, 'bad')), marks: [{ node: w, label: 'v' }] });
    v = w; i = 0;
  }
  var removed = T.N[v].keys.splice(i, 1)[0];
  var n = T.N[v].keys.length;
  E.f({ line: 11, v: v, msg: Az(removed) + ' ' + removed + ' kulcsot töröljük a levélből: ' + kStr(T.N[v].keys) + '. ' + (v === T.root ? 'v a gyökér (a gyökérben kevesebb kulcs is lehet).' : (n >= minK ? 'Legalább ' + minK + ' kulcs maradt: nincs alulcsordulás, kész.' : 'Kevesebb mint ' + minK + ' kulcs maradt: alulcsordulás!')),
    ns: M(v, (v === T.root || n >= minK) ? 'active' : 'bad'), marks: [{ node: v, label: 'v' }] });
  while (v !== T.root && T.N[v].keys.length < minK) {
    var u = bPar(T, v), Un = T.N[u], p = Un.ch.indexOf(v);
    var L = p > 0 ? Un.ch[p - 1] : null, Rr = p < Un.ch.length - 1 ? Un.ch[p + 1] : null;
    var lk = L ? T.N[L].keys.length : 0, rk = Rr ? T.N[Rr].keys.length : 0;
    var mk = [{ node: v, label: 'v' }]; if (L) mk.push({ node: L, label: 'bal t.' }); if (Rr) mk.push({ node: Rr, label: 'jobb t.' });
    E.f({ line: [12, 13], v: v, msg: 'v-ben ' + T.N[v].keys.length + ' kulcs van, kevesebb a megengedettnél (' + minK + '). Szomszédos testvérek: ' + (L ? 'bal ' + kStr(T.N[L].keys) : 'bal nincs') + ', ' + (Rr ? 'jobb ' + kStr(T.N[Rr].keys) : 'jobb nincs') + '. Van-e fölös kulcsa valamelyiknek (több mint ' + minK + ')?',
      ns: M(v, 'bad', L, 'cmp', Rr, 'cmp'), marks: mk });
    if (lk > minK || rk > minK) {
      var fromL = lk > minK, sep, upk, moved = null;
      if (fromL) {
        sep = Un.keys[p - 1]; upk = T.N[L].keys.pop();
        T.N[v].keys.unshift(sep); Un.keys[p - 1] = upk;
        if (T.N[L].ch.length) { moved = T.N[L].ch.pop(); T.N[v].ch.unshift(moved); }
      } else {
        sep = Un.keys[p]; upk = T.N[Rr].keys.shift();
        T.N[v].keys.push(sep); Un.keys[p] = upk;
        if (T.N[Rr].ch.length) { moved = T.N[Rr].ch.shift(); T.N[v].ch.push(moved); }
      }
      st.borrow++;
      var sb = fromL ? L : Rr;
      E.f({ line: 14, v: v, msg: '<b>Kölcsönzés</b> a ' + (fromL ? 'bal' : 'jobb') + ' testvértől: a szülőbeli elválasztó kulcs, ' + chip(sep, 'new') + ' lejön v-be, a testvér ' + (fromL ? 'legnagyobb' : 'legkisebb') + ' kulcsa, ' + chip(upk, 'new') + ' felmegy a helyére.' + (moved ? ' A testvér ' + (fromL ? 'utolsó' : 'első') + ' gyereke (részfája) v-hez kerül.' : '') + ' Ezzel kész.',
        ns: ext(M(v, 'swap', sb, 'swap'), M(moved, 'new')), ks: M(v, ksAt(T.N[v].keys.length, fromL ? 0 : T.N[v].keys.length - 1, 'new'), u, ksAt(Un.keys.length, fromL ? p - 1 : p, 'new')), marks: [{ node: v, label: 'v' }] });
      v = null;
      break;
    }
    var sepI, keep, gone;
    if (L) { sepI = p - 1; keep = L; gone = v; } else { sepI = p; keep = v; gone = Rr; }
    var sepK = Un.keys[sepI];
    T.N[keep].keys = T.N[keep].keys.concat([sepK], T.N[gone].keys);
    T.N[keep].ch = T.N[keep].ch.concat(T.N[gone].ch);
    Un.keys.splice(sepI, 1); Un.ch.splice(sepI + 1, 1);
    delete T.N[gone];
    st.merge++;
    var mpos = T.N[keep].keys.indexOf(sepK);
    E.f({ line: 15, v: u, msg: 'Egyik testvérnek sincs fölös kulcsa: <b>összevonás</b> a ' + (L ? 'bal' : 'jobb') + ' testvérrel. A két csúcs és a köztük álló elválasztó kulcs (' + chip(sepK, 'new') + ') egy csúcs lesz: ' + kStr(T.N[keep].keys) + '. A szülőből eltűnik egy kulcs és egy gyerek: ' + kStr(Un.keys) + '.',
      ns: M(keep, 'swap', u, (u === T.root || Un.keys.length >= minK) ? 'active' : 'bad'), ks: M(keep, ksAt(T.N[keep].keys.length, mpos, 'new')), marks: [{ node: u, label: 'szülő' }] });
    v = u;
    E.f({ line: 15, v: v, msg: 'v ← v szülője. ' + (v === T.root ? (Un.keys.length ? 'v a gyökér, benne ' + Un.keys.length + ' kulcs maradt: ez megengedett.' : 'v a gyökér, és kiürült.') : (Un.keys.length >= minK ? 'Benne ' + Un.keys.length + ' kulcs van, ez elég: kész.' : 'Benne is túl kevés kulcs maradt: az alulcsordulás felfelé terjed.')),
      ns: M(v, (v === T.root ? Un.keys.length > 0 : Un.keys.length >= minK) ? 'active' : 'bad'), marks: [{ node: v, label: 'v' }] });
  }
  if (T.root && !T.N[T.root].keys.length) {
    var old = T.root;
    if (T.N[old].ch.length) {
      var nr = T.N[old].ch[0];
      delete T.N[old]; T.root = nr;
      E.f({ line: 16, v: nr, msg: 'A gyökér kiürült, egyetlen gyereke lesz az új gyökér. <b>A fa magassága eggyel csökkent</b> (h = ' + bHeight(T) + '); minden levél mélysége eggyel csökkent, így továbbra is egy szinten vannak.', ns: M(nr, 'active') });
    } else {
      delete T.N[old]; T.root = null;
      E.f({ line: 16, msg: 'Az egyetlen csúcs (a gyökér) kiürült: a fa üres.' });
    }
  }
  return 'ok';
}

function bBuild(t, keys) { var T = BT(t), st = { cmp: 0, split: 0 }; uniq(keys).forEach(function (x) { bIns(T, x, QUIET, st); }); bCheck(T); return T; }

function RB() { return { N: {}, root: null, cnt: 0 }; }

function rbNew(T, key, c) { var id = 'v' + (++T.cnt); T.N[id] = { key: key, c: c, l: null, r: null, p: null }; return id; }

function rbCol(T, id) { return id && T.N[id] ? T.N[id].c : 'black'; }

function cName(c) { return c === 'red' ? 'piros' : 'fekete'; }

// forgatás x-nél: dir = 'l' balra (x jobb gyereke jön fel), 'r' jobbra
function rbRot(T, x, dir) {
  var X = T.N[x], o = dir === 'l' ? 'r' : 'l', y = X[o], Y = T.N[y];
  X[o] = Y[dir]; if (Y[dir]) T.N[Y[dir]].p = x;
  Y.p = X.p;
  if (!X.p) T.root = y; else if (T.N[X.p].l === x) T.N[X.p].l = y; else T.N[X.p].r = y;
  Y[dir] = x; X.p = y;
  return y;
}

function rbHeight(T) { return (function h(id) { return id ? 1 + Math.max(h(T.N[id].l), h(T.N[id].r)) : -1; })(T.root); }

function rbKeys(T) { var out = []; (function w(id) { if (!id) return; w(T.N[id].l); out.push(T.N[id].key); w(T.N[id].r); })(T.root); return out; }

function rbCheck(T) {
  if (!T.root) { if (Object.keys(T.N).length) throw new Error('Belső hiba (PF-fa): árva csúcsok.'); return; }
  if (T.N[T.root].p) throw new Error('Belső hiba (PF-fa): a gyökérnek van szülője.');
  if (T.N[T.root].c !== 'black') throw new Error('Belső hiba (PF-fa): piros gyökér.');
  var cnt = 0;
  (function w(id, lo, hi) {
    var n = T.N[id]; cnt++;
    if (!(n.key > lo && n.key < hi)) throw new Error('Belső hiba (PF-fa): nem keresőfa.');
    [n.l, n.r].forEach(function (c) { if (c && T.N[c].p !== id) throw new Error('Belső hiba (PF-fa): rossz szülőmutató.'); });
    if (n.c === 'red' && (rbCol(T, n.l) === 'red' || rbCol(T, n.r) === 'red')) throw new Error('Belső hiba (PF-fa): két piros egymás után.');
    var a = n.l ? w(n.l, lo, n.key) : 1, b = n.r ? w(n.r, n.key, hi) : 1;
    if (a !== b) throw new Error('Belső hiba (PF-fa): eltérő fekete magasság.');
    return a + (n.c === 'black' ? 1 : 0);
  })(T.root, -Infinity, Infinity);
  if (cnt !== Object.keys(T.N).length) throw new Error('Belső hiba (PF-fa): árva csúcsok.');
}

/* -- beszúrás (CLRS-féle javítással) -- */
function rbIns(T, x, E, st, opt) {
  opt = opt || {};
  var fid = 'v' + (T.cnt + 1);
  var fl = function (at) { return [{ id: fid, label: x, c: 'red', at: at }]; };
  var cur = T.root, par = null, side = null;
  if (!cur) E.f({ line: 2, msg: 'A fa üres: az új ' + chip(x, 'red') + ' csúcs lesz a gyökér.', float: [{ id: fid, label: x, c: 'red', x: 0, y: 0 }] });
  else E.f({ line: 2, msg: 'Beszúrjuk ' + az(x) + ' ' + chip(x, 'red') + ' kulcsot. Először úgy, mint egy közönséges bináris keresőfába: a gyökértől lefelé keressük a helyét.', ns: M(cur, 'active'), float: fl(cur) });
  while (cur) {
    var K = T.N[cur].key;
    st.cmp++;
    if (x === K) { E.f({ line: 2, msg: Az(x) + ' ' + x + ' már benne van a fában, nem szúrjuk be újra.', ns: M(cur, 'found') }); return 'dup'; }
    var go = x < K ? 'l' : 'r', nxt = T.N[cur][go];
    E.f({ line: 2, msg: 'x = ' + x + (go === 'l' ? ' < ' : ' > ') + K + ', ezért ' + (go === 'l' ? 'balra' : 'jobbra') + ' lépünk' + (nxt ? '.' : ': ott NIL áll, ide kerül az új csúcs.'), ns: M(cur, 'cmp'), es: M(nxt, 'active'), float: fl(cur) });
    par = cur; side = go; cur = nxt;
  }
  var z = rbNew(T, x, 'red'); T.N[z].p = par;
  if (!par) T.root = z; else T.N[par][side] = z;
  E.f({ line: [2, 3], msg: 'Az új z = ' + x + ' csúcs levélként a helyére kerül (két NIL gyerekkel), és <b>pirosra</b> színezzük. Piros csúcs nem változtatja meg egyetlen út fekete csúcsainak számát sem: a 4. tulajdonság rendben marad (lásd a bh értékeket). Csak a 3. (piros csúcs gyereke fekete) vagy az 1. (a gyökér fekete) sérülhet.', ns: M(z, 'new'), marks: [{ node: z, label: 'z' }] });
  while (true) {
    var p = T.N[z].p;
    if (!p) { E.f({ line: 4, msg: 'z a gyökér: a ciklus véget ér.', marks: [{ node: z, label: 'z' }] }); break; }
    if (T.N[p].c === 'black') { E.f({ line: 4, msg: 'z szülője (' + T.N[p].key + ') fekete: nincs két egymást követő piros csúcs, a ciklus véget ér.', ns: M(z, 'ok', p, 'ok'), marks: [{ node: z, label: 'z' }, { node: p, label: 'p' }] }); break; }
    var g = T.N[p].p, pSide = T.N[g].l === p ? 'l' : 'r', ySide = pSide === 'l' ? 'r' : 'l', y = T.N[g][ySide];
    var mk = [{ node: z, label: 'z' }, { node: p, label: 'p' }, { node: g, label: 'g' }, { node: y, label: 'y' }];
    var yDesc = y ? 'y = ' + T.N[y].key + ' (' + cName(T.N[y].c) + ')' : 'y = NIL (fekete)';
    E.f({ line: [4, 5], msg: '<span class="bad">z és a szülője, p = ' + T.N[p].key + ' is piros</span>: a 3. tulajdonság sérül. p nem a gyökér (az fekete), tehát van nagyszülő: g = ' + T.N[g].key + ' (fekete). A nagybácsi, g másik gyereke: ' + yDesc + '.', ns: M(z, 'bad', p, 'bad', g, 'cmp', y, 'cmp'), marks: mk });
    if (rbCol(T, y) === 'red') {
      E.f({ line: 6, msg: '<b>1. eset: a nagybácsi piros.</b> Átszínezéssel javítunk, forgatás nem kell.', ns: M(z, 'bad', p, 'bad', g, 'cmp', y, 'cmp'), marks: mk });
      T.N[p].c = 'black'; T.N[y].c = 'black'; T.N[g].c = 'red'; st.recolor += 3;
      E.f({ line: 7, msg: 'p és y feketére, g pirosra vált („a fekete lecsúszik g-ből a két gyerekébe”). A g alatti utakon a fekete csúcsok száma nem változott, így a 4. tulajdonság megmarad, z és p között pedig megszűnt az ütközés.', ns: M(p, 'swap', y, 'swap', g, 'swap'), marks: mk });
      z = g;
      E.f({ line: 8, msg: 'z ← g (' + T.N[g].key + '): a hiba két szinttel feljebb léphetett – g most piros, és a szülője is piros lehet. A ciklus feltételét újra megvizsgáljuk.', ns: M(z, 'active'), marks: [{ node: z, label: 'z' }] });
      continue;
    }
    var zSide = T.N[p].l === z ? 'l' : 'r';
    if (zSide !== pSide) {
      E.f({ line: [9, 10], msg: '<b>2. eset: a nagybácsi fekete, „háromszög”.</b> z ' + (zSide === 'l' ? 'bal' : 'jobb') + ' gyerek, p viszont ' + (pSide === 'l' ? 'bal' : 'jobb') + ' gyerek: a g–p–z út megtörik. Egy forgatással „egyenessé” alakítjuk.', ns: M(z, 'bad', p, 'bad', g, 'cmp'), marks: mk });
      rbRot(T, p, pSide); st.rot++;
      var tmp = z; z = p; p = tmp;
      E.f({ line: 11, msg: (pSide === 'l' ? 'Balra' : 'Jobbra') + ' forgatás p-nél: a régi z kerül p helyére, p pedig a gyereke lesz (a keresőfa-tulajdonság megmarad). z ← a régi p (' + T.N[z].key + '). Most z és a szülője ugyanarra az oldalra esik: „egyenes”, jöhet a 3. eset.', ns: M(z, 'bad', p, 'bad', g, 'cmp'), marks: [{ node: z, label: 'z' }, { node: p, label: 'p' }, { node: g, label: 'g' }] });
    } else {
      E.f({ line: [9, 10], msg: 'A nagybácsi fekete, és z ugyanarra az oldalra esik, mint p (' + (zSide === 'l' ? 'mindkettő bal gyerek' : 'mindkettő jobb gyerek') + '): ez az „egyenes” eset, a 2. eset (11. sor) kimarad.', ns: M(z, 'bad', p, 'bad', g, 'cmp'), marks: mk });
    }
    T.N[p].c = 'black'; T.N[g].c = 'red'; st.recolor += 2;
    E.f({ line: 12, msg: '<b>3. eset: „egyenes”.</b> z szülője (' + T.N[p].key + ') feketére, g (' + T.N[g].key + ') pirosra vált. Ettől g-nél átmenetileg megbomlik a fekete magasság (≠) – a következő forgatás állítja helyre.', ns: M(p, 'swap', g, 'swap'), marks: [{ node: z, label: 'z' }, { node: p, label: 'p' }, { node: g, label: 'g' }] });
    rbRot(T, g, pSide === 'l' ? 'r' : 'l'); st.rot++;
    E.f({ line: 13, msg: (pSide === 'l' ? 'Jobbra' : 'Balra') + ' forgatás g-nél: a fekete p kerül g helyére, gyerekei a piros z és a piros g. Minden fekete magasság helyreállt, és nincs két egymást követő piros. Mivel z szülője most fekete, a ciklus véget ér.', ns: M(p, 'ok', z, 'ok', g, 'ok'), marks: [{ node: z, label: 'z' }, { node: p, label: 'p' }, { node: g, label: 'g' }] });
    break;
  }
  if (T.N[T.root].c === 'red') {
    T.N[T.root].c = 'black'; st.recolor++;
    E.f({ line: 14, msg: 'A gyökér piros, ezért <b>feketére színezzük</b> (1. tulajdonság). Ez minden úton eggyel növeli a fekete csúcsok számát, így a 4. tulajdonság marad; a fa fekete magassága eggyel nőtt.', ns: M(T.root, 'swap') });
  } else {
    E.f({ line: 14, msg: 'A gyökér fekete, a 14. sor nem változtat semmit.' });
  }
  return 'ok';
}

/* -- törlés (CLRS-féle javítás „duplán fekete” x-szel) -- */
function rbDel(T, x, E, st, opt) {
  opt = opt || {};
  var nilId = function (par, sd) { return opt.nil && par ? 'nil' + par + (sd === 'l' ? 'L' : 'R') : null; };
  var cur = T.root;
  if (!cur) { E.f({ line: 2, msg: 'A fa üres, nincs mit törölni.' }); return 'none'; }
  E.f({ line: 2, msg: 'A törlendő ' + x + ' kulcsot keressük, mint egy bináris keresőfában.', ns: M(cur, 'active') });
  while (cur && T.N[cur].key !== x) {
    st.cmp++;
    var K = T.N[cur].key, go = x < K ? 'l' : 'r', nxt = T.N[cur][go];
    E.f({ line: 2, msg: 'x = ' + x + (go === 'l' ? ' < ' : ' > ') + K + ', ezért ' + (go === 'l' ? 'balra' : 'jobbra') + ' lépünk' + (nxt ? '.' : ': ott NIL áll – <span class="bad">' + x + ' nincs a fában</span>, nincs teendő.'), ns: M(cur, nxt ? 'cmp' : 'bad'), es: M(nxt, 'active') });
    cur = nxt;
  }
  if (!cur) return 'none';
  st.cmp++;
  var z = cur;
  E.f({ line: 2, msg: 'Megtaláltuk: z = ' + x + ' (' + cName(T.N[z].c) + ').', ns: M(z, 'found'), marks: [{ node: z, label: 'z' }] });
  var y = z;
  if (T.N[z].l && T.N[z].r) {
    y = T.N[z].r; var sp = [y];
    while (T.N[y].l) { y = T.N[y].l; sp.push(y); }
    E.f({ line: 3, msg: 'z-nek két gyereke van. Helyette a rákövetkezőjét töröljük: y = a jobb részfa minimuma (egyet jobbra, aztán balra, amíg lehet) = ' + T.N[y].key + '. y-nak nincs bal gyereke.', ns: M(z, 'found', y, 'cmp'), es: esPath(sp), marks: [{ node: z, label: 'z' }, { node: y, label: 'y' }] });
    var old = T.N[z].key; T.N[z].key = T.N[y].key;
    E.f({ line: 3, msg: 'z kulcsa ← y kulcsa: ' + old + ' helyére ' + T.N[z].key + ' kerül (z színe nem változik). Most az y csúcsot kell kivágni – ennek legfeljebb egy gyereke van.', ns: M(z, 'swap', y, 'cmp'), marks: [{ node: z, label: 'z' }, { node: y, label: 'y' }] });
  } else {
    E.f({ line: 4, msg: 'z-nek legfeljebb egy gyereke van, ezért közvetlenül z-t vágjuk ki: y = z.', ns: M(z, 'cmp'), marks: [{ node: y, label: 'y' }] });
  }
  var Y = T.N[y], xid = Y.l || Y.r, xp = Y.p, xside = xp ? (T.N[xp].l === y ? 'l' : 'r') : null, yc = Y.c, yk = Y.key;
  if (xid) T.N[xid].p = xp;
  if (!xp) T.root = xid; else T.N[xp][xside] = xid;
  delete T.N[y];
  var xm = function () { return { node: xid || nilId(xp, xside), label: 'x' }; };
  var mks = function (extra) { return [xm()].concat(extra || []); };
  E.f({ line: 5, msg: 'y (' + yk + ', ' + cName(yc) + ') kivágása: a helyére ' + (xid ? 'egyetlen gyereke, x = ' + T.N[xid].key + ' lép.' : 'NIL lép: x = NIL' + (xp ? ' (a szülője ' + T.N[xp].key + ').' : ', a fa üres lett.')), ns: M(xid, 'active'), marks: mks() });
  if (yc === 'red') {
    E.f({ line: 6, msg: '<span class="ok">y piros volt:</span> egyetlen út fekete csúcsainak száma sem változott, és két piros sem kerülhetett egymás alá. Kész, javítás nem kell.', marks: mks() });
    return 'ok';
  }
  var xRed = xid && T.N[xid].c === 'red';
  E.f({ line: 6, msg: 'y fekete volt: az x-en átmenő utakon eggyel kevesebb lett a fekete csúcs, a 4. tulajdonság sérül (a ≠ jelölésű fekete magasságok). Gondolatban x kap egy <b>extra feketét</b>: x „duplán fekete”.' + (xRed ? ' x azonban piros („piros-fekete”), így a ciklus nem fut le: elég feketére színezni.' : (xid === T.root ? ' x a gyökér, így a ciklus nem fut le.' : '')), ns: M(xid, xRed ? 'cmp' : 'bad'), marks: mks() });
  while (xid !== T.root && rbCol(T, xid) === 'black') {
    var side = xid ? (T.N[xp].l === xid ? 'l' : 'r') : xside, os = side === 'l' ? 'r' : 'l';
    xside = side;
    var w = T.N[xp][os];
    var pw = function () { return [{ node: xp, label: 'p' }, { node: w, label: 'w' }]; };
    E.f({ line: [7, 8], msg: 'x (' + (xid ? T.N[xid].key : 'NIL') + ') duplán fekete, és nem a gyökér. p = x szülője (' + T.N[xp].key + '), w = x testvére (' + T.N[w].key + ', ' + cName(T.N[w].c) + ').', ns: M(xid, 'bad', w, 'cmp'), marks: mks(pw()) });
    if (T.N[w].c === 'red') {
      E.f({ line: 9, msg: '<b>1. eset: w piros.</b> Ekkor p és w gyerekei feketék. Forgatással x-nek fekete testvért szerzünk.', ns: M(xid, 'bad', w, 'cmp', xp, 'cmp'), marks: mks(pw()) });
      T.N[w].c = 'black'; T.N[xp].c = 'red'; st.recolor += 2;
      rbRot(T, xp, side); st.rot++;
      var oldW = w; w = T.N[xp][os];
      E.f({ line: 10, msg: 'w feketére, p pirosra vált, majd ' + (side === 'l' ? 'balra' : 'jobbra') + ' forgatás p-nél (x felé). x szülője továbbra is p, de az új testvére w = ' + T.N[w].key + ' (a régi w gyereke volt, tehát fekete). Így a 2–4. eset valamelyike következik.', ns: M(xid, 'bad', oldW, 'swap', xp, 'swap', w, 'cmp'), marks: mks(pw()) });
    }
    var W = T.N[w], near = W[side], far = W[os];
    if (rbCol(T, near) === 'black' && rbCol(T, far) === 'black') {
      E.f({ line: 11, msg: '<b>2. eset: w fekete, és mindkét gyereke fekete</b>' + (near || far ? '' : ' (NIL)') + '.', ns: M(xid, 'bad', w, 'cmp'), marks: mks(pw()) });
      W.c = 'red'; st.recolor++;
      var oldX = xid;
      xid = xp; xp = T.N[xid].p;
      var xr = T.N[xid].c === 'red';
      E.f({ line: 12, msg: 'w pirosra vált: így w oldalán is eggyel kevesebb a fekete, mint korábban – a hiány most p egész részfáját érinti, „feljebb lép”. x ← p (' + T.N[xid].key + ', ' + cName(T.N[xid].c) + '). ' +
        (xr ? 'Az új x piros: a ciklus megáll, és a 18. sorban feketére színezzük – ez pótolja a hiányzó feketét.' : (xid === T.root ? 'Az új x a gyökér: a ciklus megáll (a gyökérnél az extra fekete egyszerűen elhagyható, minden út eggyel rövidebb lett).' : 'Az új x fekete és nem a gyökér: most ő duplán fekete, folytatjuk.')),
        ns: ext(M(oldX, null), M(w, 'swap', xid, xr ? 'cmp' : 'bad')), marks: mks() });
      continue;
    }
    if (rbCol(T, far) === 'black') {
      E.f({ line: [13, 14], msg: '<b>3. eset: w fekete, a távoli gyereke fekete, a közeli gyereke (' + T.N[near].key + ') piros.</b> Egy forgatással a 4. esetre vezetjük vissza.', ns: M(xid, 'bad', w, 'cmp', near, 'cmp'), marks: mks(pw()) });
      T.N[near].c = 'black'; W.c = 'red'; st.recolor += 2;
      rbRot(T, w, os); st.rot++;
      var oldW2 = w; w = T.N[xp][os];
      E.f({ line: 15, msg: 'A közeli gyerek feketére, w pirosra vált, majd ' + (os === 'l' ? 'balra' : 'jobbra') + ' forgatás w-nél (x-től el). x új testvére w = ' + T.N[w].key + ' (fekete), és a távoli gyereke (a régi w) most piros: jöhet a 4. eset.', ns: M(xid, 'bad', w, 'cmp', oldW2, 'swap'), marks: mks(pw()) });
      W = T.N[w]; far = W[os]; near = W[side];
    }
    E.f({ line: 16, msg: '<b>4. eset: w fekete, és a távoli gyereke (' + T.N[far].key + ') piros.</b>', ns: M(xid, 'bad', w, 'cmp', far, 'cmp'), marks: mks(pw()) });
    W.c = T.N[xp].c; T.N[xp].c = 'black'; T.N[far].c = 'black'; st.recolor += 3;
    E.f({ line: 16, msg: 'Átszínezés: w megkapja p színét (' + cName(W.c) + '), p és a távoli gyerek fekete lesz.', ns: M(xid, 'bad', w, 'swap', xp, 'swap', far, 'swap'), marks: mks(pw()) });
    rbRot(T, xp, side); st.rot++;
    var wNow = w;
    xid = T.root; xp = null;
    E.f({ line: 17, msg: (side === 'l' ? 'Balra' : 'Jobbra') + ' forgatás p-nél (x felé): x fölé bekerül egy új fekete csúcs (p), ez pótolja az extra feketét; a másik oldalon a távoli gyerek feketévé válása tartja az egyensúlyt. Minden fekete magasság helyreállt. x ← gyökér, a ciklus véget ér.', ns: M(wNow, 'ok') });
  }
  if (xid && T.N[xid].c === 'red') {
    T.N[xid].c = 'black'; st.recolor++;
    E.f({ line: 18, msg: 'x (' + T.N[xid].key + ') piros, ezért feketére színezzük: ez pótolja az x-en átmenő utakról hiányzó feketét. A 4. tulajdonság helyreállt.', ns: M(xid, 'swap'), marks: [{ node: xid, label: 'x' }] });
  } else {
    E.f({ line: 18, msg: xid ? 'x = ' + T.N[xid].key + (xid === T.root ? ' (a gyökér)' : '') + ' fekete: a 18. sor nem változtat semmit.' : (T.root ? 'x = NIL: nincs mit átszínezni.' : 'A fa üres lett.') });
  }
  return 'ok';
}

function rbBuild(keys) { var T = RB(), st = { cmp: 0, recolor: 0, rot: 0 }; uniq(keys).forEach(function (x) { rbIns(T, x, QUIET, st); }); rbCheck(T); return T; }

// fa leírása szövegből: 10(5p(3,7),15) ; p/r = piros, f/b vagy semmi = fekete, - = üres
function rbParseSpec(src) {
  var s = String(src), i = 0;
  var skip = function () { while (i < s.length && /\s/.test(s.charAt(i))) i++; };
  var fail = function (m) { throw new Error('Hibás fa-leírás ' + az(i + 1) + ' ' + (i + 1) + '. karakternél: ' + m + ' (minta: 10(5p(3,7),15) – p = piros, - = üres részfa).'); };
  function node() {
    skip();
    var ch = s.charAt(i);
    if (ch === '-' || ch === '.' || ch === '_') { i++; return null; }
    var m = /^\d+/.exec(s.slice(i));
    if (!m) fail('számot vagy - jelet vártam');
    i += m[0].length;
    var nd = { key: Number(m[0]), c: 'black', l: null, r: null };
    skip();
    var c = s.charAt(i);
    if (/[pPrR*]/.test(c)) { nd.c = 'red'; i++; } else if (/[fFbB]/.test(c)) { i++; }
    skip();
    if (s.charAt(i) === '(') {
      i++; nd.l = node(); skip();
      if (s.charAt(i) !== ',') fail('vesszőt vártam a két részfa között');
      i++; nd.r = node(); skip();
      if (s.charAt(i) !== ')') fail('záró zárójelet vártam');
      i++;
    }
    return nd;
  }
  var t = node(); skip();
  if (i < s.length) fail('felesleges karakter');
  return t;
}

function rbFromSpec(spec) {
  var T = RB(), seen = {}, cnt = 0;
  function mk(nd, par) {
    if (!nd) return null;
    if (seen[nd.key]) throw new Error('Ismétlődő kulcs a fában: ' + nd.key + '.');
    seen[nd.key] = 1; cnt++;
    var id = rbNew(T, nd.key, nd.c); T.N[id].p = par;
    T.N[id].l = mk(nd.l, id); T.N[id].r = mk(nd.r, id);
    return id;
  }
  T.root = mk(spec, null);
  if (cnt > 15) throw new Error('Legfeljebb 15 csúcsú fát adj meg.');
  if (T.root && T.N[T.root].c !== 'black') throw new Error('A gyökér legyen fekete (1. tulajdonság).');
  (function w(id, lo, hi) {
    var n = T.N[id];
    if (!(n.key > lo && n.key < hi)) throw new Error('Ez nem keresőfa: ' + n.key + ' rossz helyen van.');
    [n.l, n.r].forEach(function (c) { if (c && n.c === 'red' && T.N[c].c === 'red') throw new Error('Két piros csúcs követi egymást: ' + n.key + ' → ' + T.N[c].key + ' (3. tulajdonság).'); });
    var a = n.l ? w(n.l, lo, n.key) : 1, b = n.r ? w(n.r, n.key, hi) : 1;
    if (a !== b) throw new Error('A fekete magasság nem egyezik ' + az(n.key) + ' ' + n.key + ' csúcs két oldalán (' + a + ' ≠ ' + b + '; 4. tulajdonság).');
    return a + (n.c === 'black' ? 1 : 0);
  })(T.root, -Infinity, Infinity);
  return T;
}

function rbIsSpec(src) { return /[()pPfFrRbB*]/.test(String(src)); }

function rbFromSrc(src) {
  var s = String(src === undefined || src === null ? '' : src).trim();
  if (!s) throw new Error('Adj meg egy beszúrási sorozatot vagy egy fa-leírást.');
  if (rbIsSpec(s)) return rbFromSpec(rbParseSpec(s));
  var keys = parseKeys(s, 'Beszúrási sorozat');
  checkKeys(keys, 'Beszúrási sorozat', 30);
  if (uniq(keys).length > 15) throw new Error('Legfeljebb 15 különböző kulcs legyen.');
  return rbBuild(keys);
}

// egy fekete csúcs és piros gyerekei: kulcsok, színek, fekete gyerekek balról jobbra
function rbGroup(T, b) {
  var B = T.N[b], keys = [], ks = [], ch = [], mem = [b];
  var side = function (c) {
    if (!c) return;
    var C = T.N[c];
    if (C.c === 'red') {
      mem.push(c);
      if (C.l) ch.push(C.l);
      keys.push(C.key); ks.push('red');
      if (C.r) ch.push(C.r);
    } else ch.push(c);
  };
  // bal oldal
  side(B.l);
  keys.push(B.key); ks.push('black');
  // a bal piros gyerek kulcsa a fekete kulcs elé, a jobb piros utána kerül
  side(B.r);
  // rendezés: a kulcsok sorrendje a fenti bejárásból már növekvő
  return { keys: keys, ks: ks, ch: ch, mem: mem };
}
/* tesztelési horog (csak a fejlesztői tesztkörnyezetben létezik a __KF_TEST__ objektum) */
if (typeof window !== 'undefined' && window.__KF_TEST__) window.__KF_TEST__.api = { L23: L23, lIns: lIns, lDel: lDel, lBuild: lBuild, lCheck: lCheck, lLeaves: lLeaves, lGuides: lGuides, lHeight: lHeight, BT: BT, bIns: bIns, bDel: bDel, bBuild: bBuild, bCheck: bCheck, bKeys: bKeys, QUIET: QUIET, RB: RB, rbIns: rbIns, rbDel: rbDel, rbBuild: rbBuild, rbCheck: rbCheck, rbKeys: rbKeys, rbHeight: rbHeight, rbFromSrc: rbFromSrc, rbGroup: rbGroup };

export const beszuras = {
  title: '2-3 fa – beszúrás (vágás)',
  intro: '<p>Az új kulcs új levélként kerül a helyére. Ha a szülőnek (v) így 3 gyereke lett, kész; ha 4, <b>kettévágjuk</b> (2 + 2 gyerek), és az új csúcs a nagyszülő gyereke lesz – ez felfelé terjedhet. Az útjelzőket minden lépésben frissítjük (a rózsaszín útjelző most változott).</p>',
  code: L_INS_CODE,
  scenarios: [
    { name: '2 gyerekből 3 (csak útjelző-frissítés)', params: { init: [10, 20, 30, 40, 50, 60], ins: [35] } },
    { name: '4 gyerek → vágás', params: { init: [30, 40, 50, 10, 20], ins: [35] } },
    { name: 'A vágás felfelé terjed', params: { init: [50, 90, 80, 40, 60, 110, 20, 100, 10, 30, 70], ins: [55] } },
    { name: 'A gyökér vágása (a magasság nő)', params: { init: [40, 70, 60, 20, 10, 50, 30], ins: [15] } },
    { name: 'Fa építése: 5, 2, 8, 1, 9, 3, 7, 4, 6', params: { init: [], ins: [5, 2, 8, 1, 9, 3, 7, 4, 6] } },
    { name: 'Rendezett sorrend: 1, 2, …, 10', params: { init: [], ins: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] } },
    { name: 'Már létező kulcs', params: { init: [10, 20, 30, 40, 50], ins: [30] } }
  ],
  inputs: [
    { key: 'init', label: 'Kiinduló fa kulcsai (animáció nélkül szúrjuk be; üres is lehet)', type: 'array', parse: function (s) { return parseKeys(s, 'Kiinduló kulcsok'); }, format: fmtKeys },
    { key: 'ins', label: 'Beszúrandó kulcsok (lépésenként)', type: 'array', parse: function (s) { return parseKeys(s, 'Beszúrandó kulcsok'); }, format: fmtKeys }
  ],
  inputHelp: 'Egész kulcsok 0 és 999 között, vesszővel vagy szóközzel elválasztva. Összesen legfeljebb 18 különböző kulcs.',
  validate: function (p) {
    if (!p.ins.length) throw new Error('Adj meg legalább egy beszúrandó kulcsot.');
    checkKeys(p.init, 'Kiinduló kulcsok', 30); checkKeys(p.ins, 'Beszúrandó kulcsok', 18);
    if (uniq(p.init.concat(p.ins)).length > 18) throw new Error('Összesen legfeljebb 18 különböző kulcs legyen (különben nem fér ki a fa).');
  },
  legend: [{ s: 'done', label: 'levél (adatelem)' }, { s: 'new', label: 'új levél / új útjelző' }, { s: 'cmp', label: 'vizsgált csúcs' }, { s: 'bad', label: 'túlcsordulás (4 gyerek)' }, { s: 'swap', label: 'vágás két fele' }, { s: 'pivot', label: 'felmenő útjelző' }],
  notes: '<p>Költség: O(log n), mert a keresés h szintet jár be, és a vágás szintenként O(1) munka. A beszúrás csak az új levél szülőjének útjelzőit és a vágások mentén lévő csúcsokat érinti: mivel az új kulcs a megtalált részfák minimumánál nem kisebb, egy feljebb lévő útjelző sosem változik meg emiatt.</p><p>A magasság <b>csak a gyökér vágásakor nő</b>, ekkor minden levél mélysége eggyel nő – ezért marad minden levél egy szinten.</p>',
  run: function (p, R) {
    var T = lBuild(p.init), seq = uniq(p.ins), st = { cmp: 0, split: 0 }, cur = 0, ks = {};
    lLeaves(T).forEach(function (k) { ks[k] = 1; });
    var E = lEmitter(R, T, null, st, seq.length > 1 ? function () { return seqPanel(seq, cur, 'Beszúrandó kulcsok'); } : null, [['cmp', 'összehasonlítás'], ['split', 'vágás']]);
    var x0 = seq[0];
    E.f({ line: null, msg: (T.root ? 'A kiinduló 2-3 fa ' + lLeaves(T).length + ' levéllel, h = ' + lHeight(T) + '.' : 'Üres fából indulunk.') + ' Beszúrandó: ' + seq.join(', ') + '.', vars: { x: x0 } });
    seq.forEach(function (x, i) {
      cur = i;
      var E2 = lEmitter(R, T, x, st, seq.length > 1 ? function () { return seqPanel(seq, cur, 'Beszúrandó kulcsok'); } : null, [['cmp', 'összehasonlítás'], ['split', 'vágás']]);
      lIns(T, x, E2, st);
      lCheck(T); ks[x] = 1; assertSet(lLeaves(T), ks, '2-3 fa');
    });
    cur = seq.length;
    if (seq.length > 1) E = lEmitter(R, T, null, st, function () { return seqPanel(seq, cur, 'Beszúrandó kulcsok'); }, [['cmp', 'összehasonlítás'], ['split', 'vágás']]);
    E.f({ line: null, msg: '<span class="ok">Minden kulcs beszúrva.</span> Levelek: ' + lLeaves(T).join(', ') + '; magasság h = ' + lHeight(T) + ' (log₃ n ≤ h ≤ log₂ n, n = ' + lLeaves(T).length + '). ' + st.split + ' vágás történt összesen.' });
  }
};

export const torles = {
  title: '2-3 fa – törlés (kölcsönzés, összevonás)',
  intro: '<p>Töröljük a levelet a szülője (v) gyerekei közül. Ha v-nek legalább 2 gyereke maradt, kész. Ha csak 1: egy 3 gyerekes szomszédos testvértől <b>kölcsönzünk</b>, különben v egyetlen gyerekét a testvérnek adjuk, és v-t töröljük (<b>összevonás</b>, felfelé folytatódhat). Ha a gyökérnek 1 gyereke marad, a gyökeret töröljük.</p>',
  code: [
    'eljárás Töröl(x)',
    '  ha a gyökér levél akkor ha kulcsa x, a fa üres lesz; kész',
    '  v ← gyökér; amíg v gyerekei belső csúcsok : v ← a megfelelő gyerek',
    '  ha x nincs v levelei között akkor kész        ▷ x nincs a fában',
    '  az x levelet töröljük v gyerekei közül',
    '  amíg v nem a gyökér és v-nek 1 gyereke van :  ▷ alulcsordulás',
    '    s ← v egy szomszédos testvére',
    '    ha s-nek 3 gyereke van akkor',
    '      kölcsönzés: v átveszi s hozzá legközelebbi gyerekét; kész',
    '    különben                                    ▷ s-nek 2 gyereke van',
    '      összevonás: v egyetlen gyereke s-hez kerül, v-t töröljük',
    '      v ← v szülője',
    '  ha a gyökérnek 1 gyereke van akkor a gyereke lesz az új gyökér',
    '  kész (az útjelzők frissítve)'
  ],
  scenarios: [
    { name: '3 gyerekből 2 marad (kész)', params: { init: [10, 20, 30, 40, 50, 60, 70], del: [70] } },
    { name: 'Részfa minimumának törlése (az ős útjelzője is változik)', params: { init: [10, 20, 30, 40, 50, 60, 70], del: [50] } },
    { name: 'Kölcsönzés a szomszédos testvértől', params: { init: [10, 20, 30, 40, 50, 60, 70], del: [40] } },
    { name: 'Összevonás', params: { init: [30, 50, 20, 60, 10, 40], del: [10] } },
    { name: 'Összevonás, majd kölcsönzés egy szinttel feljebb', params: { init: [100, 50, 70, 10, 60, 80, 90, 20, 40, 30], del: [70] } },
    { name: 'A gyökér törlése (a magasság csökken)', params: { init: [10, 20, 30, 40, 50, 60, 70, 80], del: [20] } },
    { name: 'Nem létező kulcs', params: { init: [10, 20, 30, 40, 50, 60, 70], del: [45] } },
    { name: 'Több törlés egymás után', params: { init: [1, 2, 3, 4, 5, 6, 7, 8, 9], del: [5, 1, 9, 3, 7] } }
  ],
  inputs: [
    { key: 'init', label: 'Kiinduló fa kulcsai (animáció nélkül szúrjuk be őket)', type: 'array', parse: function (s) { return parseKeys(s, 'Kiinduló kulcsok'); }, format: fmtKeys },
    { key: 'del', label: 'Törlendő kulcsok (lépésenként)', type: 'array', parse: function (s) { return parseKeys(s, 'Törlendő kulcsok'); }, format: fmtKeys }
  ],
  inputHelp: 'A kiinduló fát a kulcsok egymás utáni beszúrásával építjük fel. Legfeljebb 18 különböző kulcs, 0 és 999 között.',
  validate: function (p) {
    if (!p.del.length) throw new Error('Adj meg legalább egy törlendő kulcsot.');
    checkKeys(p.init, 'Kiinduló kulcsok', 30); checkKeys(p.del, 'Törlendő kulcsok', 18);
    if (uniq(p.init).length > 18) throw new Error('Legfeljebb 18 különböző kiinduló kulcs legyen.');
  },
  legend: [{ s: 'done', label: 'levél (adatelem)' }, { s: 'found', label: 'törlendő levél' }, { s: 'bad', label: 'alulcsordulás (1 gyerek)' }, { s: 'cmp', label: 'vizsgált testvér' }, { s: 'swap', label: 'kölcsönzés / összevonás' }, { s: 'new', label: 'átkerülő gyerek, új útjelző' }],
  notes: '<p>Költség: O(log n) – a keresés h szint, az összevonás szintenként O(1), és legfeljebb egy kölcsönzés történik (utána kész). A magasság <b>csak a gyökér törlésekor csökken</b>, ekkor minden levél mélysége eggyel csökken.</p><p>Ha a törölt kulcs egy részfa legkisebb kulcsa volt, akkor egy feljebb lévő útjelző is változik (a részfa új minimuma lesz az útjelző).</p>',
  run: function (p, R) {
    var T = lBuild(p.init), seq = p.del, st = { cmp: 0, borrow: 0, merge: 0 }, cur = 0, ks = {};
    lLeaves(T).forEach(function (k) { ks[k] = 1; });
    var keys = [['cmp', 'összehasonlítás'], ['borrow', 'kölcsönzés'], ['merge', 'összevonás']];
    var pre = seq.length > 1 ? function () { return seqPanel(seq, cur, 'Törlendő kulcsok'); } : null;
    var E = lEmitter(R, T, seq[0], st, pre, keys);
    E.f({ line: null, msg: (T.root ? 'A kiinduló 2-3 fa ' + lLeaves(T).length + ' levéllel, h = ' + Math.max(0, lHeight(T)) + '.' : 'A fa üres.') + ' Törlendő: ' + seq.join(', ') + '.' });
    seq.forEach(function (x, i) {
      cur = i;
      lDel(T, x, lEmitter(R, T, x, st, pre, keys), st);
      lCheck(T); delete ks[x]; assertSet(lLeaves(T), ks, '2-3 fa');
    });
    if (seq.length > 1) { cur = seq.length; lEmitter(R, T, null, st, pre, keys).f({ line: null, msg: '<span class="ok">Minden törlés kész.</span> Levelek: ' + (lLeaves(T).join(', ') || '–') + '; h = ' + Math.max(0, lHeight(T)) + '. ' + st.borrow + ' kölcsönzés, ' + st.merge + ' összevonás.' }); }
  }
};
